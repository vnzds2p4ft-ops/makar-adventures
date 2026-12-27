import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=process.env.RUINS_2D_ROOT||path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_RUINS_2D_V1',pending=new Map();
const flex=s=>new RegExp(s.trim().split(/\s+/).map(x=>x.replace(/[.*+?^$${}()|[\]\\]/g,'\\$&')).join('\\s*'),'g');
function one(s,a,b,label){const re=typeof a==='string'?flex(a):new RegExp(a.source,a.flags.includes('g')?a.flags:a.flags+'g');assert.equal([...s.matchAll(re)].length,1,label||String(a));return s.replace(re,b);}
function edit(file,fn){const target=path.join(root,file),s=fs.readFileSync(target,'utf8');if(!s.includes(marker))pending.set(target,marker+'\n'+fn(s));}
edit('src/ui/ObstaclePreviewArt2509.ts',s=>{
 s="import {loadRuinObstacleArt,ruinObstacleTexture,ruinTreasuryTexture,ruinKeyTexture} from './RuinObstacleArt';\n"+s;
 s=one(s,'return Promise.all([loading, loading2515, ...extra, loadDeviceObstacleArt()]).then(() => undefined);','return Promise.all([loading, loading2515, ...extra, loadDeviceObstacleArt(),loadRuinObstacleArt()]).then(() => undefined);');
 s=one(s,'return Promise.all([loading, loading2516]).then(() => undefined);','return Promise.all([loading, loading2516,loadRuinObstacleArt()]).then(() => undefined);');
 s=one(s,'const device = deviceObstacleTexture(kind, stage);','const ruin=ruinObstacleTexture(kind,stage);if(ruin)return ruin;const device=deviceObstacleTexture(kind,stage);');
 s=one(s,"return textures.get('treasury-' + mask);","return ruinTreasuryTexture(mask)??textures.get('treasury-' + mask);");
 s=one(s,"return textures.get('treasuryKey-' + index);","return ruinKeyTexture()??textures.get('treasuryKey-' + index);");
 s=one(s,"if (kind === 'fruitVine' || kind === 'sarcophagus' || kind === 'iceGuardian')","if(kind==='fruitVine')return v2Texture(kind,0)??Texture.EMPTY; if (kind === 'sarcophagus' || kind === 'iceGuardian')");
 return s;
});
edit('src/ui/RewardObstacleFx.ts',s=>{
 s=one(s,'size: number; wave: boolean };','size:number;wave:boolean;color?:number};');
 s=one(s,'public wave(from: Point, radius: number) {','public wave(from:Point,radius:number,color=0x83fff1){');
 s=one(s,'size: radius, wave: true });','size:radius,wave:true,color});');
 s=one(s,'color: p.wave ? 0x83fff1 : 0xffc163','color:p.wave?(p.color??0x83fff1):0xffc163');
 return s;
});
edit('src/ui/ObstaclePreviewLayer2509.ts',s=>{
 s="import {ruinVineFront,ruinKeyFront,ruinTreasuryTexture} from './RuinObstacleArt';\nimport {treasuryKeyPose,treasuryLockOffset,TREASURY_KEY_SPACING_MS} from './TreasuryKeyMotion';\n"+s;
 s=one(s,'type Mark = {',`type TreasuryFlight={art:Sprite;mark:Mark;cell:FieldCell;mask:number;delay:number;elapsed:number;arrived:boolean;from:{x:number;y:number};to:{x:number;y:number};base:number;}; type Mark = {`);
 s=one(s,'private readonly relics: RelicFlight[] = [];','private readonly relics: RelicFlight[] = []; private treasuryFlights:TreasuryFlight[]=[]; public fruitVineGoalTarget?:()=>{x:number;y:number}|undefined;');
 s=one(s,'private clearArt() {','private clearArt() {for(const flight of this.treasuryFlights)if(!flight.arrived)flight.art.destroy();this.treasuryFlights=[];');
 s=one(s,'if (o.treasuryId && register) {',"let treasuryOwnerMark:Graphics|undefined; if (o.treasuryId && register) {");
 s=one(s,'art.addChild(link);','art.addChild(link); treasuryOwnerMark=link;');
 s=one(s,"(o.kind === 'glowingMushrooms' ? deviceMushroomFront(o.value) : o.kind === 'seeds' ? rewardSeedFront(o.value) : undefined) ?? harmony61Front(o.kind, o.value)","(o.kind==='fruitVine'?ruinVineFront(o.value):o.kind==='treasuryKey'?ruinKeyFront():o.kind === 'glowingMushrooms' ? deviceMushroomFront(o.value) : o.kind === 'seeds' ? rewardSeedFront(o.value) : undefined) ?? harmony61Front(o.kind, o.value)");
 s=one(s,'front.addChild(edge); this.addChild(front);',`front.addChild(edge);if(o.kind==='treasuryKey'&&ruinKeyFront()){if(sprite)sprite.visible=false;if(treasuryOwnerMark)front.addChild(treasuryOwnerMark);} this.addChild(front);`);
 s=one(s,/for\s*\(const radius of\s*\[0?\.46,\s*0?\.92,\s*1\.35\]\)\s*art\.circle\(origin\.x,\s*origin\.y,\s*s\s*\*\s*radius\)\.stroke\(\{\s*color:\s*0xffe0a0,\s*width:\s*s\s*\*\s*0?\.07,\s*alpha:\s*0?\.8\s*\}\);/,"art.destroy();this.rewardFx.wave(origin,s*1.55,0xffbc63);return;");
 s=one(s,'private changes(changes: FieldChange[]) {',`private launchTreasuryKey(change:FieldChange,mark:Mark,index:number){
 const texture=v2TreasuryKeyTexture(index),mask=change.keyMask??0;
 if(!texture||!change.source||!ruinTreasuryTexture(mask))return false;
 const from=this.board.getViewPositionByGridPosition(change.source),center=this.board.getViewPositionByGridPosition(change.cell),s=this.board.tileSize;
 const to={x:center.x+treasuryLockOffset(index)*s,y:center.y},art=new Sprite(texture);
 const base=s*.63/Math.max(1,texture.width,texture.height);art.anchor.set(.5);art.position.set(from.x,from.y);art.scale.set(base);this.addChild(art);
 const delay=this.treasuryFlights.filter(f=>f.mark===mark&&!f.arrived).length*TREASURY_KEY_SPACING_MS;
 art.visible=delay===0;this.treasuryFlights.push({art,mark,cell:{...change.cell},mask,delay,elapsed:0,arrived:false,from,to,base});
 return true;
 }
 private tickTreasuryKeys(dt:number){
 const keep:TreasuryFlight[]=[];
 for(const f of this.treasuryFlights){
     f.elapsed+=reducedEffects()?1000:dt;
     const pose=treasuryKeyPose(f.elapsed,f.delay,f.mask===7);
     if(!f.arrived){
         f.art.visible=pose.visible;
         f.art.position.set(f.from.x+(f.to.x-f.from.x)*pose.progress,f.from.y+(f.to.y-f.from.y)*pose.progress-pose.arc*this.board.tileSize*.42);
         f.art.rotation=.5*pose.arc;f.art.scale.set(f.base*(1-.55*pose.progress));
         if(pose.arrived){f.arrived=true;f.art.destroy();const texture=v2TreasuryTexture(f.mask);if(texture&&f.mark.sprite&&!f.mark.art.destroyed)f.mark.sprite.texture=texture;}
     }
     if(pose.finished){
         if(f.mask===7){const id=markKey(f.cell,'treasury');if(this.marks.get(id)===f.mark){this.marks.delete(id);this.retire(f.mark,!reducedEffects());}}
     }else keep.push(f);
 }
 this.treasuryFlights=keep;
 }
 private changes(changes: FieldChange[]) {`);
 s=one(s,'const animate = !reducedEffects();',`const animate = !reducedEffects();
 if(change.kind==='treasuryKey'&&change.action==='key'&&ruinKeyFront()&&old){this.marks.delete(id);this.retire(old,false);this.burst(change);continue;}
 if(change.kind==='treasury'&&change.source&&(change.action==='charge'||change.action==='collect')&&old?.sprite&&ruinTreasuryTexture(change.keyMask??0)){
     const index=changes.find(c=>c.kind==='treasuryKey'&&c.cell.row===change.source!.row&&c.cell.column===change.source!.column)?.keyIndex;
     if(index!==undefined){
         const launched=animate&&this.launchTreasuryKey(change,old,index);
         if(!launched&&change.after===3){this.marks.delete(id);this.retire(old,false);}
         else if(!launched){const texture=v2TreasuryTexture(change.keyMask??0);if(texture)old.sprite.texture=texture;}
         if(change.after===3)this.syncPiece(change.cell);
         const goal=creditedGoal(change);if(goal)this.onGoal?.(goal,change);
         continue;
     }
 }`);
 s=one(s,'if (!this.rewardQueue.length) return;','if (!this.rewardQueue.length&&!this.treasuryFlights.length) return;');
 s=one(s,'while (active() && this.rewardQueue.length) {',`while(active()&&(this.rewardQueue.length||this.treasuryFlights.length)){
 if(this.treasuryFlights.length){if(!(await board.waitForSpecial(50,epoch))||!active())return;continue;}`);
 s=one(s,'const delta = Math.min(50, Math.max(0, dt));','const delta = Math.min(50, Math.max(0, dt)); this.tickTreasuryKeys(delta);');
 s=one(s,"(change.kind === 'pearlShell' || change.kind === 'seeds')","(change.kind === 'pearlShell' || change.kind === 'seeds'||change.kind==='fruitVine')");
 s=one(s,"(change.kind === 'seeds' ? this.seedsGoalTarget?.() : this.pearlGoalTarget?.())","(change.kind==='fruitVine'?this.fruitVineGoalTarget?.():change.kind === 'seeds' ? this.seedsGoalTarget?.() : this.pearlGoalTarget?.())");
 s=one(s,"change.kind !== 'pearlShell' && change.kind !== 'seeds'","change.kind !== 'pearlShell' && change.kind !== 'seeds' && change.kind !== 'fruitVine'");
 s=one(s,/'sarcophagus',\s*'ancientGolem',\s*'iceGuardian',/,"'iceGuardian',");
 s=one(s,"(change.kind === 'glowingMushrooms' || change.kind === 'dinoCage') && change.action === 'damage'","(change.kind === 'glowingMushrooms' || change.kind === 'dinoCage'||change.kind==='sarcophagus'||change.kind==='ancientGolem') && change.action === 'damage'");
 s=one(s,"change.kind === 'glowingMushrooms' ? [0xd09afd, 0x8750bc]","change.kind==='sarcophagus'?[0xe4ba76,0x997045]:change.kind==='ancientGolem'?[0x8d9da9,0xd3a94f]:change.kind === 'glowingMushrooms' ? [0xd09afd, 0x8750bc]");
 return s;
});
edit('src/screens/GameScreen.ts',s=>one(s,'this.obstaclesV2.onGoal = (name, change) => {',`this.obstaclesV2.fruitVineGoalTarget=()=>{
 const i=this.level.spec.goals.findIndex(g=>g.name===v2Goal('fruitVine'));const icon=i>=0?this.goalIcons[i]:undefined;
 return icon?this.obstaclesV2.toLocal(icon.getGlobalPosition()):undefined;};
 this.obstaclesV2.onGoal = (name, change) => {`));
