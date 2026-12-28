// One coordinate source for artwork and hit targets. Full bleed on iPhone,
// with content width bounded on tablets and interactive controls inside safe areas.
export const WORLDS=Object.freeze(['atlantis','jungle','safari','dinosaurs','egypt','ice']);
export const TABS=Object.freeze(['map','rating','home','team','shop']);
export const LABELS=Object.freeze(['Карта','Рейтинг','Главная','Команда','Магазин']);
export const DOCK_BAR_RATIO=.185,DOCK_LENS_RATIO=.238,SWITCH_OPACITY=.60;
export const FOREGROUND_SCALE=.85;
// The visible HUD shell, not its transparent layout box, defines the shared centre.
export const HUD_BODY=Object.freeze([.017,.078,.966,.81]);
// Colours matched to the original flat panel, with no transparent margins.
export const DOCK_STOPS=Object.freeze([[0,'#6191ac'],[.023,'#a4c4d3'],[.052,'#6298b4'],[.095,'#4a85a5'],[.18,'#3c7899'],[.56,'#336987'],[.90,'#2b5777'],[1,'#244963']]);
export const worldFile=world=>String(WORLDS.indexOf(world)+1).padStart(2,'0')+'-'+world;
export function coverRect(iw,ih,w,h,x=0,y=0){
 const s=Math.max(w/iw,h/ih);return [x+(w-iw*s)/2,y+(h-ih*s)/2,iw*s,ih*s];
}
// Symmetric segment centres; the thumb and both icons share the same axes.
export function toggleParts([x,y,w,h],view='puzzle'){
 const center=n=>x+w*(n===0?.25:.75),iconSize=Math.min(w*.19,h*.53);
 return {thumb:[center(view==='island'?1:0)-w*.203,y+h*.135,w*.406,h*.73],trackInner:[x+w*.045,y+h*.125,w*.91,h*.75],icons:[0,1].map(n=>[center(n)-iconSize/2,y+(h-iconSize)/2,iconSize,iconSize])};
}
export function layout(w,h,safe={},world){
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
 // All six native portrait plates share a common three-ledge scaffold.
 // Small per-chapter offsets ground the buttons on the actual stone planes.
 const composedScene=WORLDS.includes(world);
 // Keep the approved chapter layers even in Safari's shorter viewport.
 // On a tablet the foreground is centred; the landscape is full bleed.
 const sceneFrame=w/h<=.70?[0,0,w,h]:[x,0,u,h];
 const [sceneX,,sceneW]=sceneFrame,sceneU=Math.min(sceneW,u);
 const offset={atlantis:[0,0],jungle:[-.011,0],safari:[0,0],dinosaurs:[-.009,0],egypt:[-.037,-.038],ice:[-.005,0]}[world]||[0,0];
 const stoneSideH=sceneU*.205,stonePlayH=sceneU*.245;
 const sideBottom=Math.min(h*(.698+offset[0])+sceneU*.17,lensY-sceneU*.13);
 const playBottom=Math.min(h*(.775+offset[1])+sceneU*.215,lensY-sceneU*.012);
 const prop=(center,bottom,width,height)=>[sceneX+sceneW*center-width/2,bottom-height,width,height];
 const tasks=composedScene?prop(.211,sideBottom,sceneU*.209,stoneSideH):groupR(.066,sideY,.222,sideH);
 const events=composedScene?prop(.7745,sideBottom,sceneU*.209,stoneSideH):groupR(.712,sideY,.222,sideH);
 const play=composedScene?prop(.50,playBottom,sceneU*.245,stonePlayH):groupR(.365,playY,.27,playH);
 // Map the actual 721x197 HUD artwork's inner openings and dividers.
 const hudSlot=(sx,sy,sw,sh)=>[hud[0]+hud[2]*sx/721,hud[1]+hud[3]*sy/197,hud[2]*sw/721,hud[3]*sh/197];
 // Preserve the full square portrait rather than cropping its shoulders.
 const avatarSize=u*.148,avatarCenter=hudSlot(94,98.5,0,0)[0];
 const centerY=hud[1]+hud[3]*(HUD_BODY[1]+HUD_BODY[3]/2);
 const avatar=[avatarCenter-avatarSize/2,centerY-avatarSize/2,avatarSize,avatarSize];
 const banner=hudSlot(439.5,0,239,101);
 banner[1]=centerY-banner[3]/2;
 // Keep the level badge and gear on the same centreline, with the avatar clear of the badge.
 const gear=r(.894,hudY+hudH*.79+u*.006,.069,u*.069);
 // Attach the plaque to the lower HUD rim like the gear, not below it.
 // Both controls share a visual centreline, and the plaque clears the avatar.
 const badgeH=u*.058;
 const levelBadge=[avatar[0]+avatar[2]/2-u*.112,gear[1]+(gear[3]-badgeH)/2,u*.224,badgeH];
 const coinWell=hudSlot(164,51,135,95);
 const lifeWell=hudSlot(312,51,104,95);
 const islandCard=r(.12,Math.max(toggleY+toggle[3]+u*.07,sideY-u*.43),.76,u*.32);
 const tabs=TABS.map((name,i)=>({name,box:r(i*.2,i===2?lensY:barY,.2,dockBottom-(i===2?lensY:barY))}));
 const hits=[{name:'avatar',box:avatar},{name:'banner',box:banner},{name:'coinWell',box:coinWell},{name:'lifeWell',box:lifeWell},{name:'gear',box:[gear[0]-u*.02,gear[1],gear[2]+u*.04,gear[3]+u*.015]},{name:'puzzleView',box:[toggle[0],toggle[1],toggle[2]/2,toggle[3]]},{name:'islandView',box:[toggle[0]+toggle[2]/2,toggle[1],toggle[2]/2,toggle[3]]},{name:'tasks',box:tasks},{name:'events',box:events},{name:'play',box:play},...tabs];
 return {w,h,u,x,top,bottom,composedScene,sceneFrame,hud,toggle,avatar,levelBadge,banner,gear,coinWell,lifeWell,islandCard,fg,tasks,events,play,bar:[0,barY,w,barH],lens:r(.3875,lensY,.225,lensH),barY,usableBottom,dockBottom,tabs,hits};
}
