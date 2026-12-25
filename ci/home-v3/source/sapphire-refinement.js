// Presentation adapter: recognize the real locked team card and keep its server-provided text.
(function(){
 if(typeof document==='undefined'||typeof MutationObserver==='undefined')return;
 const watched=new WeakSet();
 function paint(team){
  for(const card of team.querySelectorAll('.team-card')){
   const heading=card.querySelector('h3');
   const locked=!!heading&&/^Команды\s+с\s+20-го\s+уровня\s*$/i.test(heading.textContent.trim());
   if(locked&&!card.hasAttribute('data-sapphire-team-lock'))card.setAttribute('data-sapphire-team-lock','');
   else if(!locked&&card.hasAttribute('data-sapphire-team-lock'))card.removeAttribute('data-sapphire-team-lock');
  }
 }
 function apply(){
  const team=document.querySelector('#makar-premium-teams.ac-team');
  if(!team)return;
  if(!watched.has(team)){
   paint(team);
   watched.add(team);
   new MutationObserver(()=>paint(team)).observe(team,{childList:true,subtree:true,characterData:true});
  }
 }
 function start(){apply();new MutationObserver(apply).observe(document.body,{childList:true,subtree:true})}
 if(document.body)start();else document.addEventListener('DOMContentLoaded',start,{once:true});
})();
