// Locked cells tint the approved picture rather than replacing its colors.
// 82% of the original RGB remains; a restrained warm sand mix softens the rest.
export function tintLockedSand49(data){
 for(let i=0;i<data.length;i+=4){
  const r=data[i],g=data[i+1],b=data[i+2],l=.2126*r+.7152*g+.0722*b;
  data[i]=Math.round(.82*r+.18*Math.min(255,.94*l+22));
  data[i+1]=Math.round(.82*g+.18*Math.min(255,.94*l+13));
  data[i+2]=Math.round(.82*b+.18*Math.max(0,.94*l-3));
 }
 return data;
}
export const puzzleSeam49=Object.freeze({width:2.05,color:'rgba(58,39,23,0.39)'});
