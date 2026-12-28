import { COLORS } from './PhoenixB185Motion';
export type Color = keyof typeof COLORS;
function canvas(w:number,h:number){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
export function makeFlame(color:Color){
 const c=canvas(64,128),g=c.getContext('2d')!,p=COLORS[color];g.translate(32,110);
 const grad=g.createLinearGradient(0,-104,0,14);grad.addColorStop(0,p.rim+'00');grad.addColorStop(.28,p.rim+'65');grad.addColorStop(.60,p.mid);grad.addColorStop(.86,p.hot);grad.addColorStop(1,p.mid+'10');
 g.fillStyle=grad;g.beginPath();g.moveTo(-11,8);g.bezierCurveTo(-28,-25,1,-41,-10,-95);g.bezierCurveTo(15,-85,0,-60,23,-49);g.bezierCurveTo(9,-25,28,-23,11,6);g.closePath();g.fill();
 const core=g.createLinearGradient(0,-65,0,10);core.addColorStop(0,p.mid+'00');core.addColorStop(.55,p.hot+'d9');core.addColorStop(1,p.hot+'00');
 g.fillStyle=core;g.beginPath();g.moveTo(-5,6);g.quadraticCurveTo(-17,-17,5,-54);g.quadraticCurveTo(0,-31,10,-19);g.quadraticCurveTo(12,-5,3,8);g.closePath();g.fill();return c;
}
export function makeGlow(color:Color){
 const c=canvas(96,96),g=c.getContext('2d')!,p=COLORS[color],r=g.createRadialGradient(48,48,0,48,48,48);
 r.addColorStop(0,p.hot+'8a');r.addColorStop(.25,p.mid+'72');r.addColorStop(.55,p.rim+'28');r.addColorStop(1,p.rim+'00');g.fillStyle=r;g.fillRect(0,0,96,96);return c;
}
export function makeWake(color:Color){
 const c=canvas(256,80),g=c.getContext('2d')!,p=COLORS[color];
 // Tapered connected plasma, longitudinal transparency and translucent edge.
 const r=g.createLinearGradient(0,0,256,0);r.addColorStop(0,p.rim+'00');r.addColorStop(.25,p.rim+'22');r.addColorStop(.66,p.mid+'95');r.addColorStop(.96,p.hot+'b0');r.addColorStop(1,p.hot+'00');
 g.fillStyle=r;g.beginPath();g.moveTo(0,40);g.bezierCurveTo(68,39,155,18,235,4);g.quadraticCurveTo(255,10,256,40);g.quadraticCurveTo(255,70,235,76);g.bezierCurveTo(155,62,68,41,0,40);g.fill();
 const h=g.createLinearGradient(0,0,256,0);h.addColorStop(0,p.mid+'00');h.addColorStop(.38,p.mid+'55');h.addColorStop(.86,p.hot+'e6');h.addColorStop(1,p.hot+'00');
 g.fillStyle=h;g.beginPath();g.moveTo(22,40);g.bezierCurveTo(104,35,175,29,245,22);g.lineTo(255,40);g.lineTo(245,58);g.bezierCurveTo(175,51,104,45,22,40);g.fill();return c;
}
export function makeShadow(){
 const c=canvas(96,96),g=c.getContext('2d')!,q=g.createRadialGradient(48,48,2,48,48,48);
 q.addColorStop(0,'#020e19d9');q.addColorStop(.48,'#020e1988');q.addColorStop(1,'#020e1900');g.fillStyle=q;g.fillRect(0,0,96,96);return c;
}
export function makeSmoke(){
 const c=canvas(64,64),g=c.getContext('2d')!,q=g.createRadialGradient(32,32,2,32,32,32);
 q.addColorStop(0,'#28343d99');q.addColorStop(.5,'#263c4666');q.addColorStop(1,'#263c4600');g.fillStyle=q;g.fillRect(0,0,64,64);return c;
}
