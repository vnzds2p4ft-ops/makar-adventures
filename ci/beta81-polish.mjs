// BETA 8.1: visual-only adjustments after Sapphire.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { inflateSync, deflateSync } from 'node:zlib';
const root='puzzling-potions/';
function one(s,a,b){assert.equal(s.split(a).length,2,'BETA 8.1 missing or repeated: '+a);return s.replace(a,b);}
function edit(path,fn){const p=root+path,s=fs.readFileSync(p,'utf8');if(s.includes('BETA81_POLISH'))return;const next=fn(s);assert.notEqual(next,s);fs.writeFileSync(p,next.includes('BETA81_POLISH')?next:next+'\n// BETA81_POLISH\n');}
fs.copyFileSync(new URL('./beta824-reference-frame.ts.txt',import.meta.url),root+'src/ui/SapphireReferenceFrame.ts');
edit('src/ui/Shelf.ts',s=>{
    assert.ok(s.includes('BETA8_SAPPHIRE'));
    return fs.readFileSync(new URL('./beta81-shelf.ts.txt',import.meta.url),'utf8');
});
edit('src/screens/GameScreen.ts',s=>{
    const style=(size,outline)=>'{ ...gameTypography('+size+',0xffffff,'+outline+'), fontFamily: "Arial Rounded MT Bold, Arial Black, system-ui, sans-serif", fontWeight: "900", stroke: { color: '+outline+', width: '+(size>=30?2.8:2.2)+', join: "round" }, dropShadow: {color: 0x102b61, alpha: .72, angle: Math.PI / 2, distance: '+(size>=30?1.6:1.1)+', blur: 0} }';
    const replaceLabel=(name,expr)=>{const re=new RegExp("(^[ \\t]*private readonly "+name+" = new Label\\([^,]+, ).*?(\\);)$","m");assert.ok(re.test(s),name);s=s.replace(re,(_,a,b)=>a+expr+b);};
    replaceLabel('movesLabel',style(32,'0x102452'));
    replaceLabel('movesTitle',style(14,'0x092d64'));
    replaceLabel('goalsTitle',style(14,'0x092d64'));
    const re=/const label = new Label\(goal\.count, .*?\);/;
    assert.ok(re.test(s));s=s.replace(re,"const label = new Label(goal.count, "+style(17,'0x102452')+");");
    s=one(s,'this.movesLabel.position.set(hc.moves.x, 79);','this.movesLabel.position.set(hc.moves.x + 4, 78);');
    return s;
});
edit('src/ui/PremiumHud.ts',s=>one(s,'Math.min(47/art.width,47/art.height)','Math.min(53/art.width,53/art.height)'));
// Selective recoloring of existing RGBA portrait, without changing character or alpha.
const portrait=root+'raw-assets/game{m}/game-atlas{tps}/beta7-portrait.png';
const png=fs.readFileSync(portrait), parts=[];
const signature=png.subarray(0,8);assert.equal(signature.toString('hex'),'89504e470d0a1a0a');
let ihdr;for(let i=8;i<png.length;){const n=png.readUInt32BE(i),type=png.toString('ascii',i+4,i+8),data=png.subarray(i+8,i+8+n);if(type==='IHDR')ihdr=data;if(type==='IDAT')parts.push(data);i+=12+n;}
assert.ok(ihdr);assert.equal(ihdr[8],8);assert.equal(ihdr[9],6);assert.equal(ihdr[12],0);
const w=ihdr.readUInt32BE(0),h=ihdr.readUInt32BE(4),stride=w*4,raw=inflateSync(Buffer.concat(parts)),pixels=Buffer.alloc(h*stride);
assert.equal(raw.length,h*(stride+1));
function paeth(a,b,c){const p=a+b-c,aa=Math.abs(p-a),bb=Math.abs(p-b),cc=Math.abs(p-c);return aa<=bb&&aa<=cc?a:bb<=cc?b:c;}
for(let y=0;y<h;y++){const filter=raw[y*(stride+1)];assert.ok(filter<=4);for(let x=0;x<stride;x++){const i=y*stride+x,a=x>=4?pixels[i-4]:0,b=y?pixels[i-stride]:0,c=y&&x>=4?pixels[i-stride-4]:0;const pred=[0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][filter];pixels[i]=(raw[y*(stride+1)+1+x]+pred)&255;}}
let changed=0;
for(let i=0;i<pixels.length;i+=4){
    const r=pixels[i]/255,g=pixels[i+1]/255,b=pixels[i+2]/255,max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
    if(!pixels[i+3]||d<.08||max!==b||max===0)continue;
    const hue=60*((r-g)/d+4),sat=d/max;
    if(hue<242||hue>295||sat<.28)continue;
    const weight=Math.min(1,(hue-242)/8,(295-hue)/8,(sat-.28)/.12);
    const target=hue+(218-hue)*weight,c=max*sat,xx=c*(1-Math.abs((target/60)%2-1)),m=max-c;
    const rgb=target<240?[0,xx,c]:[xx,0,c];
    pixels[i]=Math.round((rgb[0]+m)*255);pixels[i+1]=Math.round((rgb[1]+m)*255);pixels[i+2]=Math.round((rgb[2]+m)*255);changed++;
}
function crc(data){let c=0xffffffff;for(const byte of data){c^=byte;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
function chunk(type,data){const body=Buffer.concat([Buffer.from(type),data]),len=Buffer.alloc(4),tail=Buffer.alloc(4);len.writeUInt32BE(data.length);tail.writeUInt32BE(crc(body));return Buffer.concat([len,body,tail]);}
const out=Buffer.alloc(h*(stride+1));for(let y=0;y<h;y++)pixels.copy(out,y*(stride+1)+1,y*stride,(y+1)*stride);
fs.writeFileSync(portrait,Buffer.concat([signature,chunk('IHDR',ihdr),chunk('IDAT',deflateSync(out)),chunk('IEND',Buffer.alloc(0))]));
console.log('BETA 8.1 visual polish applied; shield pixels recolored:',changed);


// Preserve source-integration checks with the new explicit mask guard and whitespace-independent syntax.
for(const [name,old,next] of [
    ['premium673-regression.cjs',"shelf.includes('if(active(r,c))')&&shelf.includes('frameLayout(rows,columns,mask)')", "shelf.replace(/\\s/g,'').includes(\"if(mask?.[r]?.[c]==='0')continue;\")&&shelf.replace(/\\s/g,'').includes('frameLayout(rows,columns,mask)')"],
    ['premium676-regression.cjs',"shelf.includes('frameLayout(rows,columns,mask)')","shelf.replace(/\\s/g,'').includes('frameLayout(rows,columns,mask)')"],
]){
    const file=root+'scripts/'+name;
    const text=fs.readFileSync(file,'utf8');
    if(!text.includes(next))fs.writeFileSync(file,one(text,old,next));
}
fs.copyFileSync(new URL('./beta81-contour-regression.cjs',import.meta.url),root+'scripts/sapphire81-contour-regression.cjs');
console.log('BETA 8.1.3 source checks and behavioral contour tests installed');
