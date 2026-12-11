// BETA 8.1: visual-only adjustments after Sapphire.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { inflateSync, deflateSync } from 'node:zlib';
const root='puzzling-potions/';
function one(s,a,b){assert.equal(s.split(a).length,2,'BETA 8.1 missing or repeated: '+a);return s.replace(a,b);}
function edit(path,fn){const p=root+path,s=fs.readFileSync(p,'utf8');if(s.includes('BETA81_POLISH'))return;const next=fn(s);assert.notEqual(next,s);fs.writeFileSync(p,next+'\n// BETA81_POLISH\n');}
edit('src/ui/Shelf.ts',s=>{
    s=one(s,'cell.alpha=.23','cell.alpha=.08');
    s=one(s,'for(let r=0;r<rows;r++) for(let c=0;c<columns;c++) if(active(r,c)) {','for(let r=0;r<rows;r++) {\n            for(let c=0;c<columns;c++) {\n                if(active(r,c)) {');
    s=one(s,'cellArt.addChild(cell);\n        }','cellArt.addChild(cell);\n                }\n            }\n        }');
    s=one(s,'0x3973d5:0x427fe1','0x3976cc:0x407dd3');
    const start=s.indexOf('        const layers=['),end=s.indexOf('        this.base.addChild(contour);',start);
    assert.ok(start>=0&&end>start);
    s=s.slice(0,start)+[
        '        type Point={x:number;y:number};',
        '        const edges=runs.map(run=>{',
        "            const a=run.axis==='h'?{x:run.start,y:run.line}:{x:run.line,y:run.start};",
        "            const b=run.axis==='h'?{x:run.end,y:run.line}:{x:run.line,y:run.end};",
        "            return (run.axis==='h'?run.side===-1:run.side===1)?{a,b}:{a:b,b:a};",
        '        });',
        '        const same=(a:Point,b:Point)=>a.x===b.x&&a.y===b.y;',
        '        const direction=(a:Point,b:Point)=>b.x>a.x?0:b.y>a.y?1:b.x<a.x?2:3;',
        '        const remaining=new Set(edges);',
        '        const loops:Point[][]=[];',
        '        while(remaining.size){',
        '            const first=remaining.values().next().value;',
        "            if(!first)throw new Error('Missing board contour edge');",
        '            remaining.delete(first);',
        '            const path=[first.a,first.b];',
        '            while(!same(path[path.length-1],path[0])){',
        '                const last=path[path.length-1],prev=path[path.length-2];',
        '                const dir=direction(prev,last);',
        '                const rank=(edge:typeof first)=>[1,0,3,2].indexOf((direction(edge.a,edge.b)-dir+4)%4);',
        '                const next=[...remaining].filter(edge=>same(edge.a,last)).sort((a,b)=>rank(a)-rank(b))[0];',
        "                if(!next)throw new Error('Open board contour');",
        '                remaining.delete(next);path.push(next.b);',
        '            }',
        '            loops.push(path.slice(0,-1));',
        '        }',
        '        const layers=[',
        '            {color:0x27a6f7,width:.40,offset:0,alpha:.12},',
        '            {color:0x0c275b,width:.32,offset:.025,alpha:1},',
        '            {color:0x0d4dac,width:.28,offset:0,alpha:1},',
        '            {color:0x076add,width:.23,offset:0,alpha:1},',
        '            {color:0x0d3283,width:.17,offset:0,alpha:1},',
        '            {color:0x2187ec,width:.10,offset:-.012,alpha:1},',
        '            {color:0x69d9ff,width:.032,offset:-.021,alpha:.82},',
        '        ];',
        '        for(const layer of layers){',
        '          for(const loop of loops){',
        '            const toward=(a:Point,b:Point)=>{const length=Math.hypot(b.x-a.x,b.y-a.y);',
        '                const r=Math.min(.15,length/2);return {x:a.x+(b.x-a.x)*r/length,y:a.y+(b.y-a.y)*r/length};};',
        '            const point=(p:Point)=>({x:x+p.x*s,y:y+(p.y+layer.offset)*s});',
        '            const first=point(toward(loop[0],loop[loop.length-1]));',
        '            contour.moveTo(first.x,first.y);',
        '            for(let i=0;i<loop.length;i++){',
        '                const p=loop[i],prev=loop[(i+loop.length-1)%loop.length],next=loop[(i+1)%loop.length];',
        '                const a=point(toward(p,prev)),b=point(p),c=point(toward(p,next));',
        '                contour.lineTo(a.x,a.y).quadraticCurveTo(b.x,b.y,c.x,c.y);',
        '            }',
        "            contour.closePath().stroke({color:layer.color,alpha:layer.alpha,width:s*layer.width,cap:'round',join:'round'});",
        '          }',
        '        }',
        ''
    ].join('\n')+s.slice(end);
    // Keep framePadding and all original layout metrics.
    return s;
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
