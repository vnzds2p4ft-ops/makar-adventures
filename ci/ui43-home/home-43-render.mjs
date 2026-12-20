// Only the original Home canvas is redesigned. All game data remains host-owned.
export function home43Layout(geo) {
 const h=geo.logicalHeight,s=geo.scale;
 const top=Math.max(27,(geo.insets.top||0)/s+12);
 const dock=Math.min(.18*geo.width,90,.18*geo.height)/s;
 const end=h-dock-18;
 const playH=115,quickH=120,gap=17;
 const playY=end-playH,quickY=playY-gap-quickH;
 const titleY=top+96,progressY=titleY+78;
 const panelTop=quickY-15,sceneEnd=panelTop+2;
 // A fixed ground contact inside the terrace, preserving the original sprite ratio.
 const ground=sceneEnd*.947;
 const heroTop=progressY+54;
 const heroH=Math.max(0,Math.min(700,ground-heroTop));
 const heroW=Math.min(655,heroH*.835);
 return {top,titleY,progressY,sceneEnd,panelTop,ground,
  hero:[(709-heroW)/2,ground-heroH,heroW,heroH],
  ledge:[0,ground,709,sceneEnd-ground],
  gallery:{name:'gallery',box:[88,titleY,533,131]},
  hud:[{name:'avatar',box:[15,top-5,92,92]},
       {name:'coins',box:[113,top+10,184,59]},{name:'lives',box:[302,top+10,139,59]},
       {name:'gems',box:[446,top+10,164,59]},{name:'settings',box:[621,top+10,62,59]}],
  actions:[...['tasks','treasure','tournament','events'].map((name,i)=>({name,box:[32+i*165,quickY,150,quickH]})),
    {name:'play',box:[102,playY,505,playH]}]};
}
export function cover43Dimensions(width,height,w,h){
 const scale=Math.max(w/width,h/height), sw=w/scale,sh=h/scale;
 // Align the terrace to the lower boundary. A tall viewport crops symmetrically horizontally.
 return [(width-sw)/2,height-sh,sw,sh];
}
