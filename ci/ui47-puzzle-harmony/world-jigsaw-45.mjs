// Deterministic, matching edges: 25 pieces in chapters 1–5, 45 from chapter 6.
export const WORLD_PUZZLE_COLUMNS=5,WORLD_PUZZLE_ROWS=5;
export const puzzleRows46=chapter=>chapter<=5?5:9;
function sign(seed,axis,a,b){let x=Math.imul(seed+11,0x9e3779b1)^Math.imul(axis+5,0x85ebca6b)^Math.imul(a+7,0xc2b2ae35)^Math.imul(b+1,0x27d4eb2d);x^=x>>>15;x=Math.imul(x,0x85ebca6b);return (x&1)?1:-1;}
/** Coordinates of a symmetric interlocking edge. Reversing direction and the
 * normal produces the exact same seam, including every Bezier control point. */
export function jigsawEdge45(ax,ay,bx,by,s,depth){
 const dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy),nx=dy/len,ny=-dx/len;
 const P=(u,v)=>[ax+dx*u+nx*v*depth*s,ay+dy*u+ny*v*depth*s];
 if(!s)return [['L',bx,by]];
 return [['L',...P(.34,0)],
 ['C',...P(.41,0),...P(.44,.025),...P(.42,.075)],
 ['C',...P(.34,.19),...P(.48,.27),...P(.50,.25)],
 ['C',...P(.52,.27),...P(.66,.19),...P(.58,.075)],
 ['C',...P(.56,.025),...P(.59,0),...P(.66,0)],
 ['L',bx,by]];
}
export function jigsawPath45(target,id,box,seed=1){
 const rows=puzzleRows46(seed);if(!Number.isInteger(id)||id<0||id>=5*rows)return false;
 const [x,y,w,h]=box,c=id%5,r=Math.floor(id/5),cw=w/5,ch=h/rows,depth=Math.min(cw,ch);
 const a=x+c*cw,b=y+r*ch,X=a+cw,Y=b+ch;
 const edges=[[a,b,X,b,r?sign(seed,0,r,c):0],[X,b,X,Y,c<4?sign(seed,1,c+1,r):0],[X,Y,a,Y,r<rows-1?-sign(seed,0,r+1,c):0],[a,Y,a,b,c?-sign(seed,1,c,r):0]];
 target.moveTo(a,b);for(const [ax,ay,bx,by,s] of edges)for(const cmd of jigsawEdge45(ax,ay,bx,by,s,depth)){if(cmd[0]==='L')target.lineTo(...cmd.slice(1));else target.bezierCurveTo(...cmd.slice(1));}target.closePath();return true;
}
export function jigsawBounds45(id,box,seed=1){
 const rows=puzzleRows46(seed);
 const [x,y,w,h]=box,c=id%5,r=Math.floor(id/5),cw=w/5,ch=h/rows,pad=.29*Math.min(cw,ch);
 const x1=Math.max(x,x+c*cw-pad),y1=Math.max(y,y+r*ch-pad),x2=Math.min(x+w,x+(c+1)*cw+pad),y2=Math.min(y+h,y+(r+1)*ch+pad);
 return [x1,y1,x2-x1,y2-y1];
}
export function worldPictureBox45(lay,artWidth,artHeight){
 const top=lay.progressY+64,bottom=lay.panelTop-8,available=Math.max(1,bottom-top);
 const k=Math.min(689/artWidth,available/artHeight),w=artWidth*k,h=artHeight*k;
 return [(709-w)/2,top+(available-h)/2,w,h];
}

/* AUTHOR_WORLD_ART_46 */

/** Stroke each interior seam exactly once, and never around the outer rectangle.
 * A released piece already has a visible color boundary; no line is needed. */
export function jigsawLockedSeams47(target,box,chapter,open=new Set()){
 const [x,y,w,h]=box,rows=puzzleRows46(chapter),cw=w/5,ch=h/rows,depth=Math.min(cw,ch);
 let count=0;
 function edge(ax,ay,bx,by,s){
  target.moveTo(ax,ay);
  for(const cmd of jigsawEdge45(ax,ay,bx,by,s,depth)){
   if(cmd[0]==='L')target.lineTo(...cmd.slice(1));else target.bezierCurveTo(...cmd.slice(1));
  }
  count++;
 }
 for(let r=1;r<rows;r++)for(let c=0;c<5;c++){
  const a=r*5+c,b=a-5;
  if(!open.has(a)&&!open.has(b))edge(x+c*cw,y+r*ch,x+(c+1)*cw,y+r*ch,sign(chapter,0,r,c));
 }
 for(let r=0;r<rows;r++)for(let c=1;c<5;c++){
  const a=r*5+c,b=a-1;
  if(!open.has(a)&&!open.has(b))edge(x+c*cw,y+r*ch,x+c*cw,y+(r+1)*ch,sign(chapter,1,c,r));
 }
 return count;
}
