// Reference seams.png: the original 7 x 10 master has 134 x 167 px
// cells. The signs below are sampled from its top-left five columns.
// Both grid sizes share the same master pattern, not a new random outline.
const H=[
 [-1,-1,-1,-1,-1],[-1,-1,1,1,-1],[-1,1,1,-1,1],[-1,1,1,-1,-1],
 [-1,1,1,1,-1],[1,1,1,-1,1],[-1,1,-1,-1,-1],[-1,-1,-1,1,-1]
];
const V=[
 [1,1,1,-1],[1,-1,1,-1],[1,1,-1,1],[1,-1,-1,-1],[1,-1,-1,-1],
 [-1,1,-1,-1],[1,-1,1,1],[1,-1,-1,-1],[1,-1,-1,1]
];
export function referenceSign50(axis,a,b){return axis===0?H[a-1][b]:V[b][a-1];}
// Classic reference tab: straight spine, recessed neck, rounded mushroom
// head with rounded shoulders. Symmetric under reversal, so there is
// only ONE actual geometry for the outline, mask and reward piece.
export function referenceEdge50(ax,ay,bx,by,s,depth){
 const dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy),nx=dy/len,ny=-dx/len;
 const P=(u,v)=>[ax+dx*u+nx*v*depth*s,ay+dy*u+ny*v*depth*s];
 if(!s)return [['L',bx,by]];
 return [['L',...P(.395,0)],
  ['C',...P(.425,0),...P(.455,.012),...P(.455,.043)],
  ['C',...P(.455,.068),...P(.370,.075),...P(.370,.125)],
  ['C',...P(.370,.167),...P(.418,.195),...P(.50,.195)],
  ['C',...P(.582,.195),...P(.630,.167),...P(.630,.125)],
  ['C',...P(.630,.075),...P(.545,.068),...P(.545,.043)],
  ['C',...P(.545,.012),...P(.575,0),...P(.605,0)],
  ['L',bx,by]];
}
// Sampled gold (#c89955) with its bronze base. Reduced opacity and line
// width respect the reference's visual hierarchy even on a bright picture.
export const puzzleContour50=Object.freeze({
 dark:Object.freeze({width:2.65,color:'rgba(94,58,26,0.34)'}),
 gold:Object.freeze({width:1.12,color:'rgba(200,153,85,0.48)'})
});
export function paintPuzzleContour50(c,scale=1){
 c.save();c.lineCap='round';c.lineJoin='round';
 for(const p of [puzzleContour50.dark,puzzleContour50.gold]){
  c.lineWidth=p.width*scale;c.strokeStyle=p.color;c.stroke();
 }
 c.restore();
}
