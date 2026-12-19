import { userSettings } from './userSettings';
import { playCue, stopCues, cueAudioAvailable, isCuePaused, type Cue } from './premiumCues';
import { cascadePitch } from './SoundDesign';
import { HapticGate } from './HapticDesign';
const hapticKey='makar.haptics',cueKey='makar.extraCues';
const memory=new Map<string,boolean>(),gate=new HapticGate();
function setting(key:string,fallback:boolean){if(memory.has(key))return memory.get(key)!;try{const v=localStorage.getItem(key);return v===null?fallback:v==='true';}catch{return fallback;}}
function save(key:string,value:boolean){memory.set(key,value);try{localStorage.setItem(key,String(value));}catch{/* private-mode session fallback */}}
export function hapticsAvailable(){return typeof navigator!=='undefined'&&typeof navigator.vibrate==='function';}
export function hapticsEnabled(){return hapticsAvailable()&&setting(hapticKey,false);}
export function cancelHaptics(){gate.reset();try{if(hapticsAvailable())navigator.vibrate(0);}catch{/* optional API */}}
export function setHaptics(value:boolean){
    if(!hapticsAvailable())return;
    save(hapticKey,value);
    if(!value)cancelHaptics();
    else if(typeof document==='undefined'||!document.hidden){try{navigator.vibrate(12);}catch{/* device may refuse */}}
}
export function extraCuesEnabled(){return setting(cueKey,true);}
export function setExtraCues(value:boolean){save(cueKey,value);if(!value)stopCues();}
// Legacy game samples are a fallback rather than a second synchronized sound.
export function enhancedFeedbackAvailable(){return extraCuesEnabled()&&cueAudioAvailable()&&!isCuePaused();}
export function feedback(event:Cue,combo=1,pan=0){
    if(typeof document!=='undefined'&&document.hidden||isCuePaused()&&event!=='ui')return;
    try{if(extraCuesEnabled())playCue(event,userSettings.getMasterVolume()*userSettings.getSfxVolume(),pan,event==='match'?cascadePitch(combo):1);}catch{/* never interfere with game or settlement */}
    if(!hapticsEnabled())return;
    const pattern=gate.take(event,combo,performance.now());if(pattern===undefined)return;
    try{navigator.vibrate(pattern);}catch{/* unsupported hardware/policy never affects gameplay */}
}
export function specialCue(name:string):Cue|undefined{
    switch(name){case 'special-row':case 'special-column':return 'rocket';case 'special-blast':return 'bomb';case 'special-tnt':return 'tnt';case 'special-snitch-green':return 'green';case 'special-snitch-gold':return 'gold';case 'special-colour':return 'disco';case 'special-super-colour':return 'superDisco';default:return undefined;}
}
