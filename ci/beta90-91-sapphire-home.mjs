// BETA 9.0/9.1 — unified Sapphire menu skin and live home chapter progress.
// Existing navigation, economy, campaign and approved gameplay HUD remain intact.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {inflateSync,deflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/screens/GameScreen.ts','src/ui/PremiumHud.ts','src/ui/Shelf.ts','src/ui/PremiumGameplayLayout.ts','src/ui/PremiumHudComposition.ts','src/match3/Match3Piece.ts'];
const sha=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex');
const before=frozen.map(sha);
function edit(file,a,b){const p=root+file,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Sapphire menu source mismatch: '+file+' / '+a);fs.writeFileSync(p,s.replace(a,b));}
fs.copyFileSync(new URL('./beta90-sapphire-theme.ts.txt',import.meta.url),root+'src/ui/SapphireTheme.ts');
const home='src/screens/HomeScreen.ts';
edit(home,"import { premiumText, gameTypography } from '../ui/GameTypography';","import { premiumText, gameTypography } from '../ui/GameTypography';\nimport { sapphire, sapphireGradient, homeChapterProgress } from '../ui/SapphireTheme';");
edit(home,'private readonly eventShade=new Graphics();','private readonly chapterPlate=new Graphics();\n    private readonly chapterProgress=new Graphics();\n    private readonly chapterLabel=text("",12);\n    private readonly eventShade=new Graphics();');
edit(home,'this.eventCount,this.chapter,this.settings,this.play','this.eventCount,this.chapter,this.chapterPlate,this.chapterProgress,this.chapterLabel,this.settings,this.play');
edit(home,'this.eventCount,this.chapter])item.visible=home;','this.eventCount,this.chapter,this.chapterPlate,this.chapterProgress,this.chapterLabel])item.visible=home;');
edit(home,'this.eventCount.text=this.eventReady?','this.refreshChapterProgress();\n        this.eventCount.text=this.eventReady?');
edit(home,'    public resize(w:number,h:number)',[
'    private refreshChapterProgress(){',
'        const p=premiumHomeLayout(this.w,this.h,{top:this.top,bottom:this.bottom,left:this.left,right:this.right}),u=p.u;',
'        const progress=homeChapterProgress(completedCount()),bw=220*u,bh=32*u;',
'        const x=this.w/2-bw/2,y=p.eventY+39*u;',
'        this.chapterPlate.clear().roundRect(x,y,bw,bh,11*u).fill({color:sapphire.deep,alpha:.90}).stroke({color:sapphire.edge,width:1.5*u});',
'        this.chapterProgress.clear().roundRect(x+12*u,y+24*u,bw-24*u,4*u,2*u).fill(sapphire.panel);',
'        if(progress.completed>0)this.chapterProgress.roundRect(x+12*u,y+24*u,(bw-24*u)*progress.completed/30,4*u,2*u).fill(sapphire.edge);',
'        this.chapterLabel.text="Глава "+progress.chapter+" · "+progress.completed+"/30 уровней";',
'        this.chapterLabel.position.set(this.w/2,y+13*u);this.chapterLabel.scale.set(u);',
'        this.chapterLabel.scale.set(homeTextScale(u,this.chapterLabel.width,bw-20*u));',
'        for(const item of [this.chapterPlate,this.chapterProgress,this.chapterLabel])item.eventMode="none";',
'    }',
'    public resize(w:number,h:number)'].join('\n'));
edit(home,'this.header.clear().rect(0,0,w,hh).fill({color:0x311052,alpha:.94});','this.header.clear().rect(0,0,w,hh).fill({color:sapphire.deep,alpha:.94});');
edit(home,'for(let i=0;i<16;i++){const t=i/15,r=Math.round(120-65*t),g=Math.round(64-43*t),b=Math.round(190-94*t);this.header.rect(0,y+i*70*u/16,w,70*u/16+.5).fill((r<<16)|(g<<8)|b);}','for(let i=0;i<16;i++)this.header.rect(0,y+i*70*u/16,w,70*u/16+.5).fill(sapphireGradient(i,16));');
edit(home,'this.header.rect(0,hh-3*u,w,3*u).fill(0xe9bf67);','this.header.rect(0,hh-3*u,w,3*u).fill(sapphire.edge);');
const hp=root+home;
let hs=fs.readFileSync(hp,'utf8');
for(const [a,b] of [['0x35135d','sapphire.panel'],['0x4a168c','sapphire.face'],['0x241040','sapphire.deep'],['0x2e1258','sapphire.deep'],['0xe9bf67','sapphire.edge'],['0x7446c4','sapphire.face'],['0x371258','0x102452']]){assert.ok(hs.includes(a),a);hs=hs.replaceAll(a,b);}
fs.writeFileSync(hp,hs);
edit(home,'for(let j=0;j<16;j++){const t=j/15;const r=Math.round(109-61*t),gr=Math.round(56-36*t),b=Math.round(184-89*t);g.rect(0,top+j*this.footerH/16,w,this.footerH/16+.5).fill((r<<16)|(gr<<8)|b);}','for(let j=0;j<16;j++)g.rect(0,top+j*this.footerH/16,w,this.footerH/16+.5).fill(sapphireGradient(j,16));');
edit(home,'this.layoutWallet();this.layoutNav();','this.layoutWallet();this.refreshChapterProgress();this.layoutNav();');
const win='src/ui/MakarWindow.ts';
edit(win,"import { premiumText } from './GameTypography';","import { premiumText } from './GameTypography';\nimport { sapphire } from './SapphireTheme';");
edit(win,'export const windowInk = 0x42234f;','export const windowInk = sapphire.ink;');
edit(win,'color: 0x110a24, alpha: 0.79','color: sapphire.deep, alpha: 0.79');

// Recolor only existing UI skins, not the background, gem, character, board or actual item icons.
// Retain original alpha, dimensions, shape and luminance. No binary upload required.
function crc(data){let c=0xffffffff;for(const byte of data){c^=byte;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
function chunk(type,data){const body=Buffer.concat([Buffer.from(type),data]),len=Buffer.alloc(4),tail=Buffer.alloc(4);len.writeUInt32BE(data.length);tail.writeUInt32BE(crc(body));return Buffer.concat([len,body,tail]);}
function paeth(a,b,c){const p=a+b-c,aa=Math.abs(p-a),bb=Math.abs(p-b),cc=Math.abs(p-c);return aa<=bb&&aa<=cc?a:bb<=cc?b:c;}
function recolor(path,excludeLeft=0,blueGold=false){
 const png=fs.readFileSync(root+path),parts=[];let ihdr;
 for(let i=8;i<png.length;){const n=png.readUInt32BE(i),t=png.toString('ascii',i+4,i+8),d=png.subarray(i+8,i+8+n);if(t==='IHDR')ihdr=d;if(t==='IDAT')parts.push(d);i+=n+12;}
 assert.ok(ihdr);assert.deepEqual([...ihdr.subarray(8,13)],[8,6,0,0,0]);
 const w=ihdr.readUInt32BE(0),h=ihdr.readUInt32BE(4),stride=w*4,raw=inflateSync(Buffer.concat(parts)),pix=Buffer.alloc(h*stride);
 assert.equal(raw.length,h*(stride+1));
 for(let y=0;y<h;y++){const filter=raw[y*(stride+1)];assert.ok(filter<=4);for(let x=0;x<stride;x++){const k=y*stride+x,a=x>=4?pix[k-4]:0,b=y?pix[k-stride]:0,c=y&&x>=4?pix[k-stride-4]:0;pix[k]=(raw[y*(stride+1)+1+x]+[0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][filter])&255;}}
 let changed=0;const alpha=Buffer.from(pix.filter((_,i)=>i%4===3));
 for(let i=0;i<pix.length;i+=4){
   if(!pix[i+3]||((i/4)%w)/w<excludeLeft)continue;
   const r=pix[i]/255,g=pix[i+1]/255,b=pix[i+2]/255,v=Math.max(r,g,b),d=v-Math.min(r,g,b);
   if(d<.07||v===0)continue;
   const hue=(60*(v===r?(g-b)/d:v===g?(b-r)/d+2:(r-g)/d+4)+360)%360,s=d/v;
   const purple=hue>=245&&hue<=322&&s>.20;
   const gold=blueGold&&hue>=19&&hue<=58&&s>.62;
   if(!purple&&!gold)continue;
   const target=purple?210+(hue-245)*.12:210;
   const weight=purple?Math.min(1,(hue-245)/8,(322-hue)/9,(s-.2)/.16):Math.min(1,(s-.62)/.12);
   const c=d,x=c*(1-Math.abs(target/60%2-1)),m=v-c;
   const rgb=[m,x+m,c+m];
   for(let k=0;k<3;k++)pix[i+k]=Math.round(pix[i+k]*(1-weight)+rgb[k]*255*weight);
   changed++;
 }
 assert.ok(alpha.equals(pix.filter((_,i)=>i%4===3)),'alpha preserved');
 const out=Buffer.alloc(h*(stride+1));for(let y=0;y<h;y++)pix.copy(out,y*(stride+1)+1,y*stride,(y+1)*stride);
 fs.writeFileSync(root+path,Buffer.concat([png.subarray(0,8),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(out)),chunk('IEND',Buffer.alloc(0))]));
 console.log('Sapphire menu texture',path,changed,'pixels; original alpha and size preserved');
}
for(const n of ['play_easy','play_medium','play_hard','button_purple','settings','nav_team','notification_badge'])recolor('public/premium-home/'+n+'.png');
for(const n of ['resource_coins','resource_crystals'])recolor('public/premium-home/'+n+'.png',.28);
const common='raw-assets/common{m}/common-atlas{tps}/premium645-';
for(const n of ['dialog_frame','header_leaf','button_purple','slot_purple','pagination_inactive_1','switch_off'])recolor(common+n+'.png',0,n==='dialog_frame'||n==='header_leaf');
for(const n of ['resource_coins','resource_crystals','resource_stars','resource_lives_unlimited'])recolor(common+n+'.png',.28);
for(let i=0;i<frozen.length;i++)assert.equal(sha(frozen[i]),before[i],'approved gameplay changed: '+frozen[i]);
const test=root+'scripts/premium646-regression.cjs';
fs.appendFileSync(test,'\nconst {homeChapterProgress,sapphireGradient,sapphire}=require("../src/ui/SapphireTheme.ts");\nfor(let n=0;n<=3000;n++){const p=homeChapterProgress(n);check(p.chapter===Math.floor(n/30)+1&&p.completed===n%30&&p.total===30,"chapter arithmetic");}\ncheck(homeChapterProgress(-10).completed===0&&homeChapterProgress(NaN).chapter===1,"safe progress");\ncheck(sapphireGradient(0,16)===0x277ac8&&sapphireGradient(15,16)===0x0c2e65,"gradient endpoints");\ncheck(sapphire.ink===0x102452,"approved text ink");\n');
edit('scripts/premium646-regression.cjs',"check(home.eventCount.text==='Недельные задания','no fake rewards');","check(home.eventCount.text==='Недельные задания','no fake rewards');check(home.chapterLabel.text==='Глава 1 · 0/30 уровней','real chapter progress');");
edit('scripts/premium646-regression.cjs',"check(home.banner.visible===(i===2),'banner only home');","check(home.banner.visible===(i===2),'banner only home');check(home.chapterPlate.visible===(i===2),'progress only home');");
console.log('BETA 9.0/9.1 Sapphire design system and home progress installed; original gameplay hashes preserved');
