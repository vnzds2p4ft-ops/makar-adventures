// Approved A V4 art: 1260px reference coordinates, independent PNGs and real state.
export const HUD_ASSETS=['frame','counter','coin','plus','heart','banner','gear'].map(n=>'hud-v4/'+n);
export function hudLayoutV4(l){
 const q=l.u/1260,originX=l.x,originY=Math.max(l.top+4,l.hud[1]-5*q);
 const at=(x,y,w,h)=>[originX+x*q,originY+y*q,w*q,h*q];
 const avatar=at(518,14,230,246),avatarArtwork=at(545,45,178,178);
 const banner=at(746,75,470,146),gear=at(1110,159,113,115);
 const coinWell=at(49,96,240,111),lifeWell=at(293,102,217,92);
 const bannerHit=at(749,75,350,146);
 const hud=at(22,14,1216,260),shell=at(22,46,1216,200);
 const topKeys=new Set(['avatar','banner','coinWell','gemWell','lifeWell','gear']);
 const hits=[{name:'avatar',box:avatar},{name:'banner',box:bannerHit},{name:'coinWell',box:coinWell},{name:'lifeWell',box:lifeWell},{name:'gear',box:gear},...l.hits.filter(h=>!topKeys.has(h.name))];
 // Keep page selectors under the gear, with at least 12 reference px of clear space.
 const toggleY=Math.max(l.toggle[1],originY+286*q),dy=toggleY-l.toggle[1];
 const toggle=[l.toggle[0],toggleY,l.toggle[2],l.toggle[3]];
 for(const h of hits)if(h.name==='puzzleView'||h.name==='islandView')h.box=[h.box[0],h.box[1]+dy,h.box[2],h.box[3]];
 return {...l,hudV4:true,hudOrigin:[originX,originY],hudScale:q,hud,shell,avatar,avatarArtwork,banner,bannerHit,bannerCut:0,gear,coinWell,lifeWell,gemWell:null,levelBadge:null,toggle,hits};
}
function fitText(c,text,x,y,size,maxWidth,white=false){
 c.save();c.font='900 '+size+'px "Makar Sapphire Soft", "M PLUS Rounded 1c", Arial, sans-serif';c.textAlign='center';c.textBaseline='alphabetic';c.lineJoin='round';
 const val=String(text),m=c.measureText(val);
 y+=(Number.isFinite(m.actualBoundingBoxAscent)?(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2:0);
 c.strokeStyle=white?'#ae091d':'#ffffff';c.lineWidth=white?3:2;c.strokeText(val,x,y,maxWidth);
 c.fillStyle=white?'#ffffff':'#281568';c.fillText(val,x,y,maxWidth);c.restore();
}
function bannerPath(c){c.beginPath();c.moveTo(746,75);c.lineTo(1167,75);c.quadraticCurveTo(1216,75,1216,122);c.lineTo(1216,174);c.quadraticCurveTo(1216,221,1167,221);c.lineTo(746,221);c.closePath();}
export function paintHudV4(c,a,l,state,profile,crop){
 const [ox,oy]=l.hudOrigin,q=l.hudScale;
 c.save();c.translate(ox,oy);c.scale(q,q);
 const draw=(k,x,y,w,h)=>{const im=a['hud-v4/'+k];if(im)c.drawImage(im,x,y,w,h);};
 const pressed=(name,x,y,w,h,fn)=>{c.save();if(state.pressed===name){c.translate(x+w/2,y+h/2);c.scale(.97,.97);c.translate(-x-w/2,-y-h/2);}fn();c.restore();};
 draw('frame',22,14,1216,246.37168);
 draw('counter',52,109,237,78);draw('counter',345,109,165,78);
 c.save();bannerPath(c);c.clip();draw('banner',719,70,520,156);
 if(profile.banner){const source=crop(profile.banner,470/146);c.drawImage(profile.banner,...source,746,75,470,146);}c.restore();
 if(profile.avatar){c.save();c.beginPath();c.roundRect(545,45,178,178,35);c.clip();const im=profile.avatar,side=Math.min(im.width,im.height);c.drawImage(im,(im.width-side)/2,(im.height-side)/2,side,side,545,45,178,178);c.restore();}
 if(profile.frame)c.drawImage(profile.frame,518,14,230,246);
 pressed('coinWell',49,96,240,111,()=>{draw('coin',49,96,100,102.64);draw('plus',111,157,50,51.1);
  const coins=Number(state.coins);fitText(c,Number.isFinite(coins)?Math.max(0,Math.trunc(coins)).toLocaleString('ru-RU').replace(/\u00a0/g,' '):'0',216,148,32,130);});
 pressed('lifeWell',293,102,217,92,()=>{draw('heart',293,102,104,91.84);fitText(c,state.unlimitedLives?'∞':Math.max(0,Math.trunc(Number(state.lives)||0)),345,148,40,66,true);
  const full=Number(state.lives)>=5,remaining=state.lifeCountdown??state.lifeTimerText;
  const status=state.unlimitedLives?'∞':full?'Full':typeof remaining==='string'?remaining:' / 5';fitText(c,status,452,148,35,102);});
 pressed('gear',1110,159,113,115,()=>draw('gear',1110,159,113,114.88));
 c.restore();
}
