/* Recreate static campaign patch from frozen, paired simulation evidence. */
const fs=require('node:fs'),path=require('node:path');
const {current}=require('./geometry.cjs');
const {hash}=require('../obstacle-balance-v1/probe.cjs');
const data=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const fingerprint=(s,e)=>JSON.stringify([s.moves,s.hard,s.goals,s.obstacles,s.mask??null,e??null]);
const accepted=data.plans.filter(p=>p.accepted);
const rows=accepted.map(p=>[p.id,fingerprint(current(p.id),current(p.id).encounter),p.moves,p.mask,p.items?.map(o=>[o.row,o.column])??null]);
for(let i=0;i<2;i++)fs.writeFileSync(path.join(__dirname,'evidence-'+(i+1)+'.json'),JSON.stringify({...data,plans:data.plans.filter(p=>i===0?p.id<=100:p.id>100)})+'\n');
const campaign=[];
for(let id=1;id<=200;id++){const d=current(id),p=accepted.find(x=>x.id===id),after=p?{...d,moves:p.moves,...(p.mask?{mask:p.mask}:{}),...(d.encounter?{encounter:{...d.encounter,items:p.items}}:{})}:d; if(p&&p.finalHash!==hash(after))throw Error('hash '+id);campaign.push([id,hash(d),hash(after)]);}
fs.writeFileSync(path.join(__dirname,'campaign.json'),JSON.stringify(campaign)+'\n');
const code=`/** Level Variety 1.0. Static campaign-only masks and authored formations,
 * frozen after independent offline screening. No runtime adaptation. */
import type { LevelSpec } from './Campaign';
import type { campaignObstacleEncounter } from './ObstacleCampaign';
type Encounter = NonNullable<ReturnType<typeof campaignObstacleEncounter>>;
type Row = readonly [id:number, signature:string, moves:number, mask:readonly string[]|null, points:readonly (readonly [number,number])[]|null];
export const levelVarietyV1: readonly Row[] = [
${rows.map(r=>'    '+JSON.stringify(r)+',').join('\n')}
];
function fingerprint(spec:LevelSpec, encounter?:Encounter):string {
    return JSON.stringify([spec.moves,spec.hard,spec.goals,spec.obstacles,spec.mask??null,encounter??null]);
}
export function applyLevelVarietyV1(spec:LevelSpec, encounter?:Encounter): {spec:LevelSpec;encounter?:Encounter} {
    const row = levelVarietyV1.find(r=>r[0]===spec.id);
    if(!row || encounter?.intro || fingerprint(spec,encounter)!==row[1]) return {spec,encounter};
    const nextSpec={...spec,moves:row[2],...(row[3]?{mask:[...row[3]]}:{})};
    const points=row[4];
    if(points && (!encounter || points.length!==encounter.items.length)) return {spec,encounter};
    const nextEncounter=points && encounter ? {...encounter,items:encounter.items.map((o,i)=>({...o,row:points[i][0],column:points[i][1]}))}:encounter;
    return {spec:nextSpec,encounter:nextEncounter};
}
`;
fs.writeFileSync(path.join(__dirname,'LevelVarietyV1.ts'),code);
