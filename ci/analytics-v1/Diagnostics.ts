import { AnalyticsV1 } from '../match3/AnalyticsV1';

/** Explicit developer/tester URL. Normal and QA-level sessions never install diagnostics. */
export function localAnalyticsEnabled(href:string):boolean{
 try {const q=new URL(href).searchParams;return q.get('analytics')==='1'&&!q.has('qaLevel')&&!q.has('qaPlay')}
 catch{return false}
}
export function installLocalAnalytics(store:Storage|undefined):AnalyticsV1|undefined{
 if(!store||typeof window==='undefined'||typeof document==='undefined'||!localAnalyticsEnabled(window.location.href))return undefined;
 const model=new AnalyticsV1(store);
 model.visit();
 const visit=()=>{if(!document.hidden)model.visit()};
 document.addEventListener('visibilitychange',visit);
 // Count only categories/occurrences, never message, URL, stack or underlying data.
 window.addEventListener('error',()=>model.error());
 window.addEventListener('unhandledrejection',()=>model.error());
 const mount=()=>{
  if(document.getElementById('makar-analytics-toggle'))return;
  const badge=document.createElement('button');badge.id='makar-analytics-toggle';badge.type='button';badge.textContent='QA · Analytics';
  Object.assign(badge.style,{position:'fixed',left:'8px',top:'max(8px, env(safe-area-inset-top))',zIndex:'9999',background:'#25223c',color:'#fff',border:'1px solid #a89cde',borderRadius:'8px',padding:'6px 9px',font:'12px sans-serif'});
  badge.onclick=()=>{
   if(document.getElementById('makar-analytics-dialog'))return;
   const dialog=document.createElement('dialog');dialog.id='makar-analytics-dialog';dialog.setAttribute('aria-label','Локальная аналитика');
   Object.assign(dialog.style,{width:'min(90vw, 420px)',maxHeight:'80vh',overflow:'auto',boxSizing:'border-box',border:'1px solid #8275b4',borderRadius:'14px',color:'#242035',background:'#faf8ff',padding:'18px',font:'14px sans-serif'});
   const title=document.createElement('h2');title.textContent='Локальная аналитика';
   const note=document.createElement('p');note.textContent='Только этот браузер и режим analytics=1. Никаких отправок на сервер. Данные не используются для игровой экономики.';
   const output=document.createElement('pre');output.style.whiteSpace='pre-wrap';output.id='makar-analytics-summary';
   const refresh=()=>{const r=model.report();output.textContent=['Попытки: '+r.totals.starts,'Победы: '+r.totals.wins,'Поражения: '+r.totals.losses,'Выходы: '+r.totals.exits,'Технические отмены: '+r.totals.cancelled,'Ошибки сохранения: '+r.storageFailures].join('\n')};
   const button=(id:string,text:string,action:()=>void)=>{const b=document.createElement('button');b.id=id;b.type='button';b.textContent=text;b.onclick=action;Object.assign(b.style,{margin:'4px 4px 4px 0',padding:'8px 10px',border:'1px solid #8176ab',borderRadius:'8px',background:'#e5dff8',color:'#242035'});return b};
   const download=button('makar-analytics-export','Скачать JSON',()=>{
    const blob=new Blob([JSON.stringify(model.report(),null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='makar-analytics-local.json';a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
   });
   const clear=button('makar-analytics-clear','Очистить данные',()=>{if(model.clear())refresh()});
   dialog.addEventListener('close',()=>dialog.remove(),{once:true});
   dialog.append(title,note,output,download,clear,button('makar-analytics-close','Закрыть',()=>dialog.close()));document.body.append(dialog);refresh();dialog.showModal();
  };
  document.body.append(badge);
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
 return model;
}
