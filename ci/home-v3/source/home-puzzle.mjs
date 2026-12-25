// Classic 5-column Home mosaic, centred in the original 7 x 10 artboard.
// The old even columns and tall cells return; piece IDs, counts and the
// seeded acquisition order stay identical. Only the Home artwork geometry
// changes, never the authoritative progress or the fallback renderer.
import {scenePieceCount} from '../scene/scene.mjs';
import {referenceEdge50,referenceSign50} from '../scene/puzzle-grid.mjs';
export function homePuzzleGeometry(chapter){
 const box=[134,382,673,836],columns=Array.from({length:6},(_,i)=>box[0]+box[2]*i/5);
 const rows=scenePieceCount(chapter)/5,ch=box[3]/rows,depth=Math.min(ch,box[2]/5);
 return {box,columns,rows,ch,depth,top:box[1]};
}
function edge(c,ax,ay,bx,by,sign,depth){
 for(const cmd of referenceEdge50(ax,ay,bx,by,sign,depth)){
  if(cmd[0]==='L')c.lineTo(...cmd.slice(1));else c.bezierCurveTo(...cmd.slice(1));
 }
}
export function homePiecePath(c,id,chapter){
 const {columns,rows,ch,top,depth}=homePuzzleGeometry(chapter);
 if(!Number.isInteger(id)||id<0||id>=5*rows)return false;
 const col=id%5,r=Math.floor(id/5),x=columns[col],X=columns[col+1],y=top+r*ch,Y=y+ch;
 c.moveTo(x,y);
 edge(c,x,y,X,y,r?referenceSign50(0,r,col):0,depth);
 edge(c,X,y,X,Y,col<4?referenceSign50(1,col+1,r):0,depth);
 edge(c,X,Y,x,Y,r<rows-1?-referenceSign50(0,r+1,col):0,depth);
 edge(c,x,Y,x,y,col?-referenceSign50(1,col,r):0,depth);
 c.closePath();return true;
}
export function homeLockedSeams(c,chapter,open){
 const {rows,ch,top,depth,columns}=homePuzzleGeometry(chapter);let count=0;
 for(let r=1;r<rows;r++)for(let col=0;col<5;col++){
  const a=r*5+col;if(open.has(a)&&open.has(a-5))continue;
  const y=top+r*ch;c.moveTo(columns[col],y);
  edge(c,columns[col],y,columns[col+1],y,referenceSign50(0,r,col),depth);count++;
 }
 for(let r=0;r<rows;r++)for(let col=1;col<5;col++){
  const a=r*5+col;if(open.has(a)&&open.has(a-1))continue;
  const x=columns[col],y=top+r*ch;c.moveTo(x,y);
  edge(c,x,y,x,y+ch,referenceSign50(1,col,r),depth);count++;
 }
 return count;
}
export function captureHomePiece(bg,mapping,id,chapter,makeCanvas,protect){
 const {rows,ch,top,depth,columns}=homePuzzleGeometry(chapter);
 if(!bg||!Number.isInteger(id)||id<0||id>=5*rows)return;
 const col=id%5,r=Math.floor(id/5),pad=Math.ceil(depth*.195)+3;
 const x=Math.floor(columns[col]-pad),y=Math.floor(top+r*ch-pad);
 const width=Math.ceil(columns[col+1]+pad)-x,height=Math.ceil(top+(r+1)*ch+pad)-y;
 const canvas=makeCanvas(width,height),c=canvas.getContext('2d');
 c.save();c.translate(-x,-y);c.beginPath();homePiecePath(c,id,chapter);c.clip();
 if(protect)protect(c);c.drawImage(bg,...mapping);c.restore();return {canvas,x,y,width,height};
}

