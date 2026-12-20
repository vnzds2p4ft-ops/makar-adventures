// One portrait grid for every chapter, in reference units (377 reference px -> 709).
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function dock48Height(geo){
 return Math.max(Math.min(.23*geo.width,112,.22*geo.height),.153*geo.width+Math.max(0,geo.insets?.bottom||0));
}
export function home43Layout(geo){
 const h=geo.logicalHeight,s=geo.scale,dock=dock48Height(geo)/s;
 const safeTop=Math.max(0,(geo.insets?.top||0)/s);
 const density=clamp((h-safeTop-dock)/1370,.57,1),u=density;
 const top=safeTop+4*u;
 const av=118*u,avatarX=38+(118-av)/2;
 const titleY=top+122*u,progressY=titleY+92*u;
 const bannerBox=[108,titleY,493,112*u],progressBox=[154,progressY,401,61*u];
 const end=h-dock-30*u,playH=147*u,quickH=154*u,gap=24*u;
 const playY=end-playH,quickY=playY-gap-quickH;
 const panelTop=quickY-9*u,sceneEnd=panelTop+2;
 const ground=sceneEnd*.947,heroTop=progressY+68*u;
 const heroH=Math.max(0,Math.min(700,ground-heroTop)),heroW=Math.min(655,heroH*.835);
 return {top,titleY,progressY,density,dock,bannerBox,progressBox,walletBox:[97,top+17*u,585,83*u],
  sceneEnd,panelTop,ground,
  hero:[(709-heroW)/2,ground-heroH,heroW,heroH],
  ledge:[0,ground,709,sceneEnd-ground],
  gallery:{name:'gallery',box:[108,titleY,493,153*u]},
  hud:[{name:'avatar',box:[avatarX,top,av,av]},
   {name:'coins',box:[163,top+23*u,181,71*u]},
   {name:'lives',box:[348,top+23*u,133,71*u]},
   {name:'gems',box:[485,top+23*u,132,71*u]},
   {name:'settings',box:[620,top+23*u,60,71*u]}],
  actions:[...['tasks','treasure','tournament','events'].map((name,i)=>({name,box:[28+i*168,quickY,154,quickH]})),
   {name:'play',box:[99,playY,511,playH]}]};
}
// Preserve the original registered 25 masks and their uniform scaling, adjusting
// only the display transform so nothing lands on the controls in compact layouts.
export function registered48Transform(geo,lay,box){
 const [x,y,w,h]=box,top=Math.max(y,lay.progressBox[1]+lay.progressBox[3]+4);
 const k=Math.max(.05,Math.min(geo.sceneScale,Math.max(1,lay.panelTop-8-top)/h));
 return {ss:k,dx:(709-w*k)/2,dy:top};
}
export function cover43Dimensions(width,height,w,h){const scale=Math.max(w/width,h/height),sw=w/scale,sh=h/scale;return [(width-sw)/2,height-sh,sw,sh];}
