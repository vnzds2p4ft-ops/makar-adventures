// Cosmetic progression only: never writes campaign, wallet or QA data.
export const seenKey='makar.map.expedition.v4.seen';
export const visualSnapshot=cards=>cards.map(c=>({chapter:c.chapter,count:c.count,total:c.last-c.first+1,ready:c.ready,finished:c.finished}));
export function planRoute(previous,cards,{qa=false,reduced=false}={}){
 const next=visualSnapshot(cards);
 const valid=Array.isArray(previous)&&previous.length===next.length&&next.every((c,i)=>{const p=previous[i];return p&&p.chapter===c.chapter&&p.total===c.total&&Number.isInteger(p.count)&&p.count>=0&&p.count<=c.count&&typeof p.ready==='boolean'&&typeof p.finished==='boolean'&&(!p.ready||c.ready)&&(!p.finished||c.finished)});
 const animate=valid&&!qa&&!reduced;
 const from=animate?previous:next;
 return {next,from,reveals:animate?next.filter((c,i)=>c.ready&&!from[i].ready).map(c=>c.chapter):[],changed:animate&&next.some((c,i)=>c.count!==from[i].count||c.ready!==from[i].ready),fraction:(i,t)=>{const p=from[i],n=next[i];return Math.max(0,Math.min(1,(p.count+(n.count-p.count)*t)/n.total))}};
}
export function createRoutePainter(list,canvas){
 let raf=0,observer,disposed=false,plan,start,observed=[];
 const ctx=canvas.getContext?.('2d');
 function paint(t=1){
  if(disposed||!ctx||!plan)return;
  const bounds=list.getBoundingClientRect(),w=list.clientWidth,h=list.scrollHeight;
  if(!w||!h)return;
  const dpr=Math.min(1.5,globalThis.devicePixelRatio||1),cw=Math.ceil(w*dpr),ch=Math.ceil(h*dpr);
  if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  const points=Array.from(list.querySelectorAll('.mc-route-node'),n=>{const b=n.getBoundingClientRect();return [b.left+b.width/2-bounds.left,b.top+b.height/2-bounds.top]});
  const stroke=(pts,color,width,dash=[])=>{if(pts.length<2)return;ctx.beginPath();ctx.moveTo(...pts[0]);for(const p of pts.slice(1))ctx.lineTo(...p);ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke()};
  for(let i=0;i<points.length-1;i++){
   const [x,y]=points[i],[a,b]=points[i+1],curve=Array.from({length:81},(_,j)=>{const k=j/80;return [x+(a-x)*(k*k*(3-2*k))+Math.sin(k*Math.PI)*(-w*.022),y+(b-y)*k]});
   stroke(curve,'#26384f',11*w/420);stroke(curve,'#8195a2',2.5*w/420,[4*w/420,8*w/420]);
   const f=plan.fraction(i,t),len=Math.floor(f*80);
   if(len){const partial=curve.slice(0,len+1);stroke(partial,'#345b67',8*w/420);stroke(partial,plan.next[i].finished?'#a1c7a3':'#8fd1d0',3.5*w/420)}
  }
  ctx.setLineDash([]);
 }
 function resize(){paint(start==null?1:Math.min(1,(performance.now()-start)/1050))}
 if(ctx&&typeof ResizeObserver==='function'){observer=new ResizeObserver(resize);observer.observe(list)}
 globalThis.window?.addEventListener('resize',resize);
 return {update(next){
  if(raf)cancelAnimationFrame(raf);raf=0;plan=next;start=null;
  if(observer){observed.forEach(n=>observer.unobserve(n));observed=Array.from(list.querySelectorAll('.mc-chapter'));observed.forEach(n=>observer.observe(n))}
  if(!ctx)return;
  if(!plan.changed){paint();return}
  start=performance.now();const tick=now=>{if(disposed)return;const f=Math.min(1,(now-start)/1050);paint(1-Math.pow(1-f,3));if(f<1)raf=requestAnimationFrame(tick);else{raf=0;start=null}};paint(0);raf=requestAnimationFrame(tick);
 },destroy(){disposed=true;if(raf)cancelAnimationFrame(raf);observer?.disconnect();globalThis.window?.removeEventListener('resize',resize)}};
}
