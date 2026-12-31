// C04.03: a cached, original-art-aligned halo for the main Play stone.
// Reference-space coordinates are registered to the approved 850 x 1850 scene.
// The visible upper/side edges are lit; foreground plants and level stone
// obscure the bottom of the stone and are deliberately not outlined.
export const PLAY_GLOW_BOX=Object.freeze([232,1186,380,224]);
let cached;
function contour(c){
 c.beginPath();
 c.moveTo(268,1408);
 c.bezierCurveTo(263,1372,275,1335,289,1305);
 c.bezierCurveTo(306,1271,333,1243,361,1230);
 c.bezierCurveTo(387,1217,405,1221,431,1234);
 c.bezierCurveTo(465,1251,505,1278,536,1303);
 c.bezierCurveTo(563,1326,576,1347,572,1408);
}
export function makePlayGlow(makeCanvas=()=>document.createElement('canvas')){
 if(cached)return cached;
 const [x,y,w,h]=PLAY_GLOW_BOX;
 try{
  const layer=makeCanvas();layer.width=w;layer.height=h;
  const g=layer.getContext('2d');if(!g)return null;
  g.translate(-x,-y);g.lineJoin='round';g.lineCap='round';
  // Source-coordinate blur, built once. No per-frame filter or texture pass.
  contour(g);
  g.shadowColor='rgba(0,190,255,.96)';g.shadowBlur=25;g.strokeStyle='rgba(0,182,255,.38)';g.lineWidth=13;g.stroke();
  contour(g);
  g.shadowColor='rgba(38,222,255,.82)';g.shadowBlur=13;g.strokeStyle='rgba(55,220,255,.40)';g.lineWidth=6;g.stroke();
  // Remove illumination from the body of the stone, keeping exterior light.
  g.shadowBlur=0;g.shadowColor='transparent';g.globalCompositeOperation='destination-out';
  contour(g);g.lineTo(268,1408);g.closePath();g.fillStyle='#000';g.fill();
  g.globalCompositeOperation='source-over';
  contour(g);g.strokeStyle='rgba(144,242,255,.54)';g.lineWidth=2.6;g.stroke();
  // Taper naturally where the front leaves cover the rock.
  const pixels=g.getImageData(0,0,w,h),d=pixels.data;
  for(let row=0;row<h;row++){
   const t=Math.max(0,Math.min(1,(row+y-1368)/42)),alpha=1-t*t*(3-2*t);
   if(alpha===1)continue;for(let col=0;col<w;col++){const i=(row*w+col)*4+3;d[i]=Math.round(d[i]*alpha);}
  }
  g.putImageData(pixels,0,0);
  cached=layer;return layer;
 }catch{return null;}
}
export function paintPlayGlow(c,frame,pressed=false){
 const layer=makePlayGlow();if(!layer)return false;
 const [x,y,w,h]=PLAY_GLOW_BOX;
 c.save();c.globalCompositeOperation='screen';c.globalAlpha=pressed?1:.87;
 c.drawImage(layer,frame[0]+x*frame[2]/850,frame[1]+y*frame[3]/1850,w*frame[2]/850,h*frame[3]/1850);
 c.restore();return true;
}
