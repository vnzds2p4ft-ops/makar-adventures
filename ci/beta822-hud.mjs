// BETA 8.2.2, stage 1: refined Sapphire HUD. No board, character or gameplay changes.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { inflateSync, deflateSync } from 'node:zlib';
const root='puzzling-potions/';
function one(s,a,b){assert.equal(s.split(a).length,2,'HUD patch: '+a);return s.replace(a,b);}
function edit(rel,fn){const p=root+rel,s=fs.readFileSync(p,'utf8');const n=fn(s);assert.notEqual(n,s);fs.writeFileSync(p,n);}
edit('src/ui/PremiumHudComposition.ts',s=>{
    s=one(s,'goalIconY: 69','goalIconY: 77');
    s=one(s,'goalCountY: 92','goalCountY: 89');
    s=one(s,'goalIconSize: 31','goalIconSize: 34');
    return s+[
        '',
        '/** Centers of the visible blue title plates, measured in original PNG pixels. */',
        'export function hudTitleCenter(kind: "moves" | "goals") {',
        '    const panel = hudComposition[kind];',
        '    const textureWidth = kind === "moves" ? 183 : 411;',
        '    const plateX = kind === "moves" ? 102 : 206;',
        '    const plateY = 27;',
        '    return { x: panel.x + (plateX / textureWidth - 0.5) * panel.width, y: panel.y + (plateY / 176 - 0.5) * panel.height };',
        '}',
        '',
        '/** A shared slot for 1–4 goals, including a right-aligned counter. */',
        'export function goalSlot(index: number, count: number) {',
        '    const n = Math.max(1, Math.min(4, count));',
        '    const center = goalX(index, n);',
        '    const size = Math.min(hudComposition.goalIconSize, 150 / n - 5);',
        '    return { iconX: center - 4, iconY: hudComposition.goalIconY, size, countX: center + 17, countY: hudComposition.goalCountY, countWidth: 29, countHeight: 22 };',
        '}',
        ''
    ].join('\n');
});
edit('src/screens/GameScreen.ts',s=>{
    s=one(s,'import { hudComposition as hc, goalX }','import { hudComposition as hc, goalSlot, hudTitleCenter }');
    // Keep the exact approved typeface; lighten the heavy strokes and give moves a soft shadow.
    const font='fontFamily: "M PLUS Rounded 1c, Arial Rounded MT Bold, Arial Black, system-ui, sans-serif"';
    function style(size,outline,width,distance,blur){
        return '{ ...gameTypography('+size+',0xffffff,'+outline+'), '+font+', fontWeight: "900", stroke: { color: '+outline+', width: '+width+', join: "round" }, dropShadow: { color: 0x102b61, alpha: .72, angle: Math.PI / 2, distance: '+distance+', blur: '+blur+' } }';
    }
    function labelLine(name,styleText){
        const re=new RegExp("(^[ \\t]*private readonly "+name+" = new Label\\([^,]+, ).*?(\\);)$","m");
        assert.ok(re.test(s),name);s=s.replace(re,(_,a,b)=>a+styleText+b);
    }
    labelLine('movesLabel',style(32,'0x102452',2.3,1.8,.5));
    labelLine('movesTitle',style(14,'0x092d64',1.9,1.1,.3));
    labelLine('goalsTitle',style(14,'0x092d64',1.9,1.1,.3));
    s=one(s,'this.movesTitle.position.set(hc.moves.x, 48);','const movesPlate = hudTitleCenter("moves");\n        this.movesTitle.position.set(movesPlate.x, movesPlate.y);');
    s=one(s,'this.goalsTitle.position.set(hc.goalsTitle.x, hc.goalsTitle.y);','const goalsPlate = hudTitleCenter("goals");\n        this.goalsTitle.position.set(goalsPlate.x, goalsPlate.y);');
    const re=/const label = new Label\(goal\.count, .*?\);/;
    assert.ok(re.test(s),'goal label');
    s=s.replace(re,"const label = new Label(goal.count, "+style(20,'0x102452',2.2,1.1,.25)+");\n            label.anchor.set(1, 0.5);");
    s=one(s,'icon.width = icon.height = hc.goalIconSize;','icon.width = icon.height = goalSlot(i, spec.goals.length).size;');
    s=one(s,'icon.width=icon.height=hc.goalIconSize*(1+.12*pulse);','icon.width = icon.height = goalSlot(i, this.level.spec.goals.length).size * (1 + .12 * pulse);');
    s=one(s,"label.text = index >= this.level.remaining.length ? '' : this.level.remaining[index] === 0 ? '✓' : this.level.remaining[index];","label.text = index >= this.level.remaining.length ? '' : this.level.remaining[index] === 0 ? '✓' : this.level.remaining[index];\n            const slot = goalSlot(index, this.level.spec.goals.length);\n            label.scale.set(1);\n            label.scale.set(Math.min(1, slot.countWidth / Math.max(1, label.width), slot.countHeight / Math.max(1, label.height)));");
    s=one(s,'this.goalIcons.forEach((icon, index) => icon.position.set(goalX(index, this.level.spec.goals.length), hc.goalIconY));','this.goalIcons.forEach((icon, index) => { const slot = goalSlot(index, this.level.spec.goals.length); icon.position.set(slot.iconX, slot.iconY); });');
    s=one(s,'this.goalMarks.forEach((mark,index)=>mark.position.set(goalX(index, this.level.spec.goals.length),hc.goalIconY));','this.goalMarks.forEach((mark, index) => { const slot = goalSlot(index, this.level.spec.goals.length); mark.position.set(slot.iconX, slot.iconY); });');
    s=one(s,'this.goalLabels.forEach((label, index) => label.position.set(goalX(index, this.level.spec.goals.length), hc.goalCountY));','this.goalLabels.forEach((label, index) => { const slot = goalSlot(index, this.level.spec.goals.length); label.position.set(slot.countX, slot.countY); });');
    return s;
});
// Preserve approved artwork silhouettes and exact alpha. Refine only colors of the existing HUD PNGs.
function paeth(a,b,c){const p=a+b-c,aa=Math.abs(p-a),bb=Math.abs(p-b),cc=Math.abs(p-c);return aa<=bb&&aa<=cc?a:bb<=cc?b:c;}
function crc(data){let c=0xffffffff;for(const b of data){c^=b;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
function chunk(type,data){const body=Buffer.concat([Buffer.from(type),data]),n=Buffer.alloc(4),tail=Buffer.alloc(4);n.writeUInt32BE(data.length);tail.writeUInt32BE(crc(body));return Buffer.concat([n,body,tail]);}
function polishPanel(name){
    const file=root+'raw-assets/game{m}/game-atlas{tps}/'+name+'.png',png=fs.readFileSync(file),signature=png.subarray(0,8),parts=[];
    assert.equal(signature.toString('hex'),'89504e470d0a1a0a');
    let ihdr;for(let i=8;i<png.length;){const n=png.readUInt32BE(i),type=png.toString('ascii',i+4,i+8),data=png.subarray(i+8,i+8+n);if(type==='IHDR')ihdr=data;if(type==='IDAT')parts.push(data);i+=n+12;}
    assert.ok(ihdr);assert.equal(ihdr[8],8);assert.equal(ihdr[9],6);assert.equal(ihdr[12],0);
    const w=ihdr.readUInt32BE(0),h=ihdr.readUInt32BE(4),stride=w*4,raw=inflateSync(Buffer.concat(parts)),pixels=Buffer.alloc(h*stride);
    assert.equal(raw.length,h*(stride+1));
    for(let y=0;y<h;y++){const filter=raw[y*(stride+1)];assert.ok(filter<=4);for(let x=0;x<stride;x++){const i=y*stride+x,a=x>=4?pixels[i-4]:0,b=y?pixels[i-stride]:0,c=y&&x>=4?pixels[i-stride-4]:0;pixels[i]=(raw[y*(stride+1)+1+x]+[0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][filter])&255;}}
    const clamp=v=>Math.max(0,Math.min(1,v));
    let changed=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=y*stride+x*4;if(!pixels[i+3])continue;
        const r=pixels[i],g=pixels[i+1],b=pixels[i+2],v=y/h;
        // Gentle light from above on the off-white insets, with a cool lower edge.
        const inset=clamp((r-175)/45)*clamp((g-190)/35)*clamp((b-210)/35)*clamp((v-.24)/.08)*clamp((.86-v)/.08);
        // Reduce the harshest cyan glints while retaining dark sapphire contours.
        const glint=clamp((g-145)/80)*clamp((b-r-28)/80)*clamp((b-180)/60)*(1-inset);
        const gradient=clamp((v-.3)/.48),light=[250-45*gradient,252-25*gradient,255-3*gradient];
        const softened=[r*.97+8,g*.88+9,b*.98];
        const rgb=[r,g,b];
        for(let c=0;c<3;c++)pixels[i+c]=Math.round(Math.max(0,Math.min(255,rgb[c]+(light[c]-rgb[c])*inset*.40+(softened[c]-rgb[c])*glint*.55)));
        if(pixels[i]!==r||pixels[i+1]!==g||pixels[i+2]!==b)changed++;
    }
    assert.ok(changed>0,name+' no pixels refined');
    const out=Buffer.alloc(h*(stride+1));for(let y=0;y<h;y++)pixels.copy(out,y*(stride+1)+1,y*stride,(y+1)*stride);
    fs.writeFileSync(file,Buffer.concat([signature,chunk('IHDR',ihdr),chunk('IDAT',deflateSync(out)),chunk('IEND',Buffer.alloc(0))]));
    console.log(name, w+'x'+h, changed+' colors refined');
}
polishPanel('beta7-moves');polishPanel('beta7-goals');
fs.copyFileSync(new URL('./beta822-hud-regression.cjs',import.meta.url),root+'scripts/sapphire822-hud-regression.cjs');
console.log('BETA 8.2.2 stage 1 HUD refinements installed');
