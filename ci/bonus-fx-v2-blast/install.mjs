import fs from 'node:fs';
const root='ci/bonus-fx-v2-blast', base='puzzling-potions/src',marker='// MAKAR_BONUS_FX_V2_BLAST';
fs.copyFileSync(root+'/BlastFxV2.ts',base+'/match3/BlastFxV2.ts');
function edit(file,changes){
    const p=base+'/'+file;let s=fs.readFileSync(p,'utf8');
    if(s.includes(marker))return;
    for(const [from,to,count=1] of changes){
        const re=new RegExp(from.source,'g'),hits=[...s.matchAll(re)];
        if(hits.length!==count)throw Error('Blast FX V2 patch mismatch '+file+' '+from+' ('+hits.length+')');
        s=s.replace(re,to);
    }
    fs.writeFileSync(p,marker+'\n'+s);
}
edit('match3/MatteBombVfx.ts',[
    [/import \{ blastFlameLobePose, blastHeatAlpha, standaloneBlastPlan, standaloneBlastPose \} from ['"]\.\/BombWaveMotion['"];/,
        "import { blastFlameLobePose, blastHeatAlpha, standaloneBlastPlan, type StandaloneBlast } from './BombWaveMotion';\nimport { focusedBlastPlan, focusedBlastPose, focusedLobePose, focusedEmberPose } from './BlastFxV2';"],
    [/let activeBlastLayers = 0;/,`$&
/** The clipped visual uses the exact cells this real effect was given.
 * Empty playable cells may refill; permanent gaps and out of bounds never
 * receive opaque fire. No gameplay state, RNG or movement promises are used. */
function playFocusedBlast(board: Match3Board, origin: Match3Position, targets: Match3Position[], kind: StandaloneBlast) {
    const epoch = board.getAnimationEpoch(), center = point(board, origin), tile = unit(board, origin);
    const unique = new Map<string, {x:number; y:number}>();
    for (const p of [origin,...targets]) {
        if (p.row<0 || p.column<0 || p.row>=board.rows || p.column>=board.columns || board.grid?.[p.row]?.[p.column]===-1) continue;
        const q=point(board,p);
        unique.set(p.row+':'+p.column,{x:q.x-center.x,y:q.y-center.y});
    }
    if (!unique.size) return;
    const reach=Math.max(0,...[...unique.values()].map(q=>Math.hypot(q.x,q.y)/tile));
    const plan=focusedBlastPlan(kind,reach,activeBlastLayers,reducedEffects());
    const layer=new Container();
    layer.eventMode='none';layer.zIndex=9999;layer.position.set(center.x,center.y);
    try {
        const content=new Container(),mask=new Graphics(),front=new Container();
        content.eventMode=front.eventMode=mask.eventMode='none';
        for (const q of unique.values()) mask.rect(q.x-tile*.5,q.y-tile*.5,tile,tile);
        mask.fill(0xffffff);
        layer.addChild(content,mask);content.mask=mask;
        const halo=energySprite('glow',0xffa742),ring=energySprite('ring',0xffd395),
            fire=energySprite('fire'),flash=energySprite('glow',0xfff4d5),
            pressure=new Graphics();
        const smoke=plan.smoke?energySprite('smoke',atmosphereTints.bomb):undefined;
        const embers=plan.sparks?new Graphics():undefined;
        if(smoke)content.addChild(smoke);
        for(let i=0;i<plan.lobes;i++)front.addChild(energySprite(i%3===0?'flame':'fire',i%3===0?0xffcf78:0xffa458));
        content.addChild(halo,ring,front,fire,flash,pressure);
        if(embers)content.addChild(embers);
        app.stage.addChild(layer);activeBlastLayers++;
        const draw=(ms:number)=>{
            const p=focusedBlastPose(ms,tile,plan);
            const frame=plan.reduced?undefined:energyFrame?.('fire',Math.min(1,ms/plan.heat));
            if(frame)fire.texture=frame;
            fire.width=fire.height=p.coreSize;fire.alpha=p.coreAlpha;fire.rotation=.12+.23*ms/plan.duration;
            flash.width=flash.height=p.flashSize;flash.alpha=p.flashAlpha;
            halo.width=halo.height=p.haloSize;halo.alpha=p.haloAlpha;
            ring.width=ring.height=2.18*p.shockRadius;ring.alpha=p.shockAlpha*(plan.rank>=3?.24:.36);
            pressure.clear();
            if(p.shockAlpha>0)pressure.circle(0,0,p.shockRadius).stroke({color:0xffefc8,width:p.shockWidth,alpha:p.shockAlpha*.83});
            if(p.secondAlpha>0)pressure.circle(0,0,p.secondRadius).stroke({color:0xffad4b,width:tile*.024,alpha:p.secondAlpha});
            if(smoke){smoke.width=smoke.height=p.smokeSize;smoke.alpha=p.smokeAlpha;smoke.rotation=ms/plan.duration*.24;}
            for(const [i,lobe] of front.children.entries()){
                const q=focusedLobePose(ms,tile,plan,i);
                lobe.position.set(q.x,q.y);lobe.width=q.width;lobe.height=q.height;lobe.rotation=q.rotation;lobe.alpha=q.alpha;
            }
            if(embers){
                embers.clear();
                for(let i=0;i<plan.sparks;i++){
                    const q=focusedEmberPose(ms,tile,plan,i);
                    if(q.alpha<=0)continue;
                    embers.moveTo(q.tailX,q.tailY).lineTo(q.x,q.y).stroke({color:0xffa442,width:q.radius*1.8,alpha:q.alpha*.74,cap:'round'});
                    embers.circle(q.x,q.y,q.radius).fill({color:0xfff0be,alpha:q.alpha});
                }
            }
        };
        const play=async()=>{
            let elapsed=0;
            while(elapsed<plan.duration && board.getAnimationEpoch()===epoch && !board.match3.destroyed){
                draw(elapsed);
                const before=performance.now();
                if(!(await board.waitForSpecial(1,epoch)))return;
                elapsed+=Math.min(32,board.getSpecialFrameDelta?.()??Math.max(1,performance.now()-before));
            }
        };
        void play().catch(error=>console.warn('Blast FX 2.0 presentation',error)).finally(()=>{
            activeBlastLayers--;dispose(layer);
        });
    } catch(error) {
        dispose(layer);
        console.warn('Blast FX 2.0 setup',error);
    }
}`],
    [/\): void \{\s*const epoch = board\.getAnimationEpoch\(\);\s*const center = point\(board, origin\),/,
        `): void {
    if(profile !== 'single' && profile !== 'double') {
        playFocusedBlast(board,origin,targets,profile);
        return;
    }
    const epoch = board.getAnimationEpoch();
    const center = point(board, origin),`],
    [/const standalone = profile !== 'single' && profile !== 'double',\s*tnt = standalone && profile !== 'bomb';\s*/,
        ''],
    [/shock = energySprite\('ring', tnt \? 0xffc26a : 0xffd17a\)/,"shock = energySprite('ring', 0xffd17a)"],
    [/const heavy = tnt \|\| double \|\| profile === 'single';/,'const heavy = true;'],
    [/length: double \|\| tnt \? 32 : 20/,'length: double ? 32 : 20'],
    [/standalone \? duration : 0/,'0'],
    [/if \(standalone\) \{\s*\/\/ Compact white-gold ignition[\s\S]*?\n        \}\s*const expansion =/,'const expansion ='],
]);
edit('ui/GameEffects.ts',[
    [/import \{ BOMB_WAVE_CELL_MS \} from ['"]\.\.\/match3\/BombWaveMotion['"];/,
        "import { blastNeighbourResponse } from '../match3/BlastFxV2';"],
    [/const doubleBomb = name !== 'special-blast';[\s\S]*?if \(!reduced\) \{\s*this\.shakePower = Math\.max\(this\.shakePower, doubleBomb \? 5\.0 : 3\.4\);\s*this\.shakeAge = doubleBomb \? 290 : 240;\s*\}/,
        `const reduced = reducedEffects();
            const kind = name === 'special-blast' ? 'bomb' : name === 'special-tnt' ? 'tnt' :
                name === 'special-combo-tnt-bomb' ? 'bomb-tnt' : name === 'special-combo-tnt-tnt' ? 'tnt-tnt' : 'bomb-bomb';
            const board = this.game.match3.board;
            const footprint=[origin,...targets.filter(p=>p.row>=0&&p.column>=0&&p.row<(board.rows??Infinity)&&p.column<(board.columns??Infinity)&&board.grid?.[p.row]?.[p.column]!==-1)];
            const hit=new Set(footprint.map(p=>p.row+':'+p.column));
            // Adjacent survivors only, and no impulse on a chip already
            // moving under the player's gesture. Damage paths stay unchanged.
            if(!reduced)for(const piece of board.pieces){
                const p=piece.getGridPosition();
                if(hit.has(p.row+':'+p.column)||!board.getTypeByPosition(p)||piece.isLocked?.())continue;
                const near=Math.min(...footprint.map(q=>Math.hypot(p.row-q.row,p.column-q.column)));
                const dist=Math.hypot(p.row-origin.row,p.column-origin.column);
                const response=blastNeighbourResponse(kind,near,dist,reduced);
                if(response.amplitude>0)piece.receiveBlastWave(response.delay,board.tileSize*response.amplitude,p.column-origin.column,p.row-origin.row);
            }
            playBombBurst(board,origin,targets,kind);
            const response=blastNeighbourResponse(kind,0,0,reduced);
            if(response.shake>0){
                this.shakePower=Math.max(this.shakePower,response.shake);
                this.shakeAge=Math.max(this.shakeAge||0,response.shakeLife);
            }`],
]);
// Historical fixtures now bind the new pure presentation and assert its
// intentionally changed compact rendering. The original damage-clock checks remain.
const path='puzzling-potions/scripts/ac2105-bomb-wave-regression.cjs';let s=fs.readFileSync(path,'utf8');
if(!s.includes("const focused=require('../src/match3/BlastFxV2.ts')")){
    s=s.replace("const motion=require('../src/match3/BombWaveMotion.ts'),bonus=require('../src/ui/BonusMotion.ts');","$&\nconst focused=require('../src/match3/BlastFxV2.ts');");
    s=s.replace("if(k==='./BombWaveMotion')return motion;","$&\n if(k==='./BlastFxV2')return focused;");
    s=s.replace("for(const x of this.children.slice())x.destroy();","for(const x of this.children.slice())x.destroy(opts);");
    s=s.replace("layer.children.filter(x=>x.texture==='fire')","layer.children[0].children.filter(x=>x.texture==='fire')");
    s=s.replace("layer.children.filter(x=>x.texture==='fire'),ring=layer.children.find(x=>x.texture==='ring')","layer.children[0].children.filter(x=>x.texture==='fire'),ring=layer.children[0].children.find(x=>x.texture==='ring')");
    s=s.replace("ring.alpha<=(rm?.18:.73)","ring.alpha<=(rm?.25:.76)");
    s=s.replace("stage.children.map(layer=>layer.children.find(node=>node.children.length))","stage.children.map(layer=>layer.children[0].children.find(node=>node.children.length||(!node.texture&&!(node instanceof Graphics))))");
    s=s.replace("fronts.slice(0,6).every((front,i)=>front.children.length===(i%2?9:7))&&fronts.slice(6).every(front=>front.children.length===3)","fronts.slice(0,4).every((front,i)=>front.children.length===(i%2?6:4))&&fronts.slice(4,8).every(front=>front.children.length===3)&&fronts.slice(8).every(front=>front.children.length===0)");
    s=s.replace("front.children.every(lobe=>lobe.alpha>.25&&lobe.width>0)","front.children.every(lobe=>lobe.alpha>0&&lobe.width>0)");
    s=s.replace("getGridPosition:()=>at(4,7)","getGridPosition:()=>at(4,6)");
    s=s.replace("{...motion,playBombBurst:(...a)=>calls.push(a)","{...motion,...focused,playBombBurst:(...a)=>calls.push(a)");
    s=s.replace("ctx.shakePower===5","ctx.shakePower===1.70").replace("w[0]===3*motion.BOMB_WAVE_CELL_MS","w[0]===2*motion.BOMB_WAVE_CELL_MS");
    fs.writeFileSync(path,s);
}
const p194='puzzling-potions/scripts/adventure-crafted-194-regression.cjs';let t=fs.readFileSync(p194,'utf8');
if(!t.includes("const focused={}")){
    t=t.replace("const harmony={};","const focused={};new Function('exports','require',compile(fs.readFileSync('src/match3/BlastFxV2.ts','utf8')))(focused,k=>{if(k==='./BombWaveMotion')return bombMotion;throw Error(k)});\nconst harmony={};");
    t=t.replace("if(k==='./BombWaveMotion')return bombMotion;","if(k==='./BombWaveMotion')return bombMotion;"); // preserve existing clock resolver
    // Scope replacement to the actual MatteBombVfx module resolver.
    const start=t.indexOf("new Function('require','exports',compile(fs.readFileSync('src/match3/MatteBombVfx.ts'");
    if(start<0)throw Error('Legacy blast fixture anchor absent');
    t=t.slice(0,start)+t.slice(start).replace("if(k==='./BombWaveMotion')return bombMotion;","if(k==='./BombWaveMotion')return bombMotion;\n if(k==='./BlastFxV2')return focused;");
    t=t.replace("'BOMB_WAVE_CELL_MS',compile('function actual(","'BOMB_WAVE_CELL_MS','blastNeighbourResponse',compile('function actual(");
    t=t.replace("bombMotion.BOMB_WAVE_CELL_MS);","bombMotion.BOMB_WAVE_CELL_MS,focused.blastNeighbourResponse);");
    t=t.replace('["clear","moveTo","lineTo","stroke","circle","fill"]','["clear","moveTo","lineTo","stroke","circle","fill","rect"]');
    t=t.replace("const flames=layer.children.filter(x=>x.texture==='ac-vfx:fire'&&x.alpha>0);","const modern=mode!=='single'&&mode!=='double', content=modern?layer.children[0]:layer;\n  const flames=content.children.filter(x=>x.texture==='ac-vfx:fire'&&x.alpha>0);");
    t=t.replace("assert.equal(layer.children.length,mode==='double'?8:7);","if(modern)assert.ok(content.mask===layer.children[1]);else assert.equal(layer.children.length,mode==='double'?8:7);");
    t=t.replace("const front=layer.children.find(x=>x.children.length>0);","const front=content.children.find(x=>x.children.length>0);");
    t=t.replace('ctx.shakePower,3.4','ctx.shakePower,.85').replace('ctx.shakePower,5','ctx.shakePower,1.70');
    fs.writeFileSync(p194,t);
}
fs.copyFileSync(root+'/regression.cjs','puzzling-potions/scripts/bonus-fx-v2-blast-regression.cjs');
const packagePath='puzzling-potions/package.json',pkg=JSON.parse(fs.readFileSync(packagePath,'utf8'));
const regression='node scripts/bonus-fx-v2-blast-regression.cjs';
if(!pkg.scripts.prebuild.includes(regression)){pkg.scripts.prebuild=regression+' && '+pkg.scripts.prebuild;pkg.scripts['test:bonus-fx-v2-blast']=regression;fs.writeFileSync(packagePath,JSON.stringify(pkg,null,2)+'\n');}
console.log('Bonus FX 2.0 / blast: five original profiles, compact fire core, exact masked pressure front, bounded particles and local rebound.');
