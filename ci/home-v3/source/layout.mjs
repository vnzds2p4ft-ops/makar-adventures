// One coordinate source for artwork and hit targets. Full bleed on iPhone,
// with content width bounded on tablets and interactive controls inside safe areas.
export const WORLDS=Object.freeze(['atlantis','jungle','safari','dinosaurs','egypt','ice']);
export const TABS=Object.freeze(['map','rating','home','team','shop']);
export const LABELS=Object.freeze(['Карта','Рейтинг','Главная','Команда','Магазин']);
export const DOCK_BAR_RATIO=.185,DOCK_LENS_RATIO=.238;
// Colours matched to the original flat panel, with no transparent margins.
export const DOCK_STOPS=Object.freeze([[0,'#25d9c4'],[.023,'#b9ffed'],[.052,'#28dfd0'],[.095,'#05b0aa'],[.18,'#009c9b'],[.56,'#007f83'],[.90,'#00686d'],[1,'#005b61']]);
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
 const hudY=Math.max(h*.0455,top+u*.012),hudH=u*.2175;
 const hud=r(.01,hudY,.98,hudH),toggleY=hudY+hudH+u*.0335;
 const toggle=r(.32,toggleY,.36,u*.1188);
 // Dock artwork is full bleed, anchored to the physical screen bottom.
 // Foreground art runs slightly behind it, including its transparent fringe.
 const usableBottom=h-bottom,dockBottom=h,barH=u*DOCK_BAR_RATIO,lensH=u*DOCK_LENS_RATIO,barY=dockBottom-barH,lensY=dockBottom-lensH;
 const foregroundW=u*1.23,foregroundH=foregroundW*1383/1137,fgY=barY+u*.08-foregroundH;
 const fg=r(-.115,fgY,1.23,foregroundH);
 // Grow the sandstone objects upward from their existing ledge contacts.
 // Their visual rectangles and hit targets share the same new bounds.
 const sideH=.215*u,playH=.219*u;
 const playY=Math.min(fgY+foregroundH*.82+.197*u/2-playH,lensY-playH-u*.025);
 const sideY=Math.min(fgY+foregroundH*.652+.195*u/2-sideH,playY-sideH-u*.011);
 const tasks=r(.066,sideY,.222,sideH),events=r(.712,sideY,.222,sideH),play=r(.243,playY,.514,playH);
 // Map the actual 721x197 HUD artwork's inner openings and dividers.
 const hudSlot=(sx,sy,sw,sh)=>[hud[0]+hud[2]*sx/721,hud[1]+hud[3]*sy/197,hud[2]*sw/721,hud[3]*sh/197];
 const avatar=hudSlot(43.5,44.5,101,108);
 const banner=hudSlot(439.5,47,239,101);
 const gear=r(.894,hudY+hudH*.79,.069,u*.069);
 const coinWell=hudSlot(164,51,135,95);
 const lifeWell=hudSlot(312,51,104,95);
 const chapter=r(.70,toggleY+(toggle[3]-u*.068)/2,.19,u*.068);
 const islandCard=r(.12,Math.max(toggleY+toggle[3]+u*.07,sideY-u*.43),.76,u*.32);
 const tabs=TABS.map((name,i)=>({name,box:r(i*.2,i===2?lensY:barY,.2,dockBottom-(i===2?lensY:barY))}));
 const hits=[{name:'avatar',box:avatar},{name:'banner',box:banner},{name:'coinWell',box:coinWell},{name:'lifeWell',box:lifeWell},{name:'gear',box:[gear[0]-u*.02,gear[1],gear[2]+u*.04,gear[3]+u*.015]},{name:'puzzleView',box:[toggle[0],toggle[1],toggle[2]/2,toggle[3]]},{name:'islandView',box:[toggle[0]+toggle[2]/2,toggle[1],toggle[2]/2,toggle[3]]},{name:'chapter',box:chapter},{name:'tasks',box:tasks},{name:'events',box:events},{name:'play',box:play},...tabs];
 return {w,h,u,x,top,bottom,hud,toggle,avatar,banner,gear,coinWell,lifeWell,chapter,islandCard,fg,tasks,events,play,bar:[0,barY,w,barH],lens:r(.376,lensY,.248,lensH),barY,usableBottom,dockBottom,tabs,hits};
}

