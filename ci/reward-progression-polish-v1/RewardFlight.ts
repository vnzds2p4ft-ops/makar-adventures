// AUTHOR_SOUND_HAPTICS_V2 — presentation only, based on authoritative positive deltas.
import { feedback } from '../utils/gameFeedback';
import { rewardKinds, rewardIconCount, rewardPose, rewardArrivalMs, rewardImpactPose, type RewardDelta, type RewardKind, type Point } from './RewardMotionModel';
const path='atlantis-j-review/assets/Author_UI_2_1/';
const art:Record<RewardKind,string>={coins:path+'J1_A10_coin_M.webp',crystals:path+'J1_A12_purple_diamond.webp',stars:path+'B05_progress_gold_star.webp',lives:path+'J1_A11_heart_empty.webp'};
const color:Record<RewardKind,string>={coins:'#ffe194',crystals:'#eac3ff',stars:'#fff3ae',lives:'#ffc2a8'};
const units:Record<RewardKind,string>={coins:'мон.',crystals:'крист.',stars:'зв.',lives:'жизн.'};
type TargetMap=Partial<Record<RewardKind,Point>>;
type Group={kind:RewardKind;target:Point;origin:Point;icons:HTMLImageElement[];label:HTMLSpanElement;ring:HTMLDivElement;delay:number};
const style=(el:HTMLElement,s:Partial<CSSStyleDeclaration>)=>Object.assign(el.style,s);
const within=(n:number,min:number,max:number)=>Math.max(min,Math.min(Math.max(min,max),n));
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const validPoint=(p:Point|undefined):p is Point=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
export class RewardFlight{
    private root?:HTMLDivElement;
    private raf=0;
    private release?:()=>void;
    public get active(){return !!this.root;}
    public stop(){
        cancelAnimationFrame(this.raf);this.raf=0;
        this.release?.();this.release=undefined;
        this.root?.remove();this.root=undefined;
    }
    public play(delta:RewardDelta,origin:Point,targets:TargetMap,host:HTMLElement,stillVisible:()=>boolean){
        this.stop();
        if(document.hidden||!stillVisible())return;
        const kinds=rewardKinds.filter(k=>Number.isSafeInteger(delta[k])&&(delta[k]??0)>0);
        if(!kinds.length)return;
        const reduced=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        const root=document.createElement('div');root.dataset.authorRewardMotion='3';root.setAttribute('aria-hidden','true');
        style(root,{position:'fixed',inset:'0',pointerEvents:'none',overflow:'hidden',zIndex:'2147483000',isolation:'isolate'});
        host.append(root);this.root=root;
        const hidden=()=>{if(document.hidden)this.stop();},pageHide=()=>this.stop();
        document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',pageHide);
        this.release=()=>{document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',pageHide);};
        try{
            feedback('reward');
            const rect=root.getBoundingClientRect();
            const w=rect.width||innerWidth,h=rect.height||innerHeight,vw=innerWidth,vh=innerHeight,groups:Group[]=[];
            const base=validPoint(origin)?{x:origin.x-rect.left,y:origin.y-rect.top}:{x:w/2,y:h*.43};
            kinds.forEach((kind,i)=>{
                const n=delta[kind]!,o={x:within(base.x+(i-(kinds.length-1)/2)*Math.min(63,w*.18),30,w-30),y:within(base.y,58,h-45)};
                const supplied=targets[kind];
                const candidate=validPoint(supplied)?{x:supplied.x-rect.left,y:supplied.y-rect.top}:undefined;
                // An unavailable wallet slot must not silently discard a reward or fly to another currency.
                const hasTarget=!!candidate&&candidate.x>=0&&candidate.x<=w&&candidate.y>=0&&candidate.y<=h;
                const target=hasTarget&&candidate?candidate:{x:o.x,y:within(o.y-52,18,h-18)};
                const icons:HTMLImageElement[]=[];
                if(!reduced)for(let j=0;j<rewardIconCount(kind,n);j++){
                    const img=document.createElement('img');img.alt='';img.src=new URL(art[kind],document.baseURI).href;img.draggable=false;img.decoding='async';
                    style(img,{position:'absolute',left:'0',top:'0',width:'35px',height:'35px',objectFit:'contain',opacity:'0',filter:'drop-shadow(0 2px 2px #352c2488)',pointerEvents:'none'});
                    img.addEventListener('error',()=>{img.style.visibility='hidden';},{once:true});root.append(img);icons.push(img);
                }
                const label=document.createElement('span');label.textContent='+'+n.toLocaleString('ru-RU')+(reduced||!hasTarget?' '+units[kind]:'');
                const lx=reduced?target.x:o.x,ly=(reduced?target.y+23:o.y-35)-(kinds.length>2&&i%2?22:0);
                style(label,{position:'absolute',left:within(lx,65,w-65)+'px',top:within(ly,14,h-24)+'px',color:'#fff7d8',font:'900 20px "Makar Adventure Ultra Puffy", "Makar Sapphire Soft", system-ui,sans-serif',textShadow:'0 2px 1px #503713,1px 0 #503713,-1px 0 #503713',whiteSpace:'nowrap',opacity:'0',pointerEvents:'none'});
                const ring=document.createElement('div');style(ring,{position:'absolute',left:'0',top:'0',width:'34px',height:'34px',boxSizing:'border-box',borderRadius:'50%',border:'2px solid '+color[kind],opacity:'0',pointerEvents:'none'});
                root.append(label,ring);groups.push({kind,target,origin:o,icons,label,ring,delay:reduced?0:i*82});
            });
            const start=performance.now(),duration=reduced?580:Math.max(...groups.map(g=>g.delay+rewardArrivalMs(Math.max(0,g.icons.length-1))+250));
            const frame=(now:number)=>{
                if(this.root!==root)return;
                try{
                    if(document.hidden||!root.isConnected||!stillVisible()||innerWidth!==vw||innerHeight!==vh||now-start>duration){this.stop();return;}
                    const elapsed=now-start;
                    for(const g of groups){
                        const t=elapsed-g.delay;
                        for(let i=0;i<g.icons.length;i++){
                            const p=rewardPose(t,g.origin,g.target,i),img=g.icons[i];
                            img.style.opacity=String(p.alpha);
                            img.style.transform='translate3d('+(p.x-17.5)+'px,'+(p.y-17.5)+'px,0) scale('+p.scale+') rotate('+p.rotation+'rad)';
                        }
                        const labelTime=reduced?580:470;
                        g.label.style.opacity=String(Math.max(0,Math.min(1,t/75,(labelTime-t)/120)));
                        const lift=reduced?0:7*clamp(t/labelTime);
                        g.label.style.transform='translate(-50%,-50%) translateY('+(-lift)+'px)';
                        if(!reduced){
                            const first=rewardImpactPose(t,rewardArrivalMs(0)),last=rewardImpactPose(t,rewardArrivalMs(Math.max(0,g.icons.length-1)));
                            const impact=last.alpha>=first.alpha?last:first;
                            g.ring.style.opacity=String(impact.alpha);
                            g.ring.style.transform='translate3d('+(g.target.x-17)+'px,'+(g.target.y-17)+'px,0) scale('+impact.scale+')';
                        }
                    }
                    this.raf=requestAnimationFrame(frame);
                }catch{this.stop();}
            };
            this.raf=requestAnimationFrame(frame);
        }catch(error){this.stop();console.warn('[Reward Animation] visual fallback',error);}
    }
}
