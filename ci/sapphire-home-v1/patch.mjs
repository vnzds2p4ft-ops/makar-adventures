import assert from 'node:assert/strict';
export function replaceOne(s, old, next, label=String(old).slice(0,90)){
 const n=s.split(old).length-1;assert.equal(n,1,'Sapphire Home: '+label);return s.replace(old,next);
}
export function patchRuntime(s){
 const r=(a,b,label)=>{s=replaceOne(s,a,b,label);};
 r('homePuzzleGeometry,homeVisualOpen,','homePuzzleGeometry,homeActiveCells,homeVisualOpen,');
 const start=s.indexOf('function paintHudRim('),end=s.indexOf('// The supplied portrait series',start);
 assert(start>=0&&end>start);
 s=s.slice(0,start)+`// SAPPHIRE_HOME_V1: shared satin cobalt enamel, full-depth bevel.
function paintHudRim(c,b,radius,u,blue=false){
 const [x,y,w,h]=b,edge=u*(blue?(w<u*.1?.009:.014):.013);
 const fill=(i,stops)=>{
  round(c,[x+i,y+i,w-2*i,h-2*i],Math.max(1,radius-i));
  const g=c.createLinearGradient(x,y+i,x,y+h-i);
  for(const [p,color] of stops)g.addColorStop(p,color);
  c.fillStyle=g;c.fill();
 };
 c.save();
 c.shadowColor='rgba(9,24,51,.50)';c.shadowBlur=u*.012;c.shadowOffsetY=u*.006;
 fill(0,[[0,'#294d86'],[.38,'#1d3c70'],[1,'#102748']]);
 c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0;
 fill(edge*.18,[[0,'#9ec9f2'],[.16,'#6799d6'],[.42,'#477ebc'],[.82,'#28578f'],[1,'#517fbd']]);
 fill(edge*.74,[[0,'#173663'],[.52,'#234e86'],[1,'#77a7dc']]);
 fill(edge,blue?[[0,'#508bc9'],[.48,'#356cb0'],[1,'#254e89']]:
 [[0,'#4179b8'],[.4,'#3265a4'],[1,'#204780']]);
 c.restore();
}
`+s.slice(end);
 s=s.replaceAll('#65b7ca','#72b5e6').replaceAll('#254e5f','#1e4176').replaceAll('#88b8b9','#87b4e7').replaceAll('rgba(35,86,95,.36)','rgba(12,42,85,.42)').replaceAll('rgba(181,217,211,.38)','rgba(174,207,251,.42)');
 // Coins keep their identity; the UI's previously golden level decoration is cool ivory/blue.
 s=s.replaceAll('#fff0a5','#e6f1ff').replaceAll('#f3c35d','#a0c5ef').replaceAll('#d49432','#5e8bc7').replaceAll('#805728','#294c83');
 r("c.fillStyle=selected?'#ffe0a0':'#e9e6cf';","c.fillStyle=selected?'#ffffff':'#e8f2ff';");
 r('const cosmeticFrameIds=',`export function homeDestination(view,next){
 if(next!=='home'&&next!=='puzzle'&&next!=='island')return view;
 return next===view?'home':next;
}
export function homeSceneLayers(view){
 return {puzzle:view==='puzzle',foreground:view==='home',actions:view==='home',island:view==='island'};
}
export function puzzleProgress(chapter,regions){
 const total=homeActiveCells(chapter).length;
 return {total,collected:homeVisualOpen(chapter,regions||[]).size-(HOME_VISUAL_TOTAL-total)};
}
export function pageButtonBoxes(l){
 const [x,y,w,h]=l.toggle,side=Math.min(w*.33,h*.91);
 return [0,1].map(i=>[x+w*(i===0?.25:.75)-side/2,y+(h-side)/2,side,side]);
}
function puzzleSummaryBox(l){return [l.x+l.u*.29,l.barY-l.u*.145,l.u*.42,l.u*.102];}
function paintPageButtons(c,l,state,view){
 const boxes=pageButtonBoxes(l);
 ['puzzle','island'].forEach((kind,i)=>{
  const b=boxes[i],active=view===kind;
  press(c,state,kind==='puzzle'?'puzzleView':'islandView',b,()=>{
   paintHudRim(c,b,b[2]*.29,l.u,true);
   const icon=inset(b,.26,.26,.48,.48);
   if(!active){paintSwitchGlyph(c,kind,icon,false);return;}
   c.save();c.strokeStyle='#edf5ff';c.lineWidth=icon[2]*.15;c.lineCap='round';c.lineJoin='round';
   const [x,y,w,h]=icon;c.beginPath();c.moveTo(x+w*.80,y+h*.5);c.lineTo(x+w*.18,y+h*.5);
   c.lineTo(x+w*.48,y+h*.20);c.moveTo(x+w*.18,y+h*.50);c.lineTo(x+w*.48,y+h*.80);c.stroke();c.restore();
  });
 });
}
function paintPuzzleSummary(c,l,state){
 const b=puzzleSummaryBox(l),{collected,total}=puzzleProgress(state.chapter,state.regions);
 paintHudRim(c,b,b[3]*.38,l.u,true);
 ink(c,'Пазлы  '+collected+'/'+total,b[0]+b[2]/2,b[1]+b[3]/2,l.u*.032,b[2]*.85);
}
const cosmeticFrameIds=`);
 r(' if(Number.isFinite(slide))paintHomeSwitch(c,l.toggle,view,slide);else paintHomeSwitch(c,l.toggle,view);',' paintPageButtons(c,l,state,view);');
 r("let view='puzzle',","let view='home',");
 r('   paintHomePuzzle(ctx,l,state,bg);','   if(view===\'puzzle\')paintHomePuzzle(ctx,l,state,bg);');
 r("   draw(ctx,assets['scenes/'+world+'-foreground'],l.sceneFrame);","   if(view==='home')draw(ctx,assets['scenes/'+world+'-foreground'],l.sceneFrame);");
 r("   if(view!=='island'){const surface='sapphire';paintAction","   if(view==='home'){const surface='sapphire';paintAction");
 r('   paintDock(ctx,assets,l,state,externalDock);',"   if(view==='puzzle')paintPuzzleSummary(ctx,l,state);\n   paintDock(ctx,assets,l,state,externalDock);");
 const viewStart=s.indexOf('  setView(next){'),viewEnd=s.indexOf('  homeLifeSpec(){',viewStart);assert(viewStart>=0&&viewEnd>viewStart);
 s=s.slice(0,viewStart)+`  setView(next){
   const target=homeDestination(view,next);
   if(target===view)return false;
   switchMotion=null;view=target;if(view==='island')island.enter();else island.leave();dirty=true;return redraw();
  },
  isIslandActive(){return view==='island';},
  isMainActive(){return view==='home';},
`+s.slice(viewEnd);
 r("state.showDock===false||view!=='puzzle'","state.showDock===false||view!=='home'");
 // The old animated switch is no longer used. Avoid allocating a canvas on each page tap.
 const animStart=s.indexOf('  animate(_now,enabled){'),animEnd=s.indexOf('  bannerFrame(',animStart);assert(animStart>=0&&animEnd>animStart);
 s=s.slice(0,animStart)+`  animate(_now,enabled){
   if(view==='island'&&island.tick())dirty=true;
   return dirty?redraw():false;
  },
`+s.slice(animEnd);
 r("     m.globalCompositeOperation='destination-out';draw(m,assets['scenes/'+world+'-foreground'],l.sceneFrame);\n     for(const box of [l.hud,l.avatar,l.levelBadge,l.banner,l.gear,l.toggle,l.tasks,l.events,l.play,l.bar,l.lens])if(box)m.fillRect(...box);",
 "     m.globalCompositeOperation='destination-out';\n     for(const box of [l.hud,l.avatar,l.levelBadge,l.banner,l.gear,l.toggle,l.bar,l.lens,puzzleSummaryBox(l)])if(box)m.fillRect(...box);");
 // Fallback canvas dock matches DOM dock. The rail is never tinted by active selection.
 s=s.replaceAll('#416b82','#2c5089').replaceAll('#32576d','#19345f').replaceAll("['#a0c0d0','#81a9bb','#6e96ad','#507b94','#31566e','#24485d']","['#b4d1f1','#8eb7e6','#6898d0','#4d77b1','#2f528b','#193762']");
 r("face.addColorStop(0,selected?'#639e98':'#49738a');face.addColorStop(.34,selected?'#538f88':'#3d667f');face.addColorStop(1,selected?'#3b7979':'#2e5268');","face.addColorStop(0,selected?'#548fcd':'#3e6da9');face.addColorStop(.34,selected?'#407cbe':'#315993');face.addColorStop(1,selected?'#2c5593':'#203e72');");
 s=s.replaceAll("c.strokeStyle='#254b60'","c.strokeStyle='#193761'");
 return s;
}
export function patchHome(s){
 const r=(a,b,label)=>{s=replaceOne(s,a,b,label);};
 r("setView?: (view: 'puzzle' | 'island') => boolean;","setView?: (view: 'home' | 'puzzle' | 'island') => boolean;\n    isMainActive?: () => boolean;");
 r('home-v3/runtime.mjs?v=34','home-v3/runtime.mjs?v=35');
 const hitMode=/\b(\w+)\.eventMode\s*=\s*this\.runtime\.isIslandActive\?\.\(\)\s*\?\s*'none'\s*:\s*'static';/g;
 assert.equal([...s.matchAll(hitMode)].length,1,'Sapphire Home: hidden action hit mode');
 s=s.replace(hitMode,(_,node)=>node+".eventMode = (this.runtime.isMainActive?.() ?? !this.runtime.isIslandActive?.()) ? 'static' : 'none';");
 r("node.eventMode = island ? 'none' : 'static';","node.eventMode = (this.runtime.isMainActive?.() ?? !island) ? 'static' : 'none';");
 r('    private syncIslandInputMode() {',`    public returnToHome() {
        if (this.runtime.isMainActive?.() === false && this.runtime.setView?.('home')) {
            this.texture.source.update();
        }
        this.syncIslandInputMode();
    }
    private syncIslandInputMode() {`);
 return s;
}
export function patchScreen(s){
 s=replaceOne(s,'if (this.selected === i) return i === 2 || !!this.categoryDialog(i)?.open;',`if (this.selected === i) {
            if (i === 2 && this.referenceHome instanceof AdventureCraftedHome &&
                !navigation.currentPopup && !document.querySelector('dialog[open]:not(.makar-category), .ac-profile-root'))
                this.referenceHome.returnToHome?.();
            return i === 2 || !!this.categoryDialog(i)?.open;
        }`);
 return replaceOne(s,'            this.selectTab(i);\n            dock.setActive(i);',`            this.selectTab(i);
            if (i === 2 && this.referenceHome instanceof AdventureCraftedHome)
                this.referenceHome.returnToHome?.();
            dock.setActive(i);`);
}
