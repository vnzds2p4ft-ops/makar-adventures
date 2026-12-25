// One coordinate source for artwork and hit targets. Full bleed on iPhone,
// with content width bounded on tablets and interactive controls inside safe areas.
export const WORLDS=Object.freeze(['atlantis','jungle','safari','dinosaurs','egypt','ice']);
export const TABS=Object.freeze(['map','rating','home','team','shop']);
export const LABELS=Object.freeze(['Карта','Рейтинг','Главная','Команда','Магазин']);
export const DOCK_BAR_RATIO=.185,DOCK_LENS_RATIO=.238,SWITCH_OPACITY=.40;
export const FOREGROUND_SCALE=.85;
// Colours matched to the original flat panel, with no transparent margins.
export const DOCK_STOPS=Object.freeze([[0,'#4d779a'],[.023,'#7797b1'],[.052,'#52789c'],[.095,'#3c6187'],[.18,'#345a82'],[.56,'#284b71'],[.90,'#203d60'],[1,'#19334f']]);
export const worldFile=world=>String(WORLDS.indexOf(world)+1).padStart(2,'0')+'-'+world;
export function coverRect(iw,ih,w,h,x=0,y=0){
 const s=Math.max(w/iw,h/ih);return [x+(w-iw*s)/2,y+(h-ih*s)/2,iw*s,ih*s];
}
// Symmetric segment centres; the thumb and both icons share the same axes.
export function toggleParts([x,y,w,h],view='puzzle'){
 const center=n=>x+w*(n===0?.25:.75),iconSize=Math.min(w*.19,h*.53);
 return {thumb:[center(view==='island'?1:0)-w*.203,y+h*.135,w*.406,h*.73],trackInner:[x+w*.045,y+h*.125,w*.91,h*.75],icons:[0,1].map(n=>[center(n)-iconSize/2,y+(h-iconSize)/2,iconSize,iconSize])};
}
export function layout(w,h,safe={}){
 const top=Math.max(0,safe.top||0),bottom=Math.max(0,safe.bottom||0),left=Math.max(0,safe.left||0),right=Math.max(0,safe.right||0);
 if(!(w>left+right&&h>top+bottom))throw RangeError('Invalid viewport');
 const u=Math.min(w-left-right,h*.57),x=left+(w-left-right-u)/2;
 const r=(px,py,pw,ph)=>[x+px*u,py,pw*u,ph];
 // Lower the whole HUD out of iOS's blurred status-bar backdrop. Keep
 // the switch at its previous anchor: the actual painted panels still
 // have a clear gap, and the puzzle and foreground do not move.
 const hudBaseY=Math.max(h*.0455,top+u*.012),hudH=u*.2175;
 const hudY=hudBaseY+Math.min(18,u*.046);
 const hud=r(.01,hudY,.98,hudH),toggleY=hudBaseY+hudH+u*.0335;
 const toggle=r(.32,toggleY,.36,u*.1188);
 // Dock artwork is full bleed, anchored to the physical screen bottom.
 // Foreground art runs slightly behind it, including its transparent fringe.
 const usableBottom=h-bottom,dockBottom=h,barH=u*DOCK_BAR_RATIO,lensH=u*DOCK_LENS_RATIO,barY=dockBottom-barH,lensY=dockBottom-lensH;
 // Scale the entire hero/ledge group around the top of the flat dock.
 // Its contact points and hit rectangles move with the artwork.
 const groupU=u*FOREGROUND_SCALE,foregroundW=groupU*1.23,foregroundH=foregroundW*1383/1137;
 const fgY=barY+groupU*.115-foregroundH;
 const fg=[x+(u-foregroundW)/2,fgY,foregroundW,foregroundH];
 const groupR=(px,py,pw,ph)=>[x+u*.5+(px-.5)*groupU,py,pw*groupU,ph];
 const sideH=.215*groupU,playH=.219*groupU;
 const playY=Math.min(fgY+foregroundH*.82+.197*groupU/2-playH,lensY-playH-u*.012);
 const sideY=Math.min(fgY+foregroundH*.652+.195*groupU/2-sideH,playY-sideH-groupU*.011);
 const tasks=groupR(.066,sideY,.222,sideH),events=groupR(.712,sideY,.222,sideH),play=groupR(.243,playY,.514,playH);
 // Map the actual 721x197 HUD artwork's inner openings and dividers.
 const hudSlot=(sx,sy,sw,sh)=>[hud[0]+hud[2]*sx/721,hud[1]+hud[3]*sy/197,hud[2]*sw/721,hud[3]*sh/197];
 const avatar=hudSlot(43.5,44.5,101,108);
 const banner=hudSlot(439.5,47,239,101);
 const gear=r(.894,hudY+hudH*.79,.069,u*.069);
 const coinWell=hudSlot(164,51,135,95);
 const lifeWell=hudSlot(312,51,104,95);
 const islandCard=r(.12,Math.max(toggleY+toggle[3]+u*.07,sideY-u*.43),.76,u*.32);
 const tabs=TABS.map((name,i)=>({name,box:r(i*.2,i===2?lensY:barY,.2,dockBottom-(i===2?lensY:barY))}));
 const hits=[{name:'avatar',box:avatar},{name:'banner',box:banner},{name:'coinWell',box:coinWell},{name:'lifeWell',box:lifeWell},{name:'gear',box:[gear[0]-u*.02,gear[1],gear[2]+u*.04,gear[3]+u*.015]},{name:'puzzleView',box:[toggle[0],toggle[1],toggle[2]/2,toggle[3]]},{name:'islandView',box:[toggle[0]+toggle[2]/2,toggle[1],toggle[2]/2,toggle[3]]},{name:'tasks',box:tasks},{name:'events',box:events},{name:'play',box:play},...tabs];
 return {w,h,u,x,top,bottom,hud,toggle,avatar,banner,gear,coinWell,lifeWell,islandCard,fg,tasks,events,play,bar:[0,barY,w,barH],lens:r(.3875,lensY,.225,lensH),barY,usableBottom,dockBottom,tabs,hits};
}


