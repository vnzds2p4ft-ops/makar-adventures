import {rewardKinds,rewardIconCount,rewardPose,type RewardDelta,type RewardKind,type Point} from './RewardMotionModel';
const path='atlantis-j-review/assets/Author_UI_2_1/';
const art:Record<RewardKind,string>={coins:path+'J1_A10_coin_M.webp',crystals:path+'J1_A12_purple_diamond.webp',stars:path+'B05_progress_gold_star.webp',lives:path+'J1_A11_heart_empty.webp'};
const color:Record<RewardKind,string>={coins:'#ffe194',crystals:'#f1b7ff',stars:'#fff3ae',lives:'#ffc2a8'};
type TargetMap=Partial<Record<RewardKind,Point>>;
type Group={kind:RewardKind;target:Point;origin:Point;icons:HTMLImageElement[];label:HTMLSpanElement;ring:HTMLDivElement;delay:number};
const style=(el:HTMLElement,s:Partial<CSSStyleDeclaration>)=>Object.assign(el.style,s);
const within=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
export class RewardFlight{
    private root?:HTMLDivElement;private raf=0;
    public get active(){return !!this.root;}
    public stop(){cancelAnimationFrame(this.raf);this.raf=0;this.root?.remove();this.root=undefined;}
    public play(delta:RewardDelta,origin:Point,targets:TargetMap,host:HTMLElement,stillVisible:()=>boolean){
        this.stop();
        if(document.hidden||!stillVisible())return;
        const kinds=rewardKinds.filter(k=>(delta[k]??0)>0&&targets[k]);
        if(!kinds.length)return;
        const reduced=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        const root=document.createElement('div');root.dataset.authorRewardMotion='2';root.setAttribute('aria-hidden','true');
        style(root,{position:'fixed',inset:'0',pointerEvents:'none',overflow:'hidden',zIndex:'2147483000',isolation:'isolate'});
        host.append(root);this.root=root;
        const w=root.clientWidth||innerWidth,h=root.clientHeight||innerHeight,groups:Group[]=[];
        kinds.forEach((kind,i)=>{
            const target=targets[kind]!,n=delta[kind]!,o={x:within(origin.x+(i-(kinds.length-1)/2)*Math.min(65,w*.19),34,w-34),y:within(origin.y,75,h-60)};
            const icons:HTMLImageElement[]=[];
            if(!reduced)for(let j=0;j<rewardIconCount(kind,n);j++){
                const img=document.createElement('img');img.alt='';img.src=new URL(art[kind],document.baseURI).href;img.draggable=false;
                style(img,{position:'absolute',width:'37px',height:'37px',objectFit:'contain',opacity:'0',filter:'drop-shadow(0 2px 3px #49230088) drop-shadow(0 0 5px '+color[kind]+'88)',pointerEvents:'none',willChange:'transform,opacity'});
                img.addEventListener('error',()=>{img.style.visibility='hidden';},{once:true});root.append(img);icons.push(img);
            }
            const label=document.createElement('span');label.textContent='+'+n.toLocaleString('ru-RU');
            style(label,{position:'absolute',color:'#fff7d8',font:'900 20px "Makar Adventure Ultra Puffy", "Makar Sapphire Soft", system-ui,sans-serif',textShadow:'0 2px 0 #63350e,1px 0 #63350e,-1px 0 #63350e,0 -1px #63350e,0 0 9px '+color[kind],whiteSpace:'nowrap',opacity:'0',pointerEvents:'none',willChange:'transform,opacity'});
            const ring=document.createElement('div');style(ring,{position:'absolute',width:'35px',height:'35px',borderRadius:'50%',border:'2px solid '+color[kind],boxShadow:'0 0 10px '+color[kind]+',inset 0 0 8px '+color[kind],opacity:'0',pointerEvents:'none',willChange:'transform,opacity'});
            root.append(label,ring);groups.push({kind,target,origin:o,icons,label,ring,delay:reduced?0:i*105});
        });
        const start=performance.now(),duration=reduced?560:1450;
        const frame=(now:number)=>{
            if(this.root!==root)return;
            if(document.hidden||!root.isConnected||!stillVisible()||root.clientWidth!==w||root.clientHeight!==h||now-start>duration){this.stop();return;}
            const elapsed=now-start;
            for(const g of groups){
                const t=elapsed-g.delay;
                for(let i=0;i<g.icons.length;i++){
                    const p=rewardPose(t,g.origin,g.target,i),img=g.icons[i];
                    img.style.opacity=String(p.alpha);img.style.transform='translate3d('+(p.x-18.5)+'px,'+(p.y-18.5)+'px,0) scale('+p.scale+') rotate('+p.rotation+'rad)';
                }
                const lx=reduced?g.target.x:g.origin.x,ly=reduced?g.target.y+24:g.origin.y-39;
                g.label.style.left=within(lx,30,w-30)+'px';g.label.style.top=within(ly,12,h-24)+'px';
                g.label.style.transform='translate(-50%,-50%)';
                const labelTime=reduced?560:440;
                g.label.style.opacity=String(Math.max(0,Math.min(1,t/80,(labelTime-t)/120)));
                const impact=reduced?t:t-760-Math.max(0,g.icons.length-1)*55;
                const p=Math.max(0,Math.min(1,impact/260));
                g.ring.style.opacity=String(impact>=0&&impact<260?.78*(1-p):0);
                g.ring.style.transform='translate3d('+(g.target.x-17.5)+'px,'+(g.target.y-17.5)+'px,0) scale('+(.65+p*1.25)+')';
            }
            this.raf=requestAnimationFrame(frame);
        };
        this.raf=requestAnimationFrame(frame);
    }
}
