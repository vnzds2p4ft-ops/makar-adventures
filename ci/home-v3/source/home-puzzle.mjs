// Full-width organic chapter mosaic. Stable row-major IDs and shared cubic
// seams preserve all saved progress and exact reward captures.
import {scenePieceCount} from '../scene/scene.mjs';
const W=941, COLS=5, cache=new Map();
const noise=(seed)=>{let x=seed|0;x=Math.imul(x^(x>>>16),0x45d9f3b);x=Math.imul(x^(x>>>16),0x45d9f3b);return ((x^(x>>>16))>>>0)/4294967295;};
const jitter=(seed,range)=>(noise(seed)*2-1)*range;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]];
// A canonical edge owns its exact Bézier control points. Reversing it
// swaps both controls, so two neighbour pieces have no gaps or overlaps.
function seam(a,b,seed,depth,tab=true,straight=false){
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
 if(straight)return [{a,b,type:'L'}];
 const n=[dy/len,-dx/len],bend=jitter(seed+1,Math.min(depth*.06,9)),sign=noise(seed+2)>.5?1:-1;
 const p=(u,v=0)=>add([a[0]+u*dx,a[1]+u*dy],[n[0]*(v+bend*Math.sin(Math.PI*u)),n[1]*(v+bend*Math.sin(Math.PI*u))]);
 const parts=[];let last=a;
 const curve=(q,r,z)=>{parts.push({a:last,b:z,q,r,type:'C'});last=z;};
 if(!tab){curve(p(.30),p(.71),b);return parts;}
 // Each tab varies in centre, head width, neck, height and asymmetry.
 const m=.44+noise(seed+3)*.12,half=.112+noise(seed+4)*.037,neck=.042+noise(seed+5)*.018;
 const h=sign*Math.min(depth,len)*(.15+noise(seed+6)*.068),skew=jitter(seed+7,.025);
 curve(p((m-half)*.38),p(m-neck-.025),p(m-neck,0));
 curve(p(m-neck+.018,h*.05),p(m-half,h*.31),p(m-half,h*.55));
 curve(p(m-half,h*.84),p(m-half*.56,h*(.96+skew)),p(m+skew,h));
 curve(p(m+half*.61,h*(1.02-skew)),p(m+half,h*.83),p(m+half,h*.56));
 curve(p(m+half,h*.31),p(m+neck-.02,h*.05),p(m+neck,0));
 curve(p(m+neck+.065),p(.94),b);
 return parts;
}
export function homePuzzleGeometry(chapter){
 if(cache.has(chapter))return cache.get(chapter);
 const rows=scenePieceCount(chapter)/COLS,seed=chapter*21383,top=340,bottom=1258,ch=(bottom-top)/rows;
 // Broad, unequal columns and diagonally shifted row junctions. The
 // outside edges touch the screen, rather than fencing off a central box.
 const baseX=[0,152+jitter(seed+1,21),345+jitter(seed+2,26),545+jitter(seed+3,27),752+jitter(seed+4,20),W];
 const vertices=Array.from({length:rows+1},(_,r)=>Array.from({length:COLS+1},(_,col)=>{
  const local=seed+r*97+col*157;
  const x=col===0?0:col===COLS?W:baseX[col]+Math.sin(r*.86+col*.94+chapter*.75)*27+jitter(local+13,17);
  const y=top+r*ch+Math.sin(col*.91+r*.62+chapter*.47)*Math.min(27,ch*.15)+jitter(local+31,Math.min(20,ch*.13))+(col-2.5)*Math.min(5,ch*.03)*Math.sin(r*1.16+chapter);
  return [x,y];
 }));
 const horizontal=Array.from({length:rows+1},(_,r)=>Array.from({length:COLS},(_,col)=>seam(vertices[r][col],vertices[r][col+1],seed+10000+r*101+col*71,Math.min(ch,170),r>0&&r<rows)));
 const vertical=Array.from({length:rows},(_,r)=>Array.from({length:COLS+1},(_,col)=>seam(vertices[r][col],vertices[r+1][col],seed+20000+r*103+col*73,Math.min(ch,170),col>0&&col<COLS,col===0||col===COLS)));
 const yMin=Math.min(...vertices[0].map(p=>p[1]))-10,yMax=Math.max(...vertices[rows].map(p=>p[1]))+10;
 const g={rows,vertices,horizontal,vertical,box:[0,yMin,W,yMax-yMin]};
 cache.set(chapter,g);return g;
}
function append(c,parts,reverse=false){
 for(const e of reverse?parts.slice().reverse():parts){
  if(e.type==='L')c.lineTo(...(reverse?e.a:e.b));
  else c.bezierCurveTo(...(reverse?e.r:e.q),...(reverse?e.q:e.r),...(reverse?e.a:e.b));
 }
}
function pieceEdges(id,chapter){
 const g=homePuzzleGeometry(chapter);if(!Number.isInteger(id)||id<0||id>=COLS*g.rows)return null;
 const col=id%COLS,r=Math.floor(id/COLS);
 return {start:g.vertices[r][col],edges:[g.horizontal[r][col],g.vertical[r][col+1],g.horizontal[r+1][col],g.vertical[r][col]]};
}
export function homePiecePath(c,id,chapter){
 const p=pieceEdges(id,chapter);if(!p)return false;
 c.moveTo(...p.start);p.edges.forEach((edge,i)=>append(c,edge,i>=2));c.closePath();return true;
}
export function homeLockedSeams(c,chapter,open){
 const g=homePuzzleGeometry(chapter);let count=0;
 for(let r=1;r<g.rows;r++)for(let col=0;col<COLS;col++){
  const a=r*COLS+col;if(open.has(a)&&open.has(a-COLS))continue;
  c.moveTo(...g.vertices[r][col]);append(c,g.horizontal[r][col]);count++;
 }
 for(let r=0;r<g.rows;r++)for(let col=1;col<COLS;col++){
  const a=r*COLS+col;if(open.has(a)&&open.has(a-1))continue;
  c.moveTo(...g.vertices[r][col]);append(c,g.vertical[r][col]);count++;
 }
 return count;
}
export function captureHomePiece(bg,mapping,id,chapter,makeCanvas){
 const p=pieceEdges(id,chapter);if(!bg||!p)return;
 // Every control point lies inside the convex hull, so these bounds safely
 // include the full irregular silhouette, regardless of tab direction.
 const points=p.edges.flatMap(edge=>edge.flatMap(e=>[e.a,e.b,...(e.q?[e.q,e.r]:[])]));
 const pad=3,x=Math.max(0,Math.floor(Math.min(...points.map(p=>p[0])))-pad),y=Math.max(0,Math.floor(Math.min(...points.map(p=>p[1])))-pad);
 const width=Math.min(W,Math.ceil(Math.max(...points.map(p=>p[0])))+pad)-x,height=Math.ceil(Math.max(...points.map(p=>p[1])))+pad-y;
 if(width<=0||height<=0)return;
 const canvas=makeCanvas(width,height),c=canvas.getContext('2d');
 c.save();c.translate(-x,-y);c.beginPath();homePiecePath(c,id,chapter);c.clip();
 c.drawImage(bg,...mapping);c.restore();return {canvas,x,y,width,height};
}
