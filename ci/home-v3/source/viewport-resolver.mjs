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
  // Both directions of WebKit width disagreement occur (including Display Zoom).
  // Never extend the native canvas beyond the narrower visible portrait viewport.
  // Keep the previous bounded physical-height recovery.
  const visualWidth=Number.isFinite(v.visualWidth)&&v.visualWidth>0&&Math.abs(v.visualWidth-screenWidth)<=Math.max(2,screenWidth*.05)?v.visualWidth:screenWidth;
  return {width:Math.min(width,screenWidth,visualWidth),height:screenHeight,reportedHeight:reported};
}

