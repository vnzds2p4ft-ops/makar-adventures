import type {Cue} from './SoundDesign';
type HapticPlan={pattern:number|number[];priority:number;cooldown:number};
export function hapticPlan(cue:Cue,combo=1):HapticPlan|undefined{
    const tier=Number.isFinite(combo)?Math.min(5,Math.max(1,Math.trunc(combo))):1;
    switch(cue){
        case 'ui':return {pattern:6,priority:0,cooldown:100};
        case 'move':return {pattern:9,priority:1,cooldown:100};
        case 'invalid':return {pattern:[7,35,7],priority:1,cooldown:160};
        case 'match':return {pattern:Math.min(27,10+tier*3),priority:2,cooldown:145};
        case 'create':case 'land':case 'obstacle':case 'puzzle':return {pattern:17,priority:3,cooldown:135};
        case 'rocket':case 'green':case 'gold':return {pattern:[12,30,15],priority:4,cooldown:190};
        case 'bomb':return {pattern:[27,36,14],priority:5,cooldown:230};
        case 'tnt':case 'superDisco':case 'combo':return {pattern:[31,42,23],priority:6,cooldown:280};
        case 'disco':return {pattern:[12,30,15,35,18],priority:5,cooldown:235};
        case 'goal':case 'reward':return {pattern:[12,38,21],priority:4,cooldown:240};
        case 'win':case 'world':case 'picture':return {pattern:[23,42,32,50,42],priority:8,cooldown:450};
        case 'loss':return {pattern:[17,50,11],priority:7,cooldown:320};
        case 'tool0':case 'tool1':case 'tool2':case 'tool3':case 'tool4':case 'tool5':case 'tool6':case 'tool7':return {pattern:15,priority:3,cooldown:130};
        default:return undefined; // No buzzing on each individual chip or flight.
    }
}
export class HapticGate{
    private at=-Infinity;private until=-Infinity;private priority=-Infinity;
    public reset(){this.at=this.until=this.priority=-Infinity;}
    public take(cue:Cue,combo:number,now:number):number|number[]|undefined{
        const p=hapticPlan(cue,combo);
        if(!p||!Number.isFinite(now))return;
        if(now<this.until&&(p.priority<=this.priority||now-this.at<35))return;
        const duration=Array.isArray(p.pattern)?p.pattern.reduce((a,b)=>a+b,0):p.pattern;
        this.at=now;this.priority=p.priority;this.until=now+Math.max(p.cooldown,duration);
        return p.pattern;
    }
}
