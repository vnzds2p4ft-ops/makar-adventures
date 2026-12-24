// Physical iPhone viewport with a bounded correction for WebKit's transient
// slightly wider layout size. Do not affect browser chrome, keyboards, hidden
// documents, intentional zoom, landscape, split view or unrelated screens.
export function resolveAtlantisViewport(v) {
  if (!v.home || !v.ios || !v.standalone || v.editing || v.hidden) return null;
  const {width,height,screenWidth,screenHeight}=v;
  if (![width,height,screenWidth,screenHeight].every(n=>Number.isFinite(n)&&n>0)) return null;
  if (width>=height || screenWidth>=screenHeight || screenHeight/screenWidth<1.55) return null;
  const scale=Number.isFinite(v.visualScale)?v.visualScale:1;
  if (Math.abs(scale-1)>.02 || Math.abs(width-screenWidth)>Math.max(2,screenWidth*.05)) return null;
  const reported=Math.max(height,Number.isFinite(v.visualBottom)?v.visualBottom:0);
  const gap=screenHeight-reported;
  if (gap < -2 || gap > 80) return null;
  // screen.width is the physical CSS width; using a stale innerWidth widened
  // the HUD and clipped the fifth tab. Height includes the native tail.
  return {width:screenWidth,height:screenHeight,reportedHeight:reported};
}

