// Match the DOM variables without changing the established base layout contract.
export function dockC0401Metrics(u,h,safe=0){
 const g=Math.min(.029,Math.max(0,(h/u-1.82)*.16));
 const lift=Math.min(u*.035,Math.max(u*.010,safe*.5));
 const barHeight=u*(.185+g)+lift,lensHeight=u*(.238+g)+lift,rail=u*.0225;
 const captionInset=Math.max(u*.018,safe),captionHeight=u*(.041+g*.10);
 const selectedBottom=captionInset+captionHeight,iconBottom=Math.max(u*(.032+g*.065),safe-u*.014);
 return {lift,barHeight,lensHeight,rail,captionInset,captionHeight,selectedBottom,iconBottom,
  selectedHeight:Math.max(1,Math.min(u*(.164+g*.98),lensHeight-selectedBottom-u*.002)),
  iconHeight:Math.max(1,Math.min(u*(.131+g*.69),barHeight-rail-iconBottom-u*.007))};
}
export function dockC0401Layout(l){
 const m=dockC0401Metrics(l.u,l.h,l.bottom);
 const barY=l.dockBottom-m.barHeight,lensY=l.dockBottom-m.lensHeight;
 const names=new Set(l.tabs.map(t=>t.name));
 const tabs=l.tabs.map((t,i)=>({...t,box:[t.box[0],i===2?lensY:barY,t.box[2],i===2?m.lensHeight:m.barHeight]}));
 const hits=l.hits.map(h=>names.has(h.name)?tabs.find(t=>t.name===h.name):h);
 return {...l,barY,bar:[0,barY,l.w,m.barHeight],lens:tabs[2].box,tabs,hits,dockC0401:m};
}
