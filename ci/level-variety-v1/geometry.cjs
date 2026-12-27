/* Original hand-authored silhouettes and repeat encounter formations.
 * Preserve all existing obstacle kinds, states, goals and lesson order. */
const {base}=require('../level-design-v1/screen.cjs');
const {runtimeModule,F}=require('../obstacle-balance-v1/probe.cjs');
const {applyLevelDesignV1}=runtimeModule('LevelDesignV1');
const full=Array(9).fill('1111111');
const shapes={
 arch:['0011100','0111110','1111111','1111111','1111111','1111111','1111111','1111111','1111111'],
 pedestal:['1111111','1111111','1111111','1111111','1111111','1111111','1111111','0111110','0011100'],
 waist:['1111111','1111111','0111110','0111110','0011100','0111110','0111110','1111111','1111111'],
 alcove:['1111111','1111111','1111111','0111110','0111110','0111110','1111111','1111111','1111111'],
 stair:['0011111','0011111','0111111','0111111','1111111','1111110','1111110','1111100','1111100'],
 terraces:['1111111','1111111','1111111','0111111','0111111','1111110','1111110','1111111','1111111'],
 windows:['1111111','1111111','1101111','1101111','1111111','1111011','1111011','1111111','1111111'],
 twinWells:['1111111','1111111','1011101','1011101','1111111','1111111','1111111','1111111','1111111'],
 slant:['0111111','0111111','1111111','1111111','1111111','1111111','1111111','1111110','1111110'],
 slot:['1111111','1111111','1111111','1110111','1110111','1110111','1111111','1111111','1111111'],
 doorway:['1111111','1111111','1111111','1111111','1111111','1111111','1110111','1110111','1110111'],
 fork:['1110111','1110111','1110111','1111111','1111111','1111111','1111111','1111111','1111111']
};
const positions=(...pairs)=>pairs.map(([row,column])=>({row,column}));
const repeat={
 23:['arch',positions([2,1],[4,3],[6,5])],
 26:['alcove',positions([2,5],[3,3],[6,1])],
 29:['pedestal',positions([4,1],[5,3],[6,5])],
 32:['fork',positions([2,1],[4,3],[6,5])],
 35:['waist',positions([1,3],[4,3],[7,3])],
 38:['stair',positions([1,4],[4,2],[7,3])],
 41:[null,positions([4,2])],
 56:['windows',positions([5,1],[6,3],[7,5])],
 62:[null,positions([2,4],[5,2])],
 65:['arch',positions([4,3],[6,1],[6,5])],
 68:['pedestal',positions([2,5],[4,1],[6,3])],
 71:['doorway',positions([8,1],[7,5],[6,2])],
 74:['slant',positions([2,2],[5,4],[7,4])],
 95:['alcove',positions([7,1],[7,3],[7,5])],
 101:['arch',positions([4,1],[4,5],[7,3])],
 104:[null,positions([4,1],[6,5])],
 107:[null,positions([5,4])],
 110:[null,positions([2,4],[6,2])],
 116:[null,positions([2,4],[5,2])],
 119:[null,null], // assigned rows only, preserve horizontal edge + inward direction
 140:[null,positions([1,2],[7,4],[4,1],[4,5])],
 143:[null,positions([5,2],[1,1],[4,4],[7,1],[2,4],[1,5],[6,5],[7,4])],
 146:[null,positions([3,2],[5,4])],
 149:['waist',positions([2,2],[4,3],[6,4])],
 152:[null,positions([2,2],[5,4])],
 155:['windows',positions([1,1],[4,3],[7,5])],
 170:['stair',positions([2,3],[4,5],[7,3])],
 173:['pedestal',positions([5,2],[6,4],[7,3])],
 176:['slot',positions([2,2],[4,4],[6,3])],
 179:['slant',positions([2,4],[5,2],[7,5])],
 182:[null,positions([6,2],[2,4],[5,5],[3,1])],
 185:[null,positions([2,2],[6,5])],
 190:[null,positions([6,4],[2,2],[5,1],[3,5])],
 191:[null,positions([2,4],[6,2])],
 197:['fork',positions([4,4],[6,2],[7,5])]
};
// Existing ordinary-vine fields protected (all 14), existing designed masks,
// first appearances and critical teaching boards remain as authored.
const legacyIds=[14,19,36,43,49,55,61,64,69,75,81,84,88,90,97,100,121,126,132,136,142,145,147,160,162,165,171,180,184,189,193,195];
function current(id){const d=base(id);return applyLevelDesignV1(d,d.encounter);}
const on=(mask,p)=>p.row>=0&&p.row<9&&p.column>=0&&p.column<7&&(!mask||mask[p.row][p.column]==='1');
const cells=mask=>(mask??full).join('').replace(/0/g,'').length;
const shapeOptions=Object.entries(shapes).flatMap(([name,mask])=>[
 {name,mask},{name:name+'-mirror',mask:mask.map(r=>[...r].reverse().join(''))},
]).filter((r,i,a)=>a.findIndex(x=>x.mask.join('')===r.mask.join(''))===i);
function valid(d){
 if(d.encounter){const f=new F.ObstacleField2508(p=>on(d.mask,p));f.reset(d.encounter.items);}
 else {for(const o of d.obstacles)if(!on(d.mask,o))throw Error('lost obstacle');}
}
function draft(){
 const plans=[],usage=new Map();
 for(let id=1;id<=200;id++){
  const d=current(id);
  if(repeat[id]){
   if(!d.encounter||d.encounter.intro)throw Error('protected intro '+id);
   const [shape,coords]=repeat[id], mask=shape?shapes[shape]:undefined;
   const points=coords??d.encounter.items.map((o,i)=>({row:i===0?1:6,column:o.column}));
   if(points.length!==d.encounter.items.length)throw Error('wrong formation '+id);
   const encounter={...d.encounter,items:d.encounter.items.map((o,i)=>({...o,...points[i]}))};
   const candidate={...d,mask,encounter};
   valid(candidate);
   if(shape)usage.set(shape,(usage.get(shape)??0)+1);
   plans.push({id,kind:shape?'shape+formation':'formation',shape:shape??null,d,candidate});continue;
  }
  if(!legacyIds.includes(id)||d.encounter||d.mask||d.obstacles.some(o=>o.kind==='vine'))continue;
  const opts=shapeOptions.filter(r=>d.obstacles.every(o=>on(r.mask,o))&&cells(r.mask)>=49&&
   d.obstacles.every(o=>[[1,0],[-1,0],[0,1],[0,-1]].some(([dr,dc])=>on(r.mask,{row:o.row+dr,column:o.column+dc}))));
  opts.sort((a,b)=>(usage.get(a.name.replace('-mirror',''))??0)-(usage.get(b.name.replace('-mirror',''))??0)||
    // Mild shapes are preferred for the earlier/hard fields; larger silhouettes later.
    (id<60||d.tier!=='normal'?cells(b.mask)-cells(a.mask):cells(a.mask)-cells(b.mask))||a.name.localeCompare(b.name));
  if(!opts.length)continue;
  const choice=opts[0];usage.set(choice.name.replace('-mirror',''),(usage.get(choice.name.replace('-mirror',''))??0)+1);
  const candidate={...d,mask:choice.mask};valid(candidate);
  plans.push({id,kind:'shape',shape:choice.name,d,candidate});
 }
 return plans;
}
module.exports={shapes,current,draft,cells,on};
