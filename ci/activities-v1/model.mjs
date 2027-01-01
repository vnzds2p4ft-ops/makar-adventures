// Segment existing reward rows without changing the economy or claim authority.
export const destinations=Object.freeze({
 daily:{title:'Ежедневные задания',sources:[['tasks','chests','quest']]},
 weekly:{title:'Еженедельные задания',sources:[['tasks','chests','treasure']]},
 treasures:{title:'Сокровища',sources:[['treasures','chests']]},
 gift:{title:'Сокровища',sources:[['treasures','daily','daily']]},
 race:{title:'Гонка',sources:[['tournament','chests','race']]},
 challenges:{title:'Испытания',sources:[['tournament','chests','magic'],['tournament','chests','ascent'],['events','chests','secret']]},
 team:{title:'Командные события',sources:[['events','chests','team']]},
});
export const menus=Object.freeze({
 tasks:[['daily','Ежедневные','tasks'],['weekly','Еженедельные','magic'],['treasures','Сокровища','chest15']],
 events:[['race','Гонка','race'],['challenges','Испытания','target'],['wheel','Колесо удачи','wheel'],['team','Командные события','team'],['puzzle','Пазлы','puzzle'],['island','Остров','island']],
});
export function routeRows(route, read) {
 const found=[],seen=new Set();
 for(const [section,tab,id] of destinations[route].sources){
  for(const row of read(section,tab)){
   if(id&&row.id!==id)continue;
   const key=[section,tab,row.id,row.period,!!row.pending].join(':');
   if(!seen.has(key)){seen.add(key);found.push({section,tab,row})}
  }
 }
 // Expired/unclaimed rewards remain accessible and visible before current rows.
 return found.sort((a,b)=>Number(!!b.row.pending)-Number(!!a.row.pending));
}
export function placeMenu(anchor,vw,vh,width,height,side){
 const pad=10, gap=21;
 const w=Math.min(width,vw-2*pad);
 const center=Math.min(vw-pad,Math.max(pad,anchor.x));
 const x=Math.min(vw-pad-w,Math.max(pad,side==='tasks'?center-w*.27:center-w*.73));
 const maxH=Math.max(0,vh-2*pad);
 const h=Math.min(height,maxH);
 const above=Math.max(pad,anchor.y-gap-h);
 const top=Math.min(vh-pad-h,above);
 const arrow=Math.min(w-18,Math.max(18,center-x));
 return {x,top,width:w,height:h,arrow,point:Math.abs(top+h+gap-anchor.y)<=3};
}
