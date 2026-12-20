// Small authored material marks, clipped to each surface. Stable seeds make the
// master sprites and their emergency vector render deterministic.
export function rng521(seed){let v=seed>>>0;return ()=>{v=(Math.imul(v,1664525)+1013904223)>>>0;return v/4294967296;};}
export function glow521(c,x,y,r,color,w,h){
 if(!(r>0))return;const g=c.createRadialGradient(x,y,0,x,y,r);
 if(!g||typeof g.addColorStop!=='function')return;
 g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,w,h);
}
export function grain521(c,{x=0,y=0,w,h,seed=12,kind='paper',count=260}){
 const rand=rng521(seed),wood=kind==='wood',metal=kind==='metal';c.save();
 // Broad variations of tone rather than a printed pattern. Kept below the label contrast.
 for(let i=0;i<(metal?4:12);i++){
  const xx=x+rand()*w,yy=y+rand()*h,r=(metal?7:18)+rand()*(wood?42:32);
  if(x||y){c.save();c.translate(x,y);glow521(c,xx-x,yy-y,r,i%2?'rgba(255,230,177,.065)':wood?'rgba(37,15,5,.14)':'rgba(153,92,32,.095)',w,h);c.restore();}
  else glow521(c,xx,yy,r,i%2?'rgba(255,230,177,.065)':wood?'rgba(37,15,5,.14)':'rgba(153,92,32,.095)',w,h);
 }
 // Short asymmetric pores and fine fibers, never glowing or black.
 for(let i=0;i<count;i++){
  const xx=x+rand()*w,yy=y+rand()*h,len=wood?2+rand()*16:metal?.7+rand()*2.2:.4+rand()*2.2;
  c.strokeStyle=i%3===0?(wood?'rgba(255,206,145,.14)':'rgba(255,250,223,.22)'):(wood?'rgba(40,19,7,.15)':'rgba(126,77,30,.11)');
  c.lineWidth=.35+rand()*.65;c.beginPath();c.moveTo(xx,yy);c.quadraticCurveTo(xx+len*.54,yy+(rand()-.5)*(wood?2:1.7),xx+len,yy+(rand()-.5));c.stroke();
 }
 // Wood has sparse soft grain curves running along the horizontal cut.
 if(wood)for(let i=0;i<12;i++){
  const yy=y+3+rand()*(h-6),xx=x+rand()*w*.65,len=18+rand()*w*.27;
  c.lineWidth=.55+rand()*.8;c.strokeStyle=i%2?'rgba(255,190,113,.075)':'rgba(37,15,5,.13)';
  c.beginPath();c.moveTo(xx,yy);c.bezierCurveTo(xx+len*.26,yy-1.6,xx+len*.64,yy+1.9,xx+len,yy-.5);c.stroke();
 }
 c.restore();
}
// A few hand-placed imperfect edge marks, a dark core and a tiny warm lower lip.
export function wear521(c,marks,{dark='rgba(107,57,20,.48)',light='rgba(255,236,179,.54)',weight=.9}={}){
 c.save();c.lineCap='round';c.lineJoin='round';
 for(const pts of marks){
  for(const [dy,color] of [[.8,light],[0,dark]]){
   c.strokeStyle=color;c.lineWidth=weight;c.beginPath();
   pts.forEach(([x,y],i)=>i?c.lineTo(x,y+dy):c.moveTo(x,y+dy));c.stroke();
  }
 }
 c.restore();
}
