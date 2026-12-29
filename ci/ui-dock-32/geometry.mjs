// Same slot geometry drives actual DOM button bounds and the canvas fallback.
export function dockFractions(active=2){
 const selected=Number.isInteger(active)&&active>=0&&active<5?active:2;
 const wide=.32,narrow=(1-wide)/4;let x=0;
 return Array.from({length:5},(_,i)=>{
  const width=i===4?1-x:(i===selected?wide:narrow);
  const slot={left:x,width,selected:i===selected};
  x+=width;return slot;
 });
}
