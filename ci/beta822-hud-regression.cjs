const assert=require('node:assert/strict'),fs=require('node:fs');
const ts=require(process.env.TYPESCRIPT_PATH||'typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {hudComposition:h,goalSlot,hudTitleCenter}=require('../src/ui/PremiumHudComposition.ts');
let checks=0;function check(v,m){assert.ok(v,m);checks++;}
for(let n=1;n<=4;n++){
    const slots=Array.from({length:n},(_,i)=>goalSlot(i,n));
    for(let i=0;i<n;i++){
        const s=slots[i],half=s.size*1.12/2;
        check(s.iconX-half>=h.goals.x-h.goals.width/2+3,'icon within left edge including pulse');
        check(s.iconX+half<=h.goals.x+h.goals.width/2-3,'icon within right edge');
        check(s.iconY-s.size/2>=59,'icon below title at rest');
        check(s.countX<=h.goals.x+h.goals.width/2-5,'counter within right edge');
        check(s.countX-s.countWidth>=h.goals.x-h.goals.width/2+5,'counter within left edge');
        check(s.countY+s.countHeight/2<=100,'counter within white inset');
        check(s.countX>s.iconX&&s.countY>s.iconY,'counter at lower-right');
        if(i>0){check(slots[i-1].countX<s.countX-s.countWidth,'counters do not overlap');check(slots[i-1].iconX+slots[i-1].size/2<=s.iconX-s.size/2,'icons do not overlap');}
    }
}
for (const [kind,w,x] of [['moves',183,102],['goals',411,206]]) {
    const center=hudTitleCenter(kind),p=h[kind];
    check(Math.abs((center.x-p.x)/p.width*w+w/2-x)<1e-8,'title horizontally centered on visible plate');
    check(Math.abs((center.y-p.y)/p.height*176+88-27)<1e-8,'title vertically centered on visible plate');
}
const source=fs.readFileSync('src/screens/GameScreen.ts','utf8');
check(source.includes('hudTitleCenter("moves")')||source.includes("hudTitleCenter('moves')"),'moves title wired to visual center');
check(source.includes('hudTitleCenter("goals")')||source.includes("hudTitleCenter('goals')"),'goals title wired to visual center');
check(/label\.anchor\.set\(1,\s*0\.5\)/.test(source),'right anchored number');
check(source.includes('slot.countWidth')&&source.includes('slot.countHeight'),'numbers fit dynamically');
check(source.includes('goalSlot(index, this.level.spec.goals.length)'),'render wired to slots');
for(const [name,w,h] of [['beta7-moves',183,176],['beta7-goals',411,176]]){
    const png=fs.readFileSync('raw-assets/game{m}/game-atlas{tps}/'+name+'.png');check(png.readUInt32BE(16)===w&&png.readUInt32BE(20)===h,'panel geometry preserved');check(png[25]===6,'RGBA alpha channel');
}
console.log(checks+' Sapphire HUD slot and panel checks passed (model and PNG headers, not device rendering).');
