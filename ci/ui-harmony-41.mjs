import fs from 'node:fs';
import path from 'node:path';
const base=path.resolve(process.argv[2]||'puzzling-potions'), here=path.dirname(new URL(import.meta.url).pathname), marker='AUTHOR_UI_HARMONY_41';
function edit(p,fn){const f=path.join(base,p),s=fs.readFileSync(f,'utf8');if(!s.includes(marker)){const t=fn(s);if(t===s)throw Error('No change '+p);fs.writeFileSync(f,t+'\n/* '+marker+' */\n');}}
function replace(s,a,b){if(s.split(a).length!==2)throw Error('UI41 anchor not unique: '+a.slice(0,120));return s.replace(a,()=>b);}
const art=path.join(base,'public/author-ui-harmony');fs.mkdirSync(art,{recursive:true});
for(const n of ['parchment-41.webp','treasure-41.webp'])fs.copyFileSync(path.join(here,'ui41-art',n),path.join(art,n));
// Give the new CSS ownership of the category surfaces, independently of older
// stylesheet load order. Each surface explicitly opts in; no gameplay selector.
const css=fs.readFileSync(path.join(here,'ui41-visual.css'),'utf8');
edit('public/golden-home-polish.css',s=>s+'\n'+css);
edit('public/author-map-v1/map.css',s=>s+fs.readFileSync(path.join(here,'ui41-map.css'),'utf8'));
edit('public/shared-dock.js',s=>replace(s,"nav.id='makar-shared-dock';","nav.id='makar-shared-dock';nav.classList.add('harmony41-dock');"));
edit('src/utils/socialAccount.ts',s=>{
 s=replace(s,"d.classList.add('makar-category','premium-rating');","d.classList.add('makar-category','premium-rating','harmony41');");
 s=replace(s,"d.classList.add('makar-category','premium-team');","d.classList.add('makar-category','premium-team','harmony41');");
 s=replace(s,"const info=el(d,'section','team-info');","const teamScene=el(d,'div','harmony41-team-scene');teamScene.setAttribute('aria-hidden','true');const info=el(d,'section','team-info');");
 s=replace(s,"dialog.append(wallet);","dialog.append(wallet);const avatar=document.createElement('span');avatar.className='harmony41-avatar';avatar.setAttribute('aria-hidden','true');wallet.append(avatar);");
 // Keep existing server-controlled tabs, scope/modes and scores intact. An
 // empty podium shows structure without inventing players or scores.
 s=replace(s,"const empty=(title:string,description:string)=>{const card=el(body,'section','rating-empty');",`const empty=(title:string,description:string)=>{
        if((section==='campaign'||section==='players')&&!body.querySelector('.harmony-podium')){
           const podium=el(body,'div','harmony-podium harmony41-podium-empty');podium.setAttribute('aria-label','Места пока не присвоены');
           for(const rank of [2,1,3]){const seat=el(podium,'div','rating-row rank-'+rank);el(seat,'span','rating-avatar','—');el(seat,'strong','rating-place',String(rank));}
        }
        const card=el(body,'section','rating-empty');`);

 return s;
});
edit('src/ui/PremiumShop.ts',s=>{
 s=replace(s,"d.className='makar-category premium-shop';","d.className='makar-category premium-shop harmony41';");
 s=replace(s,"d.insertBefore(wallet,header);","d.insertBefore(wallet,header);el('span','harmony41-avatar',wallet).setAttribute('aria-hidden','true');");
 s=replace(s,"const p=el('div','shop-resource',wallet);","const p=el('div','shop-resource',wallet);p.dataset.resource=name;");
 s=replace(s,"'Все жизни восстановлены';}","'Все жизни восстановлены';lifeNote.textContent+=' · ★ '+stars;}");
 s=replace(s,"const {info}=card(name,art);el('p','shop-muted',info,'Будущее предложение');","const {info,row}=card(name,art);row.classList.add('harmony41-pack');el('p','shop-muted',info,'Будущее предложение');");
 return s;
});
edit('src/ui/AtlantisLiveHome.ts',s=>{
 s=replace(s,"case 'treasure':openHomeActivity('tasks');break;","case 'treasure':this.actions.gallery();break;");
 s=replace(s,"const targets={coins:pos(163,199),crystals:pos(490,199),lives:pos(339,199),stars:pos(73,199)};",`const targetFor=(name:string,fallbackX:number)=>{
      const hit=this.game.hitBoxes().find(v=>v.name===name);
      if(!hit)return pos(fallbackX,199);
      const [x,y,bw,bh]=hit.box;
      return {x:left+(x+Math.min(35,bw/2))*scale*sx,y:top+(y+bh/2)*scale*sy};
    };
    const targets={coins:targetFor('coins',163),crystals:targetFor('gems',490),lives:targetFor('lives',339),stars:targetFor('avatar',73)};`);
 s=replace(s,"boxes.push({name:'gallery',box:[172,241+geometry.topShift,365,109]});","if(!boxes.some(hit=>hit.name==='gallery'))boxes.push({name:'gallery',box:[172,241+geometry.topShift,365,109]});");
 return s;
});
edit('public/atlantis-j-review/atlantis-home.mjs',s=>{
 // The reference painter uses a single layout function for artwork and touch
 // regions, independent of the old scene scaling. Legacy offline review retains its existing canvas.
 s=replace(s,'export async function createAtlantisHome(', `export function harmony41Layout(geo){
   const h=geo.logicalHeight, s=geo.scale;
   const top=Math.max(24,(geo.insets.top||0)/s+8);
   const dock=Math.min(0.18*geo.width,90,0.18*geo.height)/s;
   const end=h-dock-30, playH=91, gap=17;
   const quickH=100, playY=end-playH, quickY=playY-gap-quickH;
   const hudY=top, titleY=top+91, progressY=titleY+67;
   const heroBottom=quickY-14, heroTop=progressY+52;
   const heroSize=Math.min(650,Math.max(204,heroBottom-heroTop));
   return {top, titleY, progressY, hero:[(W-heroSize)/2,heroBottom-heroSize,heroSize,heroSize],ledge:[0,heroBottom-49,W,80],
    gallery:{name:'gallery',box:[125,titleY,459,110]},
    hud:[{name:'avatar',box:[12,hudY,72,72]},{name:'coins',box:[91,hudY+8,193,56]},{name:'lives',box:[290,hudY+8,144,56]},{name:'gems',box:[440,hudY+8,186,56]},{name:'settings',box:[636,hudY+8,60,58]}],
    actions:[...['tasks','treasure','tournament','events'].map((name,i)=>({name,box:[28+i*165,quickY,158,quickH]})),{name:'play',box:[83,playY,543,playH]}]};
 }
 export async function createAtlantisHome(`);
 s=replace(s,'if(harmonyHero)await Promise.all(manifest.main.filter','if(externalDock)await Promise.all(manifest.main.filter');
 s=replace(s,'const harmonyChest=harmonyHero?','const harmonyChest=externalDock?');
 s=replace(s,'if(harmonyHero)ctx.drawImage(harmonyHero,88,440,533,533);','// Harmony 4.1: hero is drawn in absolute screen geometry at the stone landing below.');
 s=replace(s,' function drawHarmonyActions(c,shift,variant){',` function drawHarmony41Hud(c,lay,d){
   const {top,titleY,progressY}=lay,names=Object.fromEntries(d.slots.map(([id,v])=>[id,v]));
   function fitTop(name,x,y,w,h){const e=manifest.top.find(e=>assetKey(e.asset).endsWith('/'+name+'.png'));if(e&&images.has(e.asset))drawEntry(c,{...e,x,y,width:w,height:h});}
   harmonyPanel(c,6,top+6,697,62,31,'#86512b','#482810','#e6bc69');
   fitTop('J1_A09_avatar_portrait',20,top+8,56,56);fitTop('A06_avatar_frame',11,top,73,73);
   for(const [name,icon,x,y,w,h] of [['coins','J1_A10_coin_M',91,top+8,193,56],['lives','J1_A11_heart_empty',290,top+8,144,56],['gems','J1_A12_purple_diamond',440,top+8,186,56]]){
     harmonyPanel(c,x,y+3,w,h-6,22,'#6d421e','#45230e','#b58b47');
     fitTop(icon,x+9,y+7,42,42);harmonyCaption(c,names[name],x+54+(w-65)/2,y+h/2,w-67,27,'#fff4d8');
   }
   fitTop('A07_settings_base',637,top+9,55,55);fitTop('A08_settings_gear',652,top+24,25,25);
   // Parchment ribbon: shallow folded ends and warm shadow, not an opaque rectangular card.
   c.save();c.fillStyle='#c79755';c.beginPath();c.moveTo(120,titleY+9);c.lineTo(98,titleY+28);c.lineTo(113,titleY+47);c.lineTo(164,titleY+45);c.lineTo(164,titleY+9);c.closePath();c.fill();
   c.beginPath();c.moveTo(589,titleY+9);c.lineTo(611,titleY+28);c.lineTo(596,titleY+47);c.lineTo(545,titleY+45);c.lineTo(545,titleY+9);c.closePath();c.fill();c.restore();
   harmonyPanel(c,133,titleY,443,62,12,'#fff0cf','#e9bd7a','#b78540');
   harmonyCaption(c,names.world,354,titleY+31,408,35,'#563018');
   harmonyPanel(c,163,progressY,383,43,21,'#785029','#43220d','#e7bc66');fitTop('B05_progress_gold_star',170,progressY+4,35,35);
   harmonyPanel(c,210,progressY+11,236,21,10,'#4a260d','#2c180c','#684419');
   if(d.progress>0)harmonyPanel(c,212,progressY+12,232*d.progress/d.pmax,19,9,'#b0e353','#489717','#82b82c');
   harmonyCaption(c,names.progress,495,progressY+22,83,23,'#fff4d8');
 }
 function drawHarmony41Actions(c,lay,variant){
   const names=Object.fromEntries(labels(state).slots.map(([id,v])=>[id,v]));
   const suffix={tasks:'F01_tasks_parchment.png',tournament:'F02_tournament_trophy.png',events:'F03_events_balloon.png'};
   const treasure=({en:'Treasures',uk:'Скарби',ua:'Скарби'})[state.lang]||'Сокровища';
   for(const {name,box:[x,y,w,h]} of lay.actions){
     if(name==='play'){
       const colors=[['#27b9a2','#086c66'],['#f0c96a','#b67a19'],['#f0a85c','#a94e21']][variant];
       harmonyPanel(c,x-3,y+4,w+6,h,43,'#80501c','#4e2b10','#ad782d');
       harmonyPanel(c,x,y,w,h,43,'#fde5a3','#bf8529','#f7d77c');
       harmonyPanel(c,x+7,y+7,w-14,h-14,36,...colors,'#a86f26');
       harmonyCaption(c,'▶  '+names.play,x+w/2,y+h/2,w-45,40,'#fff4d6');continue;
     }
     // The historic button-base textures contain their old icon baked in.
     // Draw one tactile rim and one separate sprite to avoid a double icon.
     harmonyPanel(c,x,y+3,w,h,18,'#8b5728','#4e2a10','#a17136');
     harmonyPanel(c,x,y,w,h,18,'#f1ce82','#b7782b','#f8dd99');
     harmonyPanel(c,x+5,y+5,w-10,h-10,14,'#8e5428','#4e2b15','#96612d');
     if(name==='treasure'&&harmonyChest){const ratio=harmonyChest.width/harmonyChest.height,iw=Math.min(83,60*ratio),ih=iw/ratio;c.drawImage(harmonyChest,x+(w-iw)/2,y+4+(60-ih)/2,iw,ih);}
     else if(suffix[name]){const e=manifest.main.find(e=>assetKey(e.asset).endsWith('/'+suffix[name]));if(e&&images.has(e.asset)){const ratio=e.width/Math.max(1,e.height),a=Math.min(61,76/ratio),b=a*ratio;drawEntry(c,{...e,x:x+(w-b)/2,y:y+4,width:b,height:a});}else harmonyCaption(c,({tasks:'▤',tournament:'★',events:'◆'})[name],x+w/2,y+31,60,40,'#ffce67');}
     else harmonyCaption(c,'★',x+w/2,y+31,60,40,'#ffce67');
     harmonyCaption(c,name==='treasure'?treasure:names[name],x+w/2,y+79,w-10,21,'#fff0ce');
   }
 }
 function drawHarmonyActions(c,shift,variant){`);
 s=replace(s,'for(const e of manifest.top){if(assetKey(e.asset).endsWith',`const lay41=externalDock?harmony41Layout(geo):null;
 if(lay41&&harmonyHero){
   const [hx,hy,hw,hh]=lay41.hero,[lx,ly,lw,lh]=lay41.ledge;
   // Ground the figure on the broad foreground landing, in contact with the actual scene.
   contactShade(W/2,ly+lh-8,W*.48,19,.36,'12,51,48');
   if(platformEntry&&images.has(platformEntry.asset))drawEntry(ctx,{...platformEntry,x:lx,y:ly,width:lw,height:lh});
   ctx.drawImage(harmonyHero,hx,hy,hw,hh);
 }
 if(!lay41)for(const e of manifest.top){if(assetKey(e.asset).endsWith`);
 s=replace(s,'if(progressWidth>0){ctx.save();','if(!lay41&&progressWidth>0){ctx.save();');
 s=replace(s,'ctx.save();ctx.translate(W*(1-sceneScale)/2,345*(1-sceneScale));ctx.scale(sceneScale,sceneScale);if(harmonyHero){drawHarmonyActions(ctx,mainShift,variant);}else for(const e of manifest.main)',`if(lay41){drawHarmony41Hud(ctx,lay41,d);drawHarmony41Actions(ctx,lay41,variant);}
 ctx.save();ctx.translate(W*(1-sceneScale)/2,345*(1-sceneScale));ctx.scale(sceneScale,sceneScale);if(!lay41)for(const e of manifest.main)`);
 s=replace(s,"if(harmonyHero&&filter('tasks'))continue;","if(lay41&&(filter('tasks')||filter('coins')))continue;");
 s=replace(s,"const safeBottom=h-clamp((last.insets.bottom||0)/last.scale,0,h/5);","const safeBottom=h-clamp((last.insets.bottom||0)/last.scale,0,h/5);if(externalDock){const lay=harmony41Layout(last);return [...lay.hud,lay.gallery,...lay.actions];}");
 // Kill the obsolete arch shadow for this new composition, but keep the original fallback.
 s=replace(s,'ctx.drawImage(archShadow.canvas,0,0);','if(!externalDock)ctx.drawImage(archShadow.canvas,0,0);');
 return s;
});
// Retain existing strict runtime test and test the new screen-specific geometry on all sizes.
edit('scripts/ui-harmony-40-regression.mjs',s=>{
 s=replace(s,"let failIcon=false;","let failIcon=false,failHero=false;");
 s=replace(s,"if(failIcon&&this.url.includes('F01_tasks_parchment'))","if((failIcon&&this.url.includes('F01_tasks_parchment'))||(failHero&&this.url.includes('makar-buddy.webp')))");
 s=replace(s,"for(const missing of [false,true]){\n   failIcon=missing;","for(const missing of [null,'icon','hero']){\n   failIcon=missing==='icon';failHero=missing==='hero';");
 s=replace(s,"assert.ok(home.hitBoxes().some(h=>h.name==='treasure'),'Harmony layout active');",`assert.ok(home.hitBoxes().some(h=>h.name==='treasure'),'Harmony layout active');
   for(const [w,h,top,bottom] of [[320,568,20,0],[375,667,20,0],[390,844,47,34],[430,932,59,34],[414,736,20,0]]){
     const g=home.resize(w,h,{top,bottom}),hits=home.hitBoxes();assert.equal(hits.length,11);
     for(const {box:[x,y,bw,bh]} of hits){assert.ok(x>=0&&x+bw<=709&&y*g.scale>=top&&(y+bh)*g.scale<=h-Math.min(.18*w,90,.18*h));}
   }`);
 return s;
});
// The prior diagnostic HTML is a public review-only surface, not game logic.
// Remove the JS-style marker appended after the closing tag by the prior installer.
const review=path.join(base,'public/atlantis-j-review/index.html');
fs.writeFileSync(review,fs.readFileSync(review,'utf8').replace(/\n\/\* AUTHOR_UI_HARMONY_40 \*\/\n?$/,''));
const test=path.join(base,'scripts/ui-harmony-41-regression.mjs');
fs.writeFileSync(test,`import assert from 'node:assert/strict';
import fs from 'node:fs';
import {geometry,harmony41Layout} from '../public/atlantis-j-review/atlantis-home.mjs';
for(const [w,h,top,bottom] of [[320,568,20,0],[375,667,20,0],[390,844,47,34],[430,932,59,34],[414,736,20,0]]){
 const g=geometry(w,h,{top,bottom}),l=harmony41Layout(g),dock=Math.min(.18*w,90,.18*h);
 const boxes=[...l.hud,l.gallery,...l.actions];assert.equal(new Set(boxes.map(x=>x.name)).size,11);
 for(const {box:[x,y,ww,hh]} of boxes){assert.ok(x>=0&&y*g.scale>=top&&x+ww<=709);assert.ok((y+hh)*g.scale<=h-dock);}
 for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const [x,y,w,h]=boxes[i].box,[X,Y,W,H]=boxes[j].box;assert.ok(x+w<=X||X+W<=x||y+h<=Y||Y+H<=y);}
 assert.ok(l.hero[1]>=l.progressY+42,'hero below world progress');
 assert.ok(l.hero[1]+l.hero[3]<=l.actions[0].box[1]);
 assert.ok(h-dock-(l.actions[4].box[1]+l.actions[4].box[3])*g.scale<22,'no empty water below play');
}
for(const a of ['parchment-41.webp','treasure-41.webp'])assert.equal(fs.readFileSync('public/author-ui-harmony/'+a).subarray(8,12).toString(),'WEBP');
for(const a of ['public/golden-home-polish.css','public/author-map-v1/map.css','public/shared-dock.js','src/utils/socialAccount.ts','src/ui/PremiumShop.ts'])assert.ok(fs.readFileSync(a,'utf8').includes('AUTHOR_UI_HARMONY_41'),a);
console.log('UI Harmony 4.1: all 11 interactive areas fit five phone sizes; art and all category installers present.');
`);
const pkgPath=path.join(base,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath,'utf8'));pkg.scripts['test:ui-harmony-41']='node scripts/ui-harmony-41-regression.mjs';const gate='node scripts/ui-harmony-41-regression.mjs && ';if(!pkg.scripts.prebuild.includes(gate))pkg.scripts.prebuild=gate+pkg.scripts.prebuild;fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');
console.log('UI Harmony 4.1 installed.');

await import('./ui42/ui-harmony-42.mjs');
