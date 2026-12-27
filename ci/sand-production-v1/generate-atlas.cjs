/** Artist-approved Sand V1 render. Offline only: requires @napi-rs/canvas and sharp.
 * Same proportions, colors and fine matte grain as the approved animation, exported
 * as registered layers. No runtime canvas/texture generation. */
const {createCanvas}=require('@napi-rs/canvas');
const sharp=require('sharp');
const path=require('node:path');
const canvas=createCanvas(768,512),ctx=canvas.getContext('2d');
const rnd=i=>((Math.sin(i*78.233+17.17)*43758.5453)%1+1)%1;
function grad(x,y,w,h,c1,c2){const g=ctx.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,c1);g.addColorStop(1,c2);return g;}
function ground(){
 ctx.save();const x=-56,y=-56;ctx.beginPath();ctx.roundRect(x,y,112,112,9);
 ctx.fillStyle=grad(x,y,0,118,'#edc879','#bf9247');ctx.fill();ctx.clip();
 for(let i=0;i<420;i++){ctx.fillStyle=i%3===0?'#b48745':i%3===1?'#ffe4a5':'#d8aa5a';ctx.globalAlpha=.16+rnd(i+121)*.24;const d=.5+rnd(i+123)*1.1;ctx.fillRect(x+rnd(i+4)*112,y+rnd(i+42)*112,d,d);}
 ctx.restore();
}
function bank(h){
 const x=-55,y=54;ctx.save();ctx.beginPath();ctx.moveTo(x,y-36*h);
 ctx.bezierCurveTo(-38,y-48*h,-30,y-23*h,-7,y-22*h);
 ctx.bezierCurveTo(14,y-22*h,28,y-44*h,54,y-39*h);
 ctx.lineTo(55,y-7);ctx.quadraticCurveTo(54,y+1,45,y+1);ctx.lineTo(x+8,y+1);ctx.quadraticCurveTo(x,y,x,y-7);ctx.closePath();
 ctx.fillStyle=grad(x,y-42*h,0,45*h,'#f0cc83','#c79542');ctx.fill();ctx.clip();
 for(let i=0;i<400;i++){ctx.fillStyle=i%3===0?'#fff0ac':i%3===1?'#a77a3e':'#e9b769';ctx.globalAlpha=.2+rnd(i+31)*.4;const d=.4+rnd(i+225)*1.15;ctx.fillRect(x+rnd(i+21)*110,y-54*h+rnd(i+88)*57*h,d,d);}
 ctx.globalAlpha=.55;ctx.beginPath();ctx.moveTo(x+3,y-10);ctx.quadraticCurveTo(-3,y-25*h,44,y-16*h);ctx.strokeStyle='#f7d991';ctx.lineWidth=1.7;ctx.stroke();ctx.restore();
}
const sprites=[ground,()=>bank(1),()=>bank(.38),()=>{ground();bank(1);}];
sprites.forEach((draw,i)=>{ctx.save();ctx.translate((i%3)*256+128,Math.floor(i/3)*256+128);ctx.scale(252/118,252/118);draw();ctx.restore();});
sharp(canvas.toBuffer('image/png')).webp({quality:94,alphaQuality:100}).toFile(path.join(__dirname,'atlas.webp')).then(info=>console.log(info));
