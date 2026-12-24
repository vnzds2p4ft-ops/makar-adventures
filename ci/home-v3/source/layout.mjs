// One coordinate source for artwork and hit targets. Full bleed on iPhone,
// with content width bounded on tablets and interactive controls inside safe areas.
export const WORLDS=Object.freeze(['atlantis','jungle','safari','dinosaurs','egypt','ice']);
export const TABS=Object.freeze(['map','rating','home','team','shop']);
export const LABELS=Object.freeze(['Карта','Рейтинг','Главная','Команда','Магазин']);
export const worldFile=world=>String(WORLDS.indexOf(world)+1).padStart(2,'0')+'-'+world;
export function coverRect(iw,ih,w,h,x=0,y=0){
 const s=Math.max(w/iw,h/ih);return [x+(w-iw*s)/2,y+(h-ih*s)/2,iw*s,ih*s];
}
// Symmetric segment centres; the thumb and both icons share the same axes.
export function toggleParts([x,y,w,h],view='puzzle'){
 const center=n=>x+w*(n===0?.25:.75),iconSize=Math.min(w*.19,h*.53);
 return {thumb:[center(view==='island'?1:0)-w*.238,y+h*.07,w*.476,h*.86],icons:[0,1].map(n=>[center(n)-iconSize/2,y+(h-iconSize)/2,iconSize,iconSize])};
}
export function layout(w,h,safe={}){
 const top=Math.max(0,safe.top||0),bottom=Math.max(0,safe.bottom||0),left=Math.max(0,safe.left||0),right=Math.max(0,safe.right||0);
 if(!(w>left+right&&h>top+bottom))throw RangeError('Invalid viewport');
 const u=Math.min(w-left-right,h*.57),x=left+(w-left-right-u)/2;
 const r=(px,py,pw,ph)=>[x+px*u,py,pw*u,ph];
 const hudY=Math.max(h*.0455,top+u*.012),hudH=u*.2175;
 const hud=r(.01,hudY,.98,hudH),toggleY=hudY+hudH+u*.0335;
 const toggle=r(.32,toggleY,.36,u*.1188);
 // The iPhone safe inset must not be added to the height of the dock art.
 // Both the map dock and the Home dock use width-based proportions and the
 // physical bottom edge as the artwork baseline. Keep the hero/action area
 // anchored to the previous safe baseline independently.
 const usableBottom=h-bottom,dockBottom=h,barH=u*.175,lensH=u*.238,barY=dockBottom-barH,lensY=dockBottom-lensH;
 const foregroundW=u*1.23,foregroundH=foregroundW*1383/1137,fgY=usableBottom-h*.062-foregroundH;
 const fg=r(-.115,fgY,1.23,foregroundH);
 const sideW=.202*u,sideH=.195*u,playW=.514*u,playH=.197*u;
 const playY=Math.min(fgY+foregroundH*.82-playH/2,usableBottom-lensH-playH-u*.012);
 const sideY=Math.min(fgY+foregroundH*.652-sideH/2,playY-sideH-u*.011);
 const tasks=r(.076,sideY,.202,sideH),events=r(.722,sideY,.202,sideH),play=r(.243,playY,.514,playH);
 const avatar=r(.055,hudY+hudH*.18,.145,hudH*.65);
 const banner=r(.609,hudY+hudH*.2,.326,hudH*.59);
 const gear=r(.894,hudY+hudH*.79,.069,u*.069);
 const coinWell=r(.213,hudY+hudH*.18,.215,hudH*.66);
 const lifeWell=r(.44,hudY+hudH*.18,.15,hudH*.66);
 const chapter=r(.70,toggleY+(toggle[3]-u*.068)/2,.19,u*.068);
 const islandCard=r(.12,Math.max(toggleY+toggle[3]+u*.07,sideY-u*.43),.76,u*.32);
 const tabs=TABS.map((name,i)=>({name,box:r(i*.2,i===2?lensY:barY,.2,dockBottom-(i===2?lensY:barY))}));
 const hits=[{name:'avatar',box:avatar},{name:'banner',box:banner},{name:'coinWell',box:coinWell},{name:'lifeWell',box:lifeWell},{name:'gear',box:[gear[0]-u*.02,gear[1],gear[2]+u*.04,gear[3]+u*.015]},{name:'puzzleView',box:[toggle[0],toggle[1],toggle[2]/2,toggle[3]]},{name:'islandView',box:[toggle[0]+toggle[2]/2,toggle[1],toggle[2]/2,toggle[3]]},{name:'chapter',box:chapter},{name:'tasks',box:tasks},{name:'events',box:events},{name:'play',box:play},...tabs];
 return {w,h,u,x,top,bottom,hud,toggle,avatar,banner,gear,coinWell,lifeWell,chapter,islandCard,fg,tasks,events,play,bar:[x,barY,u,barH],lens:r(.376,lensY,.248,lensH),barY,usableBottom,dockBottom,tabs,hits};
}