const previewPath=path.join(root,'scripts/ac2509-obstacle-preview-regression.cjs'),preview=fs.readFileSync(previewPath,'utf8');
if(!preview.includes(marker)){
 const start=preview.indexOf("await loadV2ObstacleArt('seeker')");assert.ok(start>=0);
 const tail=preview.slice(start).replace(/eq\(loads,(\d+)(?=[,)])/g,(_,n)=>'eq(loads,'+(Number(n)+1));
 const next=preview.slice(0,start)+tail;
 pending.set(previewPath,marker+'\n'+one(next,"for(const cell of [p(2,1),p(4,5),p(7,2)])live.adapter.hit(cell,true);\n eq(vaultPiece.isLocked(),false);eq(vaultPiece.visible,true);eq(fake.getPieceByPosition(p(5,3)),vaultPiece);","const vaultMark=live.marks.get('5:3:treasury');ok(live.marks.get('2:1:treasuryKey').front);\n for(const cell of [p(2,1),p(4,5),p(7,2)])live.adapter.hit(cell,true);\n eq(vaultPiece.isLocked(),false);eq(vaultPiece.visible,true);eq(fake.getPieceByPosition(p(5,3)),vaultPiece);\n eq(live.treasuryFlights.length,3);eq(vaultMark.sprite.texture,v2TreasuryTexture(0));\n for(let i=0;i<9;i++)live.tick(50);eq(vaultMark.sprite.texture,v2TreasuryTexture(1));\n for(let i=0;i<4;i++)live.tick(50);eq(vaultMark.sprite.texture,v2TreasuryTexture(7));eq(live.treasuryFlights.length,1);\n for(let i=0;i<7;i++)live.tick(50);eq(live.treasuryFlights.length,0);eq(live.marks.has('5:3:treasury'),false);"));
}
for(const [target,s] of pending)fs.writeFileSync(target,s);
for(const f of ['RuinObstacleArt','TreasuryKeyMotion'])fs.copyFileSync(path.join(here,f+'.ts'),path.join(root,'src/ui',f+'.ts'));
const dir=path.join(root,'public/adventure-crafted/ruins-2d-v1');fs.mkdirSync(dir,{recursive:true});fs.copyFileSync(path.join(here,'atlas.webp'),path.join(dir,'atlas.webp'));
fs.copyFileSync(path.join(here,'ruins-2d-regression.cjs'),path.join(root,'scripts/ruins-2d-regression.cjs'));
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath));
for(const [key,flag] of [['prebuild',''],['test:build-output',' --dist']])if(!pkg.scripts[key].includes('ruins-2d-regression'))pkg.scripts[key]='node scripts/ruins-2d-regression.cjs'+flag+' && '+pkg.scripts[key];
fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');
console.log('Ruins 2D 1.0: approved shock, keyed treasury, harvest vine, sealed sarcophagus and layered golem.');
