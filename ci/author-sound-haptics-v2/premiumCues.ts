// Sound & Haptics 2.0: shared WebAudio voice bus, lazy original samples, legacy fallback at call sites.
import {buildCuePCM,cues,isCue,MAX_VOICES,SAMPLE_RATE,chooseVoiceVictim,type Cue} from './SoundDesign';
export {cues};export type {Cue};
type Voice={source:AudioBufferSourceNode;gain:GainNode;pan?:StereoPannerNode;priority:number;started:number};
let ctx:AudioContext|undefined;
let bus:GainNode|undefined,limiter:DynamicsCompressorNode|undefined;
const buffers=new Map<Cue,AudioBuffer>(),active=new Set<Voice>(),last=new Map<Cue,number>();
let gameplayPaused=false;
const pageHidden=()=>typeof document!=='undefined'&&document.hidden;
function release(v:Voice){
    active.delete(v);try{v.source.disconnect();v.gain.disconnect();v.pan?.disconnect();}catch{/* detached */}
}
function stop(v:Voice){try{v.source.stop();}catch{/* ended */}release(v);}
export function stopCues(){for(const v of active)stop(v);active.clear();last.clear();}
export function setCuePause(value:boolean){gameplayPaused=value;if(value)stopCues();}
export function isCuePaused(){return gameplayPaused;}
export function cueAudioAvailable(){return !!ctx&&ctx.state==='running'&&!!bus&&!pageHidden();}
export function unlockCues(){
    if(typeof window==='undefined'||pageHidden())return;
    try{
        const C=window.AudioContext??(window as unknown as {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
        if((!ctx||ctx.state==='closed')&&C){
            ctx=new C();buffers.clear();last.clear();
            bus=ctx.createGain();bus.gain.value=.88;
            try{
                if(typeof ctx.createDynamicsCompressor==='function'){
                    limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-17;limiter.knee.value=18;limiter.ratio.value=4;limiter.attack.value=.004;limiter.release.value=.17;
                    limiter.connect(ctx.destination);bus.connect(limiter);
                }else bus.connect(ctx.destination);
            }catch{limiter=undefined;bus.connect(ctx.destination);}
            ctx.addEventListener?.('statechange',()=>{if(ctx?.state!=='running')stopCues();});
        }
        // Also retries an interrupted Safari context on the next real user gesture.
        if(ctx&&ctx.state!=='running'&&ctx.state!=='closed')void ctx.resume().catch(()=>{});
    }catch{/* unsupported or user-gesture policy: legacy SFX remains available */}
}
function buffer(cue:Cue,context:AudioContext){
    const old=buffers.get(cue);if(old)return old;
    const data=buildCuePCM(cue);
    const b=context.createBuffer(1,data.length,SAMPLE_RATE);b.getChannelData(0).set(data);buffers.set(cue,b);return b;
}
export function playCue(cue:Cue,volume:number,pan=0,pitch=1){
    if(!ctx||!bus||!cueAudioAvailable()||gameplayPaused&&cue!=='ui'||!isCue(cue)||!Number.isFinite(volume)||volume<=0)return;
    const now=ctx.currentTime,spec=cues[cue];
    if(now-(last.get(cue)??-Infinity)<spec.interval/1000)return;
    if(cue==='win'||cue==='loss')for(const v of active)if(v.priority<spec.priority)stop(v);
    // Terminal stingers should not be buried by lingering pops or cascades.
    if(spec.priority<4&&[...active].some(v=>v.priority>=8))return;
    if(active.size>=MAX_VOICES){const victim=chooseVoiceVictim([...active],spec.priority);if(!victim)return;stop(victim);}
    let voice:Voice|undefined;
    try{
        const source=ctx.createBufferSource(),g=ctx.createGain();
        source.buffer=buffer(cue,ctx);source.playbackRate.value=Number.isFinite(pitch)?Math.max(.75,Math.min(1.25,pitch)):1;
        g.gain.value=Math.max(0,Math.min(1,volume))*spec.level;
        const stereo=typeof ctx.createStereoPanner==='function'?ctx.createStereoPanner():undefined;
        voice={source,gain:g,pan:stereo,priority:spec.priority,started:now};
        source.connect(g);
        if(stereo){stereo.pan.value=Number.isFinite(pan)?Math.max(-.72,Math.min(.72,pan*.72)):0;g.connect(stereo);stereo.connect(bus);}else g.connect(bus);
        const item=voice;
        source.onended=()=>release(item);active.add(item);source.start();last.set(cue,now);
    }catch{if(voice)stop(voice);/* optional: silence safely if audio hardware is unavailable */}
}
