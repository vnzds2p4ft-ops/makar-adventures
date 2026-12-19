// Original adventure sound kit: deterministic PCM synthesis, no external recordings.
export type Cue='move'|'invalid'|'match'|'pop'|'create'|'rocket'|'bomb'|'tnt'|'green'|'gold'|'disco'|'superDisco'|'flight'|'land'|'combo'|'obstacle'|'goal'|'win'|'loss'|'ui'|'tool0'|'tool1'|'tool2'|'tool3'|'tool4'|'tool5'|'tool6'|'tool7'|'reward'|'puzzle'|'picture'|'world';
type Instrument='wood'|'marimba'|'bell'|'air'|'impact';
type Layer={kind:Instrument;hz:number;end:number;length:number;start:number;gain:number};
const note=(kind:Instrument,hz:number,length:number,gain:number,start=0,end=hz):Layer=>({kind,hz,end,length,start,gain});
type CueSpec={priority:number;interval:number;level:number;layers:readonly Layer[]};
const spec=(priority:number,interval:number,level:number,...layers:Layer[]):CueSpec=>({priority,interval,level,layers});
const wood=(f:number,d=.09,g=.8,s=0)=>note('wood',f,d,g,s,f*.75);
const mar=(f:number,d=.24,g=.7,s=0)=>note('marimba',f,d,g,s);
const bell=(f:number,d=.3,g=.5,s=0)=>note('bell',f,d,g,s);
const air=(f:number,end:number,d:number,g=.6,s=0)=>note('air',f,d,g,s,end);
const hit=(f:number,d:number,g=.8,s=0)=>note('impact',f,d,g,s,Math.max(28,f*.27));
// A warm wooden/marimba palette, crystalline treasure tones and rounded impacts.
export const cues:Record<Cue,CueSpec>={
    ui:spec(0,95,.17,wood(470,.065,.8),bell(1250,.085,.12)),
    move:spec(1,75,.25,wood(340,.075,.8),air(280,480,.06,.16)),
    invalid:spec(1,160,.20,wood(185,.12,.9),mar(220,.14,.25,.035)),
    pop:spec(0,82,.17,wood(520,.075,.65),bell(988,.12,.35)),
    match:spec(2,125,.29,mar(587.33,.19,.8),bell(880,.20,.38,.035),mar(739.99,.18,.34,.065)),
    create:spec(4,210,.33,mar(659.25,.24,.8),bell(987.77,.28,.6,.06),bell(1318.51,.3,.42,.13)),
    rocket:spec(4,190,.38,air(240,1400,.27,.75),wood(200,.07,.65),hit(100,.16,.42,.18)),
    bomb:spec(5,210,.42,hit(115,.34,1),wood(160,.09,.35),air(530,165,.23,.28,.035)),
    tnt:spec(6,300,.45,hit(91,.46,1),hit(140,.29,.46,.07),air(600,100,.29,.35,.055)),
    green:spec(4,200,.30,bell(880,.20,.7),air(550,1660,.19,.4,.02),bell(1318.51,.25,.4,.10)),
    gold:spec(4,210,.34,bell(987.77,.25,.7),bell(1479.98,.30,.53,.07),air(800,1800,.20,.28,.07)),
    disco:spec(5,250,.37,air(440,1450,.35,.45),bell(659.25,.36,.7),bell(987.77,.32,.44,.10),bell(1318.51,.30,.28,.18)),
    superDisco:spec(6,340,.40,hit(95,.30,.57),air(330,1900,.48,.45),bell(659.25,.47,.44,.06),bell(987.77,.44,.48,.16),bell(1567.98,.42,.4,.25)),
    flight:spec(1,130,.20,air(660,1150,.21,.7),bell(1320,.14,.25,.05)),
    land:spec(3,130,.26,wood(270,.09,.8),bell(880,.17,.32)),
    combo:spec(6,300,.41,hit(110,.32,.65),mar(440,.24,.5),bell(659.25,.3,.5,.08),bell(987.77,.36,.5,.16),air(400,1380,.31,.38)),
    obstacle:spec(3,150,.27,wood(170,.14,.85),hit(122,.18,.42),wood(335,.1,.25,.05)),
    goal:spec(5,260,.32,mar(659.25,.25,.7),mar(880,.27,.6,.075),bell(1174.66,.39,.65,.15)),
    win:spec(9,800,.38,mar(392,.30,.66),mar(493.88,.32,.48,.085),mar(587.33,.34,.62,.17),mar(739.99,.40,.62,.26),bell(1174.66,.55,.52,.35),bell(1479.98,.47,.35,.45),mar(391.995,.50,.25,.30)),
    loss:spec(9,800,.25,mar(493.88,.32,.56),mar(440,.32,.49,.11),mar(329.63,.43,.45,.23)),
    reward:spec(4,250,.30,bell(783.99,.32,.58),bell(1046.50,.30,.60,.08),bell(1567.98,.32,.36,.16),wood(690,.07,.20,.055)),
    puzzle:spec(4,220,.27,wood(255,.09,.80),mar(659.25,.24,.5,.025),bell(987.77,.27,.36,.075)),
    picture:spec(7,650,.35,mar(392,.27,.60),mar(587.33,.3,.55,.08),bell(783.99,.40,.56,.17),bell(1174.66,.48,.4,.27)),
    world:spec(8,800,.36,air(200,710,.44,.32),mar(293.66,.34,.63),mar(440,.32,.5,.11),mar(587.33,.37,.55,.22),bell(880,.50,.54,.35),bell(1174.66,.48,.28,.45)),
    tool0:spec(4,160,.30,wood(145,.13,.9),hit(110,.2,.55)),
    tool1:spec(4,180,.30,air(330,1030,.24,.7),wood(225,.09,.55)),
    tool2:spec(4,200,.34,hit(97,.32,.9),air(380,150,.2,.25)),
    tool3:spec(3,150,.26,air(440,760,.15,.6),wood(420,.09,.45,.08)),
    tool4:spec(4,180,.29,mar(523.25,.22,.65),bell(783.99,.27,.45,.085),bell(1046.5,.27,.38,.17)),
    tool5:spec(4,170,.28,air(430,860,.23,.48),bell(587.33,.21,.5),bell(880,.21,.46,.08)),
    tool6:spec(4,170,.30,mar(440,.25,.65),bell(1318.51,.33,.52,.06)),
    tool7:spec(4,180,.30,air(1200,180,.26,.63),wood(220,.12,.54,.12))
};
export const SAMPLE_RATE=22050;
export const MAX_VOICES=7;
export const isCue=(name:unknown):name is Cue=>typeof name==='string'&&Object.hasOwn(cues,name);
const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v));
const TAU=Math.PI*2;
export function buildCuePCM(cue:Cue,rate=SAMPLE_RATE):Float32Array{
    const recipe=cues[cue],sr=Math.round(clamp(Number.isFinite(rate)?rate:SAMPLE_RATE,8000,48000));
    const duration=Math.max(...recipe.layers.map(l=>l.start+l.length))+.018;
    const data=new Float32Array(Math.ceil(duration*sr));
    let seed=2166136261;for(const ch of cue){seed=Math.imul(seed^ch.charCodeAt(0),16777619);}
    const rand=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/2147483648-1;};
    for(const l of recipe.layers){
        const start=Math.round(l.start*sr),length=Math.round(l.length*sr);
        let phase=0,low=0,mid=0;
        for(let i=0;i<length&&start+i<data.length;i++){
            const t=i/sr,u=i/Math.max(1,length-1),f=l.hz*(l.end/l.hz)**u;phase+=TAU*f/sr;
            const n=rand();low+=(n-low)*.065;mid+=(n-mid)*.24;
            const attack=Math.min(1,t/(l.kind==='air'?.018:l.kind==='bell'?.004:.003));
            const tail=Math.min(1,(1-u)*11);
            let value=0;
            if(l.kind==='wood')value=(.52*Math.sin(phase)+.23*Math.sin(phase*2.77)+.15*Math.sin(phase*4.06)+.29*(mid-low))*Math.exp(-u*6.4);
            else if(l.kind==='marimba')value=(.74*Math.sin(phase)+.16*Math.sin(phase*2.01)*Math.exp(-u*5)+.10*Math.sin(phase*4.01)*Math.exp(-u*12))*Math.exp(-u*3.8);
            else if(l.kind==='bell')value=(.67*Math.sin(phase)+.17*Math.sin(phase*2.01)*Math.exp(-u*3)+.13*Math.sin(phase*2.73)*Math.exp(-u*5)+.06*Math.sin(phase*4.07)*Math.exp(-u*8))*Math.exp(-u*3.6);
            else if(l.kind==='impact')value=(.70*Math.sin(phase)+.20*Math.sin(phase*1.93)*Math.exp(-u*8)+.55*low+.15*(mid-low))*Math.exp(-u*4.6);
            else value=(.75*(mid-low)+.11*mid+.19*Math.sin(phase))*Math.sin(Math.PI*u)**1.25;
            data[start+i]+=value*l.gain*attack*tail;
        }
    }
    // Compact, zero-DC, soft-limited samples with headroom for overlapping cues.
    let mean=0;for(const x of data)mean+=x;mean/=data.length;
    let peak=0;for(let i=0;i<data.length;i++){const fade=Math.min(1,i/64,(data.length-1-i)/64);data[i]=Math.tanh((data[i]-mean)*1.25)*fade;peak=Math.max(peak,Math.abs(data[i]));}
    if(peak>.80)for(let i=0;i<data.length;i++)data[i]*=.80/peak;
    return data;
}
export function cascadePitch(combo:number){return 1+Math.min(4,Math.max(0,Number.isFinite(combo)?Math.floor(combo)-1:0))*.05;}
export type VoiceRecord={priority:number;started:number};
export function chooseVoiceVictim<T extends VoiceRecord>(voices:readonly T[],priority:number,limit=MAX_VOICES):T|undefined{
    if(voices.length<limit)return;
    return voices.reduce<T|undefined>((best,v)=>v.priority<priority&&(!best||v.priority<best.priority||v.priority===best.priority&&v.started<best.started)?v:best,undefined);
}
