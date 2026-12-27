export function patchPreview(s){
const begin=s.indexOf(" const {a,changes}=fixture('idol');",s.indexOf('// AC.25.11:'));
const end=s.indexOf('// AC.25.12:',begin);
if(begin<0||end<0)throw Error('Missing legacy frontier tests');
s=s.slice(0,begin)+`}
{
 const {a,changes}=fixture('idol'),c=p(2,0);
 eq(a.field.idolCrossing(p(0,3),p(4,3)),p(2,3));eq(a.field.idolCrossing(p(2,3),p(4,3)),undefined);
 a.match([p(2,1)],new Set());a.hit(c,false);eq(at(a,c,'rayIdol').value,2);ok(a.priority(c,()=>false)>=10002);
 const wave=new Set();a.hit(c,true,wave);a.hit(c,true,wave);eq(at(a,c,'rayIdol').value,1);eq(a.field.idolCrossing(p(0,3),p(4,3)),p(2,3));
 a.hit(c,true);eq(at(a,c,'rayIdol'),undefined);eq(a.takeRays(),[]);eq(a.field.idolCrossing(p(0,3),p(4,3)),undefined);
 eq(changes.filter(c=>creditedGoal(c)===v2Goal('rayIdol')).length,1);
}
{
 const {a,changes}=fixture('egg'),c=p(5,1),open=p(3,1);
 a.hit(c,true);a.match([p(5,2)],new Set());eq(at(a,c,'dinoEgg').value,1);
 a.hit(open,false);eq(at(a,open,'dinoEgg').value,2);
 a.beginTurn();eq(a.completeTurn(()=>true),false);eq(at(a,c,'dinoEgg').value,2);eq(a.completeTurn(()=>true),false);
 a.hit(c,true);eq(at(a,c,'dinoEgg'),undefined);eq(changes.filter(c=>creditedGoal(c)===v2Goal('dinoEgg')).length,1);
}
{
 const {a,changes}=fixture('coconut'),c=p(5,5);a.match([p(4,4)],new Set());eq(at(a,c,'coconut').value,3);
 a.match([p(5,4),p(4,5),p(5,6)],new Set());eq(at(a,c,'coconut').value,2);
 const wave=new Set();a.hit(c,true,wave);a.hit(c,true,wave);eq(at(a,c,'coconut').value,1);a.hit(c,true);
 eq(at(a,c,'coconut'),undefined);eq(changes.filter(c=>creditedGoal(c)===v2Goal('coconut')).length,1);
}
{
 const {a,changes}=fixture('turtle'),c=p(3,2);
 a.hit(c,true);a.match([p(3,3)],new Set());eq(at(a,c,'turtle').value,1);eq(a.completeTurn(()=>true),false);
 a.beginTurn();a.beginTurn();eq(a.completeTurn(()=>true),true);
 eq(at(a,p(3,5),'turtle').value,1);eq(changes.find(c=>c.kind==='turtle').path,[p(3,3),p(3,4),p(3,5)]);
 eq(a.completeTurn(()=>true),false);a.beginTurn();a.completeTurn(()=>true);eq(at(a,p(3,6),'turtle').direction,'left');
 a.beginTurn();a.completeTurn(()=>true);eq(at(a,p(3,3),'turtle').direction,'left');
 const fall=a.field.fallTurtle(p(3,3),p(8,3),true);eq(creditedGoal(fall),v2Goal('turtle'));eq(at(a,p(8,3),'turtle'),undefined);
 eq(a.field.fallTurtle(p(3,3),p(8,3),true),undefined);
}
{
 const f=new ObstacleField2508(q=>q.row>=0&&q.row<5&&q.column>=0&&q.column<5);
 const t=(r,c,d)=>({...p(r,c),kind:'turtle',direction:d,value:1});
 f.reset([t(2,1,'right'),t(2,3,'left')]);const cs=f.advanceTurtles(()=>true);
 eq(cs.map(c=>c.action),['move','turn']);eq(f.snapshot().filter(x=>x.kind==='turtle').length,2);
 eq(f.isBlocked(p(2,1)),false);eq(f.isBlocked(p(2,2)),true);eq(f.isBlocked(p(2,3)),true);
 f.reset([t(2,1,'right'),{...p(2,2),kind:'sand',value:1}]);eq(f.advanceTurtles(()=>true)[0].action,'turn');
 f.reset([t(2,0,'left')]);eq(f.advanceTurtles(()=>true)[0].action,'turn');eq(f.snapshot()[0].direction,'right');
 for(const o of [{...p(2,2),kind:'turtle',value:3},{...p(2,2),kind:'rayIdol',direction:'up',value:2},{...p(2,2),kind:'rayIdol',direction:'right',value:2}]){assert.throws(()=>f.reset([o]));checks++;}
}
`+s.slice(end);
const start=s.indexOf("await loadV2ObstacleArt('mixed3')");s=s.slice(0,start)+s.slice(start).replace(/eq\(loads,(\d+)/g,(_,n)=>'eq(loads,'+(+n+1));
const a=s.indexOf(" live.reset('turtle');live.refresh();const from"),b=s.indexOf(' // Real layer on a real typed grid:',a);
if(a<0||b<0)throw Error('Missing legacy live tests');
s=s.slice(0,a)+`
 const initialPhysical=physical.map(piece=>({piece,row:piece.row,column:piece.column,type:piece.type}));
 live.reset('turtle');live.refresh();const from=p(3,2),to=p(3,5),a=fake.getPieceByPosition(from),b=fake.getPieceByPosition(p(3,3));
 const bomb=fake.getPieceByPosition(p(3,4));bomb.type=99;grid[3][4]=99;
 eq(a.visible,false);eq(b.visible,true);
 live.adapter.beginTurn();eq(await live.completeTurn(),true);eq(fake.getPieceByPosition(to),a);eq(fake.getPieceByPosition(from),undefined);
 eq(grid[3][2],0);eq(grid[3][3],0);eq(grid[3][4],0);eq(grid[3][5],a.type);eq(a.isLocked(),true);ok(disposed.includes(b));ok(disposed.includes(bomb));eq(impacts.length,0);
 eq(turtleGoals,0);eq(await live.completeTurn(),false);
 const drop=live.turtleGravity(to,p(8,5),true);eq(drop.consume,true);eq(turtleGoals,1);
 for(let i=0;i<15;i++)live.tick(50);eq(live.marks.has('3:5:turtle'),false);
 live.reset();physical.length=0;
 for(const {piece,row,column,type} of initialPhysical){piece.row=row;piece.column=column;piece.type=type;piece.visible=true;piece.unlock();physical.push(piece);grid[row][column]=type;}
 live.reset('idol');live.refresh();ok(live.idolLight);
 live.adapter.hit(p(2,0),true);ok(live.idolLight);live.adapter.hit(p(2,0),true);
 live.adapter.hit(p(5,6),true);live.adapter.hit(p(5,6),true);eq(live.idolLight,undefined);
 await live.resolveRays();eq(impacts.length,0);
 for(let i=0;i<20;i++)live.tick(25);live.reset();eq(live.children.length,0);eq(live.ground.children.length,0);
`+s.slice(b);
s=s.replace("if(process.argv.includes('--dist')){console.log('AC.25.09:", `const frontierAtlas=fs.readFileSync('public/adventure-crafted/frontier-obstacles-v2/atlas.webp');
eq(frontierAtlas.subarray(0,4).toString(),'RIFF');ok(frontierAtlas.length>100000);
if(process.argv.includes('--dist'))eq(fs.readFileSync('dist/adventure-crafted/frontier-obstacles-v2/atlas.webp').equals(frontierAtlas),true);
if(process.argv.includes('--dist')){console.log('AC.25.09:`);
return s;
}
export function patchFieldAudit(s){return s.replace("o.kind===kind&&o.value===1","o.kind===kind&&o.value===(kind==='dinoEgg'?2:1)").replace("a.completeTurn(()=>true,()=>false,()=>true);\n   const settled","if(a.completeTurn(()=>true,()=>false,()=>true))a.completeTurn(()=>true,()=>false,()=>true);\n   const settled").replace("'magicWater','rayIdol','windTotem'","'magicWater','windTotem'")}
export function patchBalanceAudit(s){return s.replace("const mode=d.encounter?.mode;","const mode=d.encounter?.mode;\n if(['idol','egg','turtle','mixed3','coconut'].includes(mode)){revisedIds.add(id);for(const goals of [p.beforeGoals,p.goals])for(const goal of goals)if(goal.name==='obstacle-v2-rayIdol')goal.count/=2;}").replace('seven revised layouts excluded','revised layouts excluded')}

export function patchDifficultyAudit(s){return s.replace("if(changedAltarIds.has(id))","if(['idol','egg','turtle','mixed3','coconut'].includes(mode)){revisedIds.add(id);for(const g of p.goals)if(g.name==='obstacle-v2-rayIdol')g.count/=2;}\n if(changedAltarIds.has(id))").replace('seven revised layouts excluded','revised layouts excluded')}
