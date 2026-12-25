// Sapphire modal material: original stationary interface art, at 2x density.
// Only the shared chrome is repainted; gameplay textures and character art stay intact.
import { Texture } from 'pixi.js';

type Kind = 'frame'|'header'|'primary'|'secondary'|'gold'|'disabled'|'close'|'pill';
const aliases: Readonly<Record<string,Kind>> = Object.freeze({
    frame:'frame','dialog-frame':'frame',header:'header','header-leaf':'header',
    teal:'primary','button-green':'primary',red:'secondary','button-wood':'secondary',
    'button-gold':'gold','button-disabled':'disabled',close:'close','round-close':'close',
    pill:'pill','reward-pill':'pill',
});
const cache=new Map<Kind,Texture>();
type Stops=readonly (readonly [number,string])[];
const bevel:Stops=[[0,'#a2c0cf'],[.12,'#769fb5'],[.52,'#4e839e'],[.86,'#37657e'],[1,'#224a64']];
const face:Stops=[[0,'#487b97'],[.22,'#365e79'],[.76,'#2b526d'],[1,'#24475f']];
const inset:Stops=[[0,'#477590'],[.48,'#355f7a'],[1,'#244760']];
function gradient(c:CanvasRenderingContext2D,y:number,h:number,stops:Stops){
    const g=c.createLinearGradient(0,y,0,y+h);
    for(const [t,color] of stops)g.addColorStop(t,color);
    return g;
}
function path(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number){
    r=Math.max(0,Math.min(r,w/2,h/2));c.beginPath();
    c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);
    c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);
    c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();
}
function rr(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number,fill:string|CanvasGradient,stroke?:string,line=1){
    path(c,x,y,w,h,r);c.fillStyle=fill;c.fill();
    if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke();}
}
function frame(c:CanvasRenderingContext2D,w:number,h:number){
    rr(c,2,5,w-4,h-7,26,'#17374e');
    rr(c,2,2,w-4,h-8,25,gradient(c,2,h-8,bevel),'#b4ced7b0',.8);
    rr(c,5,5,w-10,h-14,22,gradient(c,5,h-14,face),'#294e65',1.15);
    rr(c,9,9,w-18,h-22,19,gradient(c,9,h-22,face),'#8bb0c55c',.85);
}
function header(c:CanvasRenderingContext2D,w:number,h:number){
    // A shallow rounded sapphire cap, not the former wood/gold leaf.
    rr(c,4,7,w-8,h-10,23,'#18394f');
    rr(c,3,5,w-6,h-12,22,gradient(c,5,h-12,bevel),'#b4ced7bd',.85);
    rr(c,6,8,w-12,h-18,19,gradient(c,8,h-18,[[0,'#5d8ba7'],[.5,'#3f6d88'],[1,'#2a506b']]),'#294b65',1);
    rr(c,10,12,w-20,h-26,16,gradient(c,12,h-26,[[0,'#4d7b96'],[1,'#335e79']]),'#adcbda5a',.6);
}
function button(c:CanvasRenderingContext2D,w:number,h:number,kind:Kind){
    const primary=kind==='primary',disabled=kind==='disabled',gold=kind==='gold';
    const rim:Stops=primary?[[0,'#c2d9a5'],[.32,'#9fbc83'],[1,'#436b48']]:disabled?[[0,'#829eaa'],[1,'#425766']]:gold?[[0,'#edcf87'],[1,'#8c6a35']]:bevel;
    const core:Stops=primary?[[0,'#87ad69'],[.3,'#6e9956'],[1,'#476e43']]:disabled?[[0,'#54717d'],[1,'#405d6d']]:inset;
    rr(c,3,5,w-6,h-7,13,'#17374e');
    rr(c,3,2,w-6,h-7,13,gradient(c,2,h-7,rim),primary?'#b7d29f':'#a0bcca9f',.8);
    rr(c,5.5,4.5,w-11,h-12,11,gradient(c,4.5,h-12,core),primary?'#4d7948':'#2b4e63',.85);
    path(c,8,7,w-16,h-17,8);
    c.save();c.clip();
    const sheen=c.createLinearGradient(0,7,0,h/2);
    sheen.addColorStop(0,'#ffffff1c');sheen.addColorStop(1,'#ffffff00');
    c.fillStyle=sheen;c.fillRect(8,7,w-16,h/2);c.restore();
}
function glyphClose(c:CanvasRenderingContext2D,w:number,h:number){
    const x=w/2,y=h/2;
    rr(c,3,4,w-6,h-6,w/2,'#17374e');
    rr(c,2,2,w-4,h-6,w/2,gradient(c,2,h-6,bevel),'#abc8d5',.75);
    rr(c,5,5,w-10,h-12,w/2,gradient(c,5,h-12,inset),'#183b53',.8);
    c.lineCap='round';c.lineWidth=3.2;c.strokeStyle='#fff0d5';c.beginPath();
    c.moveTo(x-5,y-6);c.lineTo(x+5,y+4);c.moveTo(x+5,y-6);c.lineTo(x-5,y+4);c.stroke();
}
function pill(c:CanvasRenderingContext2D,w:number,h:number){
    rr(c,2,3,w-4,h-5,15,'#18394f');
    rr(c,2,1,w-4,h-5,15,gradient(c,1,h-5,bevel),'#9fc0cda0',.8);
    rr(c,4,3,w-8,h-9,13,gradient(c,3,h-9,[[0,'#22465e'],[1,'#2d5870']]),'#163b52',.65);
}
export function sapphirePopupTexture(name:string):Texture|undefined {
    const kind=aliases[name];
    if(!kind||typeof document==='undefined')return undefined;
    const existing=cache.get(kind);if(existing)return existing;
    const [w,h]=kind==='frame'?[350,350]:kind==='header'?[302,70]:kind==='close'?[40,42]:kind==='pill'?[144,34]:[250,52];
    try{
        const canvas=document.createElement('canvas');canvas.width=w*2;canvas.height=h*2;
        const c=canvas.getContext('2d');if(!c)return undefined;c.scale(2,2);
        if(kind==='frame')frame(c,w,h);
        else if(kind==='header')header(c,w,h);
        else if(kind==='close')glyphClose(c,w,h);
        else if(kind==='pill')pill(c,w,h);
        else button(c,w,h,kind);
        const texture=Texture.from(canvas);texture.source.scaleMode='linear';cache.set(kind,texture);return texture;
    }catch(error){
        console.warn('[Sapphire Popups] Existing artwork fallback:',kind,error);return undefined;
    }
}
