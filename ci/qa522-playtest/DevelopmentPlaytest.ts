// Test-only level navigation. The real campaign is never rewritten.
import { chapterFirstLevel, chapterForLevel, chapterLevelCount, paintingArt } from './PaintingAdventure';
declare const __MAKAR_CLOUD_BETA__: boolean;
export const playtestChapters = paintingArt.map((art,i) => {
    const chapter=i+1,first=chapterFirstLevel(chapter),last=first+chapterLevelCount(chapter)-1;
    return {chapter,title:art.name,first,last};
});
export const playtestMax=playtestChapters[playtestChapters.length-1].last;
export function validPlaytestLevel(value:unknown): number | undefined {
    if(typeof value==='string'&&!/^\d+$/.test(value))return undefined;
    if(typeof value!=='string'&&typeof value!=='number')return undefined;
    const n=Number(value);return Number.isSafeInteger(n)&&n>=1&&n<=playtestMax?n:undefined;
}
export function playtestAvailable() {
    if(typeof location==='undefined')return false;
    return ['localhost','127.0.0.1','[::1]','makar-adventures-beta-6.onrender.com'].includes(location.hostname) ||
        (typeof __MAKAR_CLOUD_BETA__!=='undefined'&&__MAKAR_CLOUD_BETA__&&location.protocol==='https:');
}
let current=playtestAvailable()?validPlaytestLevel(new URL(location.href).searchParams.get('qaLevel')):undefined;
export function playtestLevel(){return current;}
export function playtestActive(){return current!==undefined;}
export function previewCompletedCount(real:number){return current===undefined?real:current-1;}
function refreshBadge(){if(typeof document==='undefined')return;const b=document.getElementById('makar-playtest-badge');if(b)b.textContent='ТЕСТ · '+current;}
export function advancePlaytest(id:number){
    if(current===undefined||id!==current)return false;
    if(current<playtestMax){
        current++;
        const url=new URL(location.href);url.searchParams.set('qaLevel',String(current));
        history.replaceState(history.state,'',url);refreshBadge();
    }
    return true;
}
export function consumePlaytestStart(){
    if(current===undefined)return false;
    const url=new URL(location.href),play=url.searchParams.get('qaPlay')==='1';
    if(url.searchParams.has('qaPlay')){url.searchParams.delete('qaPlay');history.replaceState(history.state,'',url);}
    return play;
}
export function playtestUrl(href:string,level:number|undefined,play=false){
    const url=new URL(href);
    // Do not re-enter shortcut/practice/editor/reward routes from a previous page.
    for(const key of ['game','level','custom','practice','result','rewards','qaLevel','qaPlay'])url.searchParams.delete(key);
    if(level!==undefined){if(validPlaytestLevel(level)!==level)throw Error('Invalid test level');url.searchParams.set('qaLevel',String(level));if(play)url.searchParams.set('qaPlay','1');}
    return url;
}
export function navigatePlaytest(level:number|undefined,play=false){
    if(!playtestAvailable())return;
    window.location.replace(playtestUrl(location.href,level,play).href);
}
// Snapshot only one wallet key; all later test purchases/claims are memory-only.
export function isolatedWallet(original:Pick<Storage,'getItem'>|undefined,key:string):Pick<Storage,'getItem'|'setItem'>{
    const data=new Map<string,string>();try{const value=original?.getItem(key);if(value!==undefined&&value!==null)data.set(key,value);}catch{/* empty test wallet */}
    return {getItem:k=>data.get(k)??null,setItem:(k,v)=>{data.set(k,v);}};
}
export function playtestTemplate(id:number,realSize:number){
    if(validPlaytestLevel(id)!==id||realSize<1)return 1;
    // Later chapters have art but no authored boards yet: explicitly marked previews.
    const base=Math.max(1,realSize-51);return id<=realSize?id:base+(id-realSize-1)%(realSize-base+1);
}
export function showPlaytestPicker(defaultLevel:number,realSize:number){
    if(!playtestAvailable()||document.getElementById('makar-playtest-picker'))return;
    const initial=validPlaytestLevel(current??defaultLevel)??1;
    const dialog=document.createElement('dialog');dialog.id='makar-playtest-picker';dialog.setAttribute('aria-label','Тестовый режим: выбрать главу и уровень');
    dialog.style.cssText='box-sizing:border-box;width:min(92vw,390px);max-height:86dvh;overflow:auto;padding:20px 18px 18px;color:#573019;background:linear-gradient(155deg,#fff1cf,#eac591);border:3px solid #ad7438;border-radius:22px;box-shadow:0 12px 54px #25130799;font:700 16px system-ui,sans-serif;z-index:2147482000';
    const title=document.createElement('h2');title.textContent='Тестовый режим';title.style.cssText='margin:0 0 6px;text-align:center;font-size:24px;color:#59321b';
    const intro=document.createElement('p');intro.textContent='Выбери любую главу и уровень. Обычный прогресс, жизни и награды не изменятся.';intro.style.cssText='margin:0 0 16px;font-size:13px;line-height:1.4;color:#79542f';
    const controls='box-sizing:border-box;width:100%;min-height:44px;border:1px solid #aa793c;border-radius:9px;background:#fff7e3;color:#553118;font:700 16px system-ui;padding:8px 10px;margin:5px 0 12px';
    const chapter=document.createElement('select');chapter.id='qa-chapter';chapter.style.cssText=controls;
    for(const c of playtestChapters){const o=document.createElement('option');o.value=String(c.chapter);o.textContent=c.title+' · '+c.first+'–'+c.last;chapter.append(o);}
    chapter.value=String(chapterForLevel(initial));
    const level=document.createElement('select');level.id='qa-level';level.style.cssText=controls;
    const label=(name:string,forId:string)=>{const e=document.createElement('label');e.htmlFor=forId;e.textContent=name;return e;};
    const status=document.createElement('p');status.setAttribute('aria-live','polite');status.style.cssText='font-size:13px;min-height:36px;margin:0 0 10px;color:#7b4d28;line-height:1.35';
    const selected=()=>validPlaytestLevel(level.value)??1;
    const update=()=>{const c=playtestChapters[Number(chapter.value)-1];if(!c)return;
        status.textContent=selected()>realSize?'Предпросмотр главы. Поле пока использует тестовый шаблон.':'Уровень из текущей кампании · без сохранения результата.';
    };
    function populate(id?:number){const c=playtestChapters[Number(chapter.value)-1];if(!c)return;level.replaceChildren();
        for(let n=c.first;n<=c.last;n++){const o=document.createElement('option');o.value=String(n);o.textContent='Уровень '+n+(n>realSize?' · прототип':'');level.append(o);}
        level.value=String(id&&id>=c.first&&id<=c.last?id:c.first);update();
    }
    chapter.onchange=()=>populate();level.onchange=update;populate(initial);
    const btn=(text:string,fn:()=>void,green=false)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;
        b.style.cssText='box-sizing:border-box;width:100%;min-height:44px;margin:4px 0;border:2px solid '+(green?'#c89c43':'#b58246')+';border-radius:11px;font:800 16px system-ui;color:'+(green?'#fff6d8':'#59331d')+';background:'+(green?'linear-gradient(#249d79,#08745f)':'linear-gradient(#fff0ca,#e6bb78)')+';cursor:pointer';return b;};
    const close=()=>dialog.close();
    const treasureLabel=label('Тайники Атлантиды','qa-treasure');
    const treasure=document.createElement('select');treasure.id='qa-treasure';treasure.style.cssText=controls;
    for(let n=5;n<=200;n+=5){
        const o=document.createElement('option');o.value=String(n);o.textContent='Тайник '+(n/5)+' · '+(n%15===0?15:10)+' монет';treasure.append(o);
    }
    treasure.value=String(Math.max(5,Math.min(200,Math.ceil(initial/5)*5)));
    let opening=false;
    const openTreasure=btn('Проверить тайник с замками',()=>{
        if(opening||!playtestAvailable())return;
        opening=true;
        void Promise.all([import('../ui/TreasureView'),import('./TreasureModel')]).then(([{openTreasureDialog},{treasureReward}])=>{
            const room=Number(treasure.value);
            // Preview settlement never calls the real economy or changes campaign progress.
            openTreasureDialog({level:room,preview:true,claim:()=>treasureReward(room),complete:()=>{}});
            close();
        }).catch(()=>{status.textContent='Не удалось открыть тайник. Попробуй ещё раз.';}).finally(()=>{opening=false;});
    },true);
    dialog.append(title,intro,label('Глава','qa-chapter'),chapter,label('Уровень','qa-level'),level,status,btn('Показать главную главы',()=>navigatePlaytest(selected())),btn('▶  Играть уровень',()=>navigatePlaytest(selected(),true),true));
    dialog.append(treasureLabel,treasure,openTreasure);
    if(playtestActive())dialog.append(btn('Выйти из тестового режима',()=>navigatePlaytest(undefined)));
    dialog.append(btn('Закрыть',close));dialog.addEventListener('close',()=>dialog.remove(),{once:true});document.body.append(dialog);dialog.showModal();
}
export function installPlaytestBadge(realSize:number){
    if(!playtestActive()||document.getElementById('makar-playtest-badge'))return;
    const b=document.createElement('button');b.id='makar-playtest-badge';b.type='button';b.title='Переключить тестовый уровень';
    b.style.cssText='position:fixed;top:calc(env(safe-area-inset-top, 0px) + 2px);right:7px;padding:2px 8px;min-height:20px;z-index:1000;border:1px solid #e5b95d;border-radius:10px;background:#492c1ee8;color:#fff0cf;font:800 11px system-ui;cursor:pointer;letter-spacing:.03em';
    b.onclick=()=>showPlaytestPicker(current??1,realSize);document.body.append(b);refreshBadge();
}
