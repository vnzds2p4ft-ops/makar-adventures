// A light, original Atlantis lock chamber. Canvas artwork is procedural/interactive:
// no new full-screen image or continuous particle loop while waiting for input.
import { treasurePuzzle,startTreasure,pullTreasure,type Point,type Transfer } from './TreasureModel';
type Options={level:number;preview?:boolean;claim:(steps:readonly string[])=>number|undefined;complete:()=>void};
export type TreasureDialog={cancel:()=>void};
const W=320,H=445;
function rounded(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number){c.beginPath();c.roundRect(x,y,w,h,r);}
function fill(c:CanvasRenderingContext2D, color:string|CanvasGradient){c.fillStyle=color;c.fill();}
function stroke(c:CanvasRenderingContext2D,color:string,width=1){c.lineWidth=width;c.strokeStyle=color;c.stroke();}
function band(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number,top:string,bottom:string){rounded(c,x,y,w,h,r);const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,top);g.addColorStop(1,bottom);fill(c,g);}
function coin(c:CanvasRenderingContext2D,x:number,y:number,r:number,angle=0){
    c.save();c.translate(x,y);c.rotate(angle);c.shadowColor='#12202caa';c.shadowBlur=2;c.shadowOffsetY=1;
    c.beginPath();c.ellipse(0,1,r,r*.88,0,0,Math.PI*2);fill(c,'#91501b');c.shadowBlur=0;
    c.beginPath();c.ellipse(0,-1,r,r*.86,0,0,Math.PI*2);
    const g=c.createLinearGradient(-r,-r,r,r);g.addColorStop(0,'#ffe8a0');g.addColorStop(.45,'#f5c34d');g.addColorStop(1,'#c27920');fill(c,g);stroke(c,'#ffda76',.9);
    c.beginPath();c.ellipse(0,-1,r*.72,r*.62,0,0,Math.PI*2);stroke(c,'#ac6b27',.9);
    c.font='bold '+Math.round(r*1.1)+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#9c5a1b';c.fillText('M',0,0);c.restore();
}
function drop(c:CanvasRenderingContext2D,x:number,y:number,r:number){
    c.beginPath();c.moveTo(x,y-r);c.bezierCurveTo(x-r*.4,y-r*.3,x-r,y,x-r,y+r*.35);c.bezierCurveTo(x-r,y+r*1.25,x+r,y+r*1.25,x+r,y+r*.35);c.bezierCurveTo(x+r,y,x+r*.4,y-r*.3,x,y-r);
    const g=c.createLinearGradient(x-r,y-r,x+r,y+r);g.addColorStop(0,'#c0f4fc');g.addColorStop(.5,'#3fb9d8');g.addColorStop(1,'#195e9c');fill(c,g);stroke(c,'#8ce3ed',.8);
}
function route(c:CanvasRenderingContext2D,points:readonly Point[]){c.beginPath();points.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));}
function along(points:readonly Point[],t:number):Point{
    const spans=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1]));
    let d=spans.reduce((a,b)=>a+b,0)*Math.max(0,Math.min(1,t));
    for(let i=0;i<spans.length;i++){if(d<=spans[i]||i===spans.length-1){const k=spans[i]?d/spans[i]:0;return [points[i][0]+(points[i+1][0]-points[i][0])*k,points[i][1]+(points[i+1][1]-points[i][1])*k];}d-=spans[i];}
    return points[points.length-1];
}
function el<K extends keyof HTMLElementTagNameMap>(parent:HTMLElement,tag:K,cls='',label=''):HTMLElementTagNameMap[K]{const e=document.createElement(tag);if(cls)e.className=cls;if(label)e.textContent=label;parent.append(e);return e;}
export function openTreasureDialog(opt:Options):TreasureDialog {
    const room=treasurePuzzle(opt.level);if(!room)throw Error('Unknown treasure chamber');const puzzle=room;
    const dialog=document.createElement('dialog');dialog.className='makar-mini-treasure';dialog.setAttribute('aria-label','Тайник Атлантиды');
    let closed=false,raf=0,boardState=startTreasure(puzzle),animating=false,settled=false;
    let paintState=boardState;
    const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true;
    const heading=el(dialog,'header','mini-title');el(heading,'span','mini-title-text','Тайник Атлантиды');
    const badge=el(heading,'span','mini-value','+ '+puzzle.reward+' M');
    const note=el(dialog,'p','mini-note',opt.preview?'Тест: награда не меняет баланс':'Небольшая загадка за дополнительные монеты');
    const section=el(dialog,'section','mini-board-wrap');
    const canvas=el(section,'canvas','mini-board');canvas.width=W*2;canvas.height=H*2;canvas.setAttribute('aria-hidden','true');
    const context=canvas.getContext('2d');if(!context)throw Error('Treasure canvas unavailable');const c=context;c.scale(2,2);
    const pins=new Map<string,HTMLButtonElement>();
    const buttons=el(dialog,'footer','mini-actions');
    const retry=el(buttons,'button','mini-alt','Заново'),next=el(buttons,'button','mini-main','Открыть тайник'),skip=el(buttons,'button','mini-skip','Пропустить');
    let playing=false;
    const redraw=(moving?:{transfer:Transfer;progress:number},sliding?:string)=>{
        c.clearRect(0,0,W,H);
        band(c,2,2,W-4,H-4,20,'#487785','#234e65');
        rounded(c,6,6,W-12,H-12,17);stroke(c,'#83b5bd',1.3);
        c.save();c.globalAlpha=.16;c.strokeStyle='#9bbdc1';c.lineWidth=.7;
        for(let y=15;y<H;y+=29){c.beginPath();c.moveTo(10,y);c.lineTo(W-10,y);c.stroke();for(let x=30+(y%2)*15;x<W-15;x+=54){c.beginPath();c.moveTo(x,y);c.lineTo(x,y+29);c.stroke();}}c.restore();
        // Carved channels: stone rim, golden inset, cool translucent interior.
        c.lineJoin='round';c.lineCap='round';
        for(const gate of puzzle.gates){route(c,gate.path);stroke(c,'#102d3b',39);stroke(c,'#b8a078',34);stroke(c,'#576e77',29);stroke(c,'#183d52',25);stroke(c,'#275a69',19);}
        for(const chamber of puzzle.chambers){
            const [x,y]=chamber.p;
            if(chamber.kind==='chest'){
                band(c,x-44,y-17,88,38,10,'#d3a04d','#8b4b28');rounded(c,x-44,y-17,88,38,10);stroke(c,'#f4d392',2);
                band(c,x-40,y-26,80,22,8,'#f3c77a','#a96b2d');rounded(c,x-40,y-26,80,22,8);stroke(c,'#8b5728',1.2);
                band(c,x-10,y-15,20,25,3,'#ffe7a0','#c88432');c.fillStyle='#72502d';c.fillRect(x-2,y-7,4,8);
            }else if(chamber.kind==='drain'){
                band(c,x-26,y-17,52,34,13,'#384b56','#142f42');rounded(c,x-26,y-17,52,34,13);stroke(c,'#bdc9ac',2);
                for(let j=-14;j<=14;j+=7){c.beginPath();c.moveTo(x+j,y-8);c.lineTo(x+j,y+8);stroke(c,'#89a8a9',2);}
            }else{
                const r=chamber.kind==='junction'?32:chamber.kind==='gold'&&chamber.count===7?27:38;
                c.beginPath();c.arc(x,y,r+5,0,Math.PI*2);fill(c,'#172f40');stroke(c,'#cfb37c',3);
                c.beginPath();c.arc(x,y,r,0,Math.PI*2);
                const g=c.createRadialGradient(x-9,y-14,4,x,y,r);g.addColorStop(0,'#4c8993');g.addColorStop(1,'#183b53');fill(c,g);stroke(c,'#88a9a6',1.2);
            }
            const goneGold=moving?.transfer.gate.from===chamber.id&&moving.transfer.kind==='gold'?moving.transfer.count:0;
            const goneWater=moving?.transfer.gate.from===chamber.id&&moving.transfer.kind==='water'?moving.transfer.count:0;
            const gold=Math.max(0,(paintState.gold[chamber.id]||0)-goneGold),water=Math.max(0,(paintState.water[chamber.id]||0)-goneWater);
            if(chamber.kind!=='drain'){
                for(let i=0;i<Math.min(15,gold);i++)coin(c,x+((i%5)-2)*10+(Math.floor(i/5)%2)*2,y+7-Math.floor(i/5)*11,6.7,(i%3-1)*.16);
                for(let i=0;i<Math.min(3,water);i++)drop(c,x+(i-1)*13,y-3+(i%2)*8,7);
            }
        }
        // Brushed bronze sliding bolts, all readable and finger-sized via overlay.
        for(const gate of puzzle.gates){
            if(boardState.open.includes(gate.id)&&gate.id!==sliding)continue;
            const [x,y]=gate.handle;
            c.save();c.translate(x,y);if(gate.id===sliding)c.translate(20,0);
            band(c,-22,-5,43,10,5,'#ffe6a4','#be8137');rounded(c,-22,-5,43,10,5);stroke(c,'#875426',1);
            c.beginPath();c.arc(23,0,10,0,Math.PI*2);fill(c,'#d39b49');stroke(c,'#ffda87',2);c.beginPath();c.arc(23,0,4.3,0,Math.PI*2);fill(c,'#244c5f');c.restore();
        }
        if(moving){
            const {transfer:t,progress:p}=moving;
            for(let j=0;j<t.count;j++){
                const a=Math.max(0,Math.min(1,p*1.45-j*.035)),[x,y]=along(t.gate.path,a);
                if(t.kind==='gold')coin(c,x+Math.sin(j*2.4)*4,y,6.7,j*.2+a*4);else drop(c,x+(j-1)*4,y,6);
            }
        }
    };
    function updatePins(){
        for(const [id,b] of pins){b.hidden=boardState.open.includes(id);b.disabled=!playing||animating||boardState.status!=='playing';}
    }
    function reset(){
        cancelAnimationFrame(raf);animating=false;boardState=startTreasure(puzzle);paintState=boardState;settled=false;
        note.textContent='Сначала отведи воду, затем собери все монеты';
        next.hidden=true;retry.hidden=false;skip.hidden=false;updatePins();redraw();
    }
    function finish(){
        if(closed)return;
        if(!settled){
            let delta:number|undefined;try{delta=opt.preview?puzzle.reward:opt.claim(boardState.open);}catch{/* The optional visual reward must remain recoverable. */}
            if(delta===undefined){note.textContent='Не удалось сохранить награду. Попробуй ещё раз.';next.textContent='Повторить начисление';next.hidden=false;retry.hidden=true;return;}
            settled=true;badge.textContent='+'+delta+' M';note.textContent=opt.preview?'Тест пройден · +'+delta+' монет (без начисления)':delta>0?'Получено '+delta+' монет!':'Тайник открыт!';
        }
        retry.hidden=true;skip.hidden=true;next.textContent='Продолжить';next.hidden=false;updatePins();
    }
    function playTransfer(t:Transfer,done:()=>void){
        const started=performance.now();
        const frame=(now:number)=>{
            if(closed)return;
            const p=reduce?1:Math.min(1,(now-started)/500);
            redraw({transfer:t,progress:p});
            if(p<1)raf=requestAnimationFrame(frame);else{
                paintState={...paintState,gold:{...paintState.gold},water:{...paintState.water}};
                paintState[t.kind][t.gate.from]-=t.count;paintState[t.kind][t.gate.to]+=t.count;done();
            }
        };raf=requestAnimationFrame(frame);
    }
    function pull(id:string){
        if(closed||animating||!playing||boardState.status!=='playing')return;
        const prev=boardState,step=pullTreasure(puzzle,boardState,id);if(step.state===boardState)return;
        boardState=step.state;paintState=prev;animating=true;updatePins();
        let index=0;
        function advance(){
            if(closed)return;
            if(index<step.transfers.length){playTransfer(step.transfers[index++],advance);return;}
            paintState=boardState;animating=false;redraw();updatePins();
            if(boardState.status==='won')finish();
            else if(boardState.status==='lost'){note.textContent='Монеты под угрозой. Попробуй другой порядок!';retry.hidden=false;}
            else note.textContent='В сундуке: '+boardState.gold.chest+' / '+puzzle.reward;
        }
        redraw(undefined,id);advance();
    }
    for(const gate of puzzle.gates){
        const b=el(section,'button','mini-pull');b.type='button';b.setAttribute('aria-label',gate.label);b.title=gate.label;
        b.style.left=(gate.handle[0]+8)/W*100+'%';b.style.top=gate.handle[1]/H*100+'%';b.onclick=()=>pull(gate.id);pins.set(gate.id,b);
    }
    function close(continueFlow:boolean){
        if(closed)return;closed=true;cancelAnimationFrame(raf);dialog.removeEventListener('cancel',cancel);
        try{dialog.close();}catch{/* Detached dialog cleanup is harmless. */}dialog.remove();if(continueFlow)opt.complete();
    }
    function cancel(event:Event){event.preventDefault();close(true);}
    dialog.addEventListener('cancel',cancel);
    retry.onclick=()=>{if(!animating&&!settled)reset();};
    next.onclick=()=>{if(!playing){playing=true;reset();}else if(settled)close(true);else if(boardState.status==='won')finish();};
    skip.onclick=()=>close(true);retry.hidden=true;updatePins();redraw();
    document.body.append(dialog);
    try{dialog.showModal();}catch(error){close(false);throw error;}
    return {cancel:()=>close(false)};
}
