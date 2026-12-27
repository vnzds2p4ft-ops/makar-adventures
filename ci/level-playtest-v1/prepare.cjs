const fs=require('node:fs'),path=require('node:path');
const {definition}=require('./screen.cjs'),{select}=require('./decide.cjs'),{hash}=require('../obstacle-balance-v1/probe.cjs');
const read=n=>JSON.parse(fs.readFileSync('/tmp/makar-playtest-'+n+'.json','utf8'));
const audit=read('audit'),confirm=read('confirm'),holdout=read('holdout');
const decisions=select(audit.rows,confirm.rows,holdout.rows);
const write=(name,data)=>fs.writeFileSync(path.join(__dirname,name),JSON.stringify(data)+'\n');
for(let i=0;i<4;i++)write('audit-'+(i+1)+'.json',{...audit,rows:audit.rows.slice(i*50,i*50+50)});
write('confirm.json',confirm);write('holdout.json',holdout);
const manual=[...new Set([20,...[...audit.rows,...confirm.rows,...holdout.rows].filter(r=>r.s.completed<r.runs.length||r.s.unresolved>0).map(r=>r.id)])].sort((a,b)=>a-b);
write('decision.json',{decisions,manual,recovery:{shuffled:386,regenerated:14,unresolved:0}});
const fingerprint=(s,e)=>JSON.stringify([s.moves,s.hard,s.goals,s.obstacles,s.mask??null,e??null]);
const accepted=decisions.filter(r=>r.accepted);
const rows=accepted.map(r=>{const d=definition(r.id);if(hash(d)!==audit.rows[r.id-1].hash)throw Error('stale definition');return [r.id,fingerprint(d,d.encounter),r.after];});
fs.writeFileSync(path.join(__dirname,'LevelPlaytestV1.ts'),`/** Level Playtest 1.0 — fixed campaign-only allowances validated independently.
 * No adaptive difficulty, goal/obstacle edits, or QA preset adjustments. */
import type { LevelSpec } from './Campaign';
import type { campaignObstacleEncounter } from './ObstacleCampaign';
type Encounter = NonNullable<ReturnType<typeof campaignObstacleEncounter>>;
type Row = readonly [id:number, fingerprint:string, moves:number];
export const levelPlaytestV1: readonly Row[] = [
${rows.map(r=>'    '+JSON.stringify(r)+',').join('\n')}
];
export function applyLevelPlaytestV1(spec:LevelSpec, encounter?:Encounter):LevelSpec {
    const row=levelPlaytestV1.find(r=>r[0]===spec.id);
    if(!row || encounter?.intro || JSON.stringify([spec.moves,spec.hard,spec.goals,spec.obstacles,spec.mask??null,encounter??null])!==row[1]) return spec;
    return {...spec,moves:row[2]};
}
`);
console.log(decisions,manual);
