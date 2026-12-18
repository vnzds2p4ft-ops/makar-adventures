// Presentation-only model: no writes to game saves or economy.
export function validateMapManifest(m){
 if(m?.world!=='atlantis'||!Array.isArray(m.segments)||m.segments.length!==3)throw Error('Atlantis map manifest invalid');
 const ids=new Set(),records=new Set((m.records||[]).map(r=>r.file));
 for(const s of m.segments){
  if(!Number.isInteger(s.first)||!Number.isInteger(s.last)||s.first<1||s.last>30||!records.has(s.file)||!/^atlantis\/atlantis-0[123]\.jpg$/.test(s.file)||s.centers?.length!==s.last-s.first+1)throw Error('Invalid map segment');
  for(let i=0;i<s.centers.length;i++){
   const p=s.centers[i],id=s.first+i;
   if(ids.has(id)||!Array.isArray(p)||p.length!==2||p.some(v=>!Number.isFinite(v)||v<=0||v>=1)||(i&&p[1]>=s.centers[i-1][1]))throw Error('Invalid level registration');
   ids.add(id);
  }
 }
 if(ids.size!==30)throw Error('Atlantis map requires all 30 levels');
 for(const name of ['level-easy','level-medium','level-hard','level-locked','current-ring','current-pointer','star-filled','star-empty','lock','button-worlds','button-rewards','button-diary'])if(!records.has('ui/'+name+'.webp'))throw Error('Missing map sprite '+name);
 return m;
}
export function presentLevel(level,progress,bestStars,difficulty){
 if(!Number.isInteger(level)||level<1)throw Error('Invalid level');
 const completed=progress.completed instanceof Set?progress.completed:new Set(progress.completed);
 const open=Number.isInteger(progress.unlocked)&&level<=progress.unlocked,done=open&&completed.has(level);
 const current=open&&!done&&!progress.finished&&level===progress.unlocked;
 const raw=done?bestStars?.[level]:0,stars=Number.isInteger(raw)&&raw>=1&&raw<=3?raw:0;
 const tone=['easy','medium','hard'].includes(difficulty)?difficulty:'easy';
 return {level,open,done,current,stars,tone,asset:'level-'+(open?tone:'locked'),href:open?'./?game=1&level='+level:null};
}
export function worldLevels(region,progress,bestStars,mapDifficulty){
 return Array.from({length:region.last-region.first+1},(_,i)=>presentLevel(region.first+i,progress,bestStars,mapDifficulty(region.first+i)));
}
export function scrollTarget(region,progress){
 return Math.max(region.first,Math.min(region.last,progress.unlocked));
}
// Centering independent of page scroll and any fixed HUD.
export function centerScroll(offset,viewportHeight,contentHeight,nodeHeight){
 return Math.max(0,Math.min(Math.max(0,contentHeight-viewportHeight),offset+nodeHeight/2-viewportHeight/2));
}
