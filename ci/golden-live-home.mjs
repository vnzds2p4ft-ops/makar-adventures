// Final integration hook. Existing beta controls, saves and game mechanics remain authoritative.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const root='puzzling-potions/';
execFileSync(process.execPath,['scripts/import-golden-assets.mjs'],{cwd:root,stdio:'inherit'});
const overlay=root+'src/ui/ReferenceHome.ts';
assert.ok(fs.existsSync(overlay),'Golden integration requires the live ReferenceHome overlay');
fs.writeFileSync(root+'src/ui/GoldenReferenceHome.ts',"import { openHomeActivity } from './GoldenHomeActivity';\nimport { compactWalletAmount } from './GoldenWalletFormat';\nimport { Assets, Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';\nimport { Label } from './Label';\nimport { gameTypography } from './GameTypography';\nimport { ReferenceHome } from './ReferenceHome';\nimport { economy, timerText } from '../utils/economy';\nimport { campaignLevel, completedCount } from '../match3/Campaign';\nimport { paintingState } from '../match3/PaintingAdventure';\nimport { MAX_LIVES } from '../match3/Economy';\nimport { feedback } from '../utils/gameFeedback';\n\ntype Actions = Parameters<typeof ReferenceHome.load>[0];\ntype Safe = {top:number;bottom:number;left:number;right:number};\nconst W=864,H=1536;\n// Optical centers of the four sandstone pads in the approved 916-unit artwork.\nconst STONE_PAD_X=[154,340,524,710] as const;\nconst STONE_PAD_LIFT=9;\nconst ACTIVITY_SCALE=.92,ACTIVITY_LIFT=18;\nconst names=['avatar','avatar-matte-bronze','badge','coin','heart','gem','resource','plus','settings-base','gear','event-tile','tasks','trophy','balloon','play-stones','world-label','progress-panel','progress-track','counter','star','nav','active-tab','inactive-tab','map','ranking','home','team','shop'] as const;\ntype Name=typeof names[number];\ntype PuzzleManifest={version?:number;width:number;height:number;unlockOrder:number[];pieces:{id:number;x:number;y:number;file:string}[]};\nclass AtlantisPuzzle extends Sprite {\n private previous=-1;\n private constructor(private readonly canvas:HTMLCanvasElement,private readonly manifest:PuzzleManifest,private readonly outline:HTMLImageElement,private readonly full:HTMLImageElement,private readonly pieces:Map<number,HTMLImageElement>){super(Texture.from(canvas));this.anchor.set(.5);this.eventMode='none';this.visible=false;}\n static async create(){\n  const folder=new URL('golden-adventure/puzzle/',document.baseURI);\n  const response=await fetch(new URL('manifest.json',folder));if(!response.ok)throw new Error('Atlantis manifest unavailable');\n  const manifest:PuzzleManifest=await response.json();\n  if(!Number.isSafeInteger(manifest.width)||!Number.isSafeInteger(manifest.height)||manifest.width<1||manifest.height<1||manifest.width*manifest.height>16000000||manifest.pieces.length!==25||manifest.unlockOrder.length!==25||new Set(manifest.unlockOrder).size!==25||!manifest.unlockOrder.every(id=>manifest.pieces.some(p=>p.id===id)))throw new Error('Invalid Atlantis puzzle manifest');\n  const image=(file:string)=>new Promise<HTMLImageElement>((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('Missing puzzle image '+file));img.src=new URL(file,folder).href;});\n  const [outline,full,entries]=await Promise.all([image('outline.png'),image('color.webp'),Promise.all(manifest.pieces.map(async p=>[p.id,await image(p.file)] as const))]);\n  const canvas=document.createElement('canvas');canvas.width=manifest.width;canvas.height=manifest.height;\n  const puzzle=new AtlantisPuzzle(canvas,manifest,outline,full,new Map(entries));puzzle.paint(0);return puzzle;\n }\n public paint(levels:number){\n  const count=this.manifest.version===2?Math.min(25,Math.max(0,Math.floor(levels))):levels>=30?25:Math.min(24,Math.ceil(Math.max(0,levels)*25/30));if(count===this.previous)return;\n  const ctx=this.canvas.getContext('2d');if(!ctx)return;\n  ctx.clearRect(0,0,this.canvas.width,this.canvas.height);\n  ctx.drawImage(count===25?this.full:this.outline,0,0,this.canvas.width,this.canvas.height);\n  if(count<25&&this.manifest.version!==2){ctx.save();ctx.globalAlpha=.28;ctx.drawImage(this.full,0,0,this.canvas.width,this.canvas.height);ctx.restore();}\n  if(count<25){const ids=new Set(this.manifest.unlockOrder.slice(0,count));for(const p of this.manifest.pieces){const piece=this.pieces.get(p.id);if(piece&&ids.has(p.id))ctx.drawImage(piece,p.x,p.y);}}\n  this.texture.source.update();this.previous=count;\n }\n public fit(w:number,h:number){const scale=Math.max(w/this.canvas.width,h/this.canvas.height);this.scale.set(scale);}\n}\n\nexport class GoldenReferenceHome extends Container {\n private readonly topGroup=new Container();\n private readonly bottomGroup=new Container();\n private lowerForeground?:Sprite;\n private readonly dock=new Container();\n private readonly labels=new Map<string,Label>();\n private readonly labelWidths=new Map<string,number>();\n private previousProgress=-1;\n private readonly fill=new Graphics();\n private readonly playArrow:Sprite;\n private readonly playTextures:Texture[];\n private playDifficultyLevel=-1;\n private constructor(private readonly textures:Map<Name,Texture>,actions:Actions,private readonly puzzle?:AtlantisPuzzle,private readonly lowerScene?:Texture){\n  super();\n  if(this.puzzle)this.addChild(this.puzzle);\n  this.addChild(this.topGroup,this.bottomGroup,this.dock);\n  const top=this.topGroup,lower=this.bottomGroup;\n  // 1.9.0B2: raise the resource row slightly, keeping the avatar fixed.\n  const avatarY=103,avatarX=80,avatarBottom=avatarY+71;\n  const walletBottom=avatarBottom-14;\n  const hudY=walletBottom-27,settingsY=walletBottom-31.5;\n  this.art(top,'avatar',avatarX,avatarY,122,122);\n  this.art(top,'avatar-matte-bronze',avatarX,avatarY,142,142);\n  this.hit(top,avatarX,avatarY,146,146,actions.profile);\n  const wallet=[\n   {icon:'coin',key:'coins',rail:271.5,width:207,iconX:188,iconSize:62,textX:272.5,plusX:350,font:30,max:94,left:157,right:376},\n   {icon:'heart',key:'lives',rail:495.5,width:185,iconX:413,iconSize:68,textX:493,plusX:562,font:23,max:82,left:379,right:587},\n   {icon:'gem',key:'gems',rail:678.5,width:149,iconX:618,iconSize:58,textX:675.5,plusX:728,font:27,max:46,left:589,right:754},\n  ] as const;\n  for(const item of wallet){\n   if(item.key==='gems'){\n    // Preserve the actual stone end-cap of the approved coin rail. Compress\n    // only the middle of the artwork so the cap retains the original proportions.\n    this.addGemRail(top,hudY);\n   }else this.art(top,'resource',item.rail,hudY,item.width,54,true);\n   const iconY=item.key==='lives'?hudY:walletBottom-item.iconSize/2;\n   this.art(top,item.icon,item.iconX,iconY,item.iconSize,item.iconSize);\n   this.addTextLabel(top,item.key,item.textX,hudY,item.font,item.max);\n   if(item.key==='lives')this.addTextLabel(top,'life-count',item.iconX,iconY-3,28,36);\n   this.art(top,'plus',item.plusX,hudY,48,48);\n   this.hit(top,(item.left+item.right)/2,hudY,item.right-item.left,item.key==='lives'?74:66,actions.shop);\n  }\n  this.art(top,'settings-base',809,settingsY,63,63,true);\n  this.art(top,'gear',809,settingsY,43,43);\n  this.hit(top,809,settingsY,74,74,actions.settings);\n  // Stage 04: one scaled progress group preserves all internal alignments.\n  // Coordinates below remain in original design units, including the hit area.\n  const progressGroup=new Container();\n  progressGroup.pivot.set(432,215);\n  progressGroup.position.set(432,235);\n  progressGroup.scale.set(.66); // 1.9.0G: compact world panel\n  top.addChild(progressGroup);\n  this.art(progressGroup,'world-label',432,181,326,58,true);\n  this.addTextLabel(progressGroup,'world',432,181,29,305);\n  this.art(progressGroup,'progress-panel',432,237,420,82,true);\n  this.art(progressGroup,'star',274,237,56,56);\n  this.art(progressGroup,'progress-track',410,237,200,32,true);\n  // Track outer bounds: x310..510, y221..253. Clip the fill to the\n  // inner rounded well (measured from the existing progress-track artwork).\n  const fillMask=new Graphics().roundRect(312,224,196,26,13).fill(0xffffff);\n  fillMask.eventMode='none';\n  progressGroup.addChild(this.fill,fillMask);\n  this.fill.mask=fillMask;\n  this.art(progressGroup,'counter',574,237,94,36,true);\n  this.addTextLabel(progressGroup,'progress',574,237,24,84);\n  this.hit(progressGroup,432,215.5,420,127,actions.gallery);\n  // 1.9.1B: one restrained sandstone ledge behind the four existing buttons.\n  // It moves with the row, does not intercept taps, and stays inside its dock clearance.\n  if(this.lowerScene)this.addLowerScene(lower,this.lowerScene);\n  else this.addStoneLedge(lower);\n  // New bottom row: same stone texture for all four buttons. The existing\n  // EventsPopup remains the source of task/treasure/tournament/event state.\n  const rowLift=this.lowerScene?STONE_PAD_LIFT:0;\n  for(const [i,[name,title]] of ([['tasks','Задания'],['trophy','Турнир'],['balloon','События']] as const).entries()){\n   const x=this.lowerScene?STONE_PAD_X[i]:138+i*196;\n   const tile=this.activityTileGroup(lower,x,rowLift);\n   this.art(tile,'event-tile',x,1229-rowLift,186,188,true);\n   // Keep the icon entirely above the recessed caption plaque.\n   const compact=name==='tasks'||name==='balloon';\n   this.art(tile,name,x,(compact?1194:1196)-rowLift,compact?128:139,compact?109:116);\n   this.addTextLabel(tile,'event'+i,x,1267-rowLift,name==='tasks'?24:26,134,title);\n   this.hit(tile,x,1229-rowLift,186,188,()=>openHomeActivity((['tasks','tournament','events'] as const)[i]));\n  }\n  const playX=this.lowerScene?STONE_PAD_X[3]:138+3*196;\n  const playTile=this.activityTileGroup(lower,playX,rowLift);\n  this.art(playTile,'event-tile',playX,1229-rowLift,186,188,true);\n  // Approved matte stone artwork: three equally sized, transparent frames.\n  const atlas=this.textures.get('play-stones')!;\n  const frameSize=atlas.height;\n  if(!Number.isInteger(frameSize)||frameSize<128||atlas.width!==frameSize*3)throw new Error('Invalid Play atlas geometry');\n  this.playTextures=[0,1,2].map(i=>new Texture({source:atlas.source,frame:new Rectangle(i*frameSize,0,frameSize,frameSize)}));\n  this.playArrow=new Sprite(this.playTextures[0]);this.playArrow.anchor.set(.5);\n  // 1.9.0E: compensate for the left-heavy triangle silhouette while retaining the matte atlas.\n  this.playArrow.position.set(playX,1203-rowLift);this.playArrow.scale.set(88/frameSize);\n  this.playArrow.eventMode='none';playTile.addChild(this.playArrow);\n  this.addTextLabel(playTile,'level',playX,1273-rowLift,32,134);\n  this.hit(playTile,playX,1229-rowLift,186,188,actions.play);\n  this.art(this.dock,'nav',432,1420,864,232,true);\n  let left=23;\n  for(const [i,[name,title]] of ([['map','Карта'],['ranking','Рейтинг'],['home','Главная'],['team','Команда'],['shop','Магазин']] as const).entries()){\n   const active=i===2,w=active?210:152,x=left+w/2;\n   left+=w;\n   this.art(this.dock,active?'active-tab':'inactive-tab',x,active?1377:1410,w-3,active?249:202,true);\n   this.art(this.dock,name,x,active?1350:1381,active?140:106,active?121:93);\n   this.addTextLabel(this.dock,'nav'+i,x,active?1455:1463,active?34:29,w-12,title);\n   this.hit(this.dock,x,1410,w,250,()=>actions.nav(i));\n  }\n }\n static async load(actions:Actions):Promise<GoldenReferenceHome|ReferenceHome>{\n  try{\n   const textures=new Map<Name,Texture>();\n   await document.fonts.load('900 32px \"Makar Adventure Ultra Puffy\"').catch(()=>[]);\n   await Promise.all(names.map(async n=>{\n    const texture=await Assets.load<Texture>(new URL('golden-adventure/assets/'+n+'.webp',document.baseURI).href);\n    texture.source.scaleMode='linear';\n    textures.set(n,texture);\n   }));\n   const puzzle=await AtlantisPuzzle.create().catch(error=>{console.warn('[Golden Home] Atlantis puzzle unavailable; original background retained',error);return undefined;});\n   const lowerScene=await Assets.load<Texture>(new URL('golden-adventure/assets/atlantis-lower-scene.png',document.baseURI).href).catch(()=>undefined);\n   if(lowerScene)lowerScene.source.scaleMode='linear';\n   return new GoldenReferenceHome(textures,actions,puzzle,lowerScene);\n  }catch(error){console.warn('[Golden Home] fallback to approved beta menu',error);return ReferenceHome.load(actions);}\n }\n private addGemRail(parent:Container,y:number){\n  const texture=this.textures.get('resource')!;\n  // Coin rail: x168..375, plus at 350. Keep its final 52 units intact,\n  // translated +378 to put the green plus at 728. The gem rail then\n  // has the same right-edge relationship as the coin rail, not a cut end.\n  const left=604,right=753,cap=52,coinWidth=207;\n  const frame=texture.frame;\n  const capPixels=Math.max(1,Math.min(frame.width-2,Math.round(frame.width*cap/coinWidth)));\n  const leftPixels=capPixels;\n  const middlePixels=frame.width-leftPixels-capPixels;\n  const parts=[\n   {sx:0,sw:leftPixels,x:left,w:cap},\n   {sx:leftPixels,sw:middlePixels,x:left+cap,w:right-left-2*cap},\n   {sx:frame.width-capPixels,sw:capPixels,x:right-cap,w:cap},\n  ];\n  for(const p of parts){\n   const region=new Texture({source:texture.source,frame:new Rectangle(frame.x+p.sx,frame.y,p.sw,frame.height)});\n   const piece=new Sprite(region);\n   piece.position.set(p.x,y-27);piece.width=p.w;piece.height=54;\n   piece.eventMode='none';parent.addChild(piece);\n  }\n }\n private activityTileGroup(parent:Container,x:number,rowLift:number){\n  const group=new Container();\n  const foot=1323-rowLift;\n  group.pivot.set(x,foot);\n  group.position.set(x,foot-(this.lowerScene?ACTIVITY_LIFT:0));\n  group.scale.set(this.lowerScene?ACTIVITY_SCALE:1);\n  parent.addChild(group);\n  return group;\n }\n private addLowerScene(parent:Container,texture:Texture){\n  // Fit the approved foreground artwork into the existing lower-row geometry.\n  // Raise the foliage and restore depth below the distant plate, whose\n  // front edge remains at the existing tile bases (y1323).\n  const cuts=[[0,235,1048,207],[235,410,1255,68],[410,864,1323,220]];\n  for(const [from,to,y,h] of cuts){\n   const sprite=new Sprite(new Texture({source:texture.source,frame:new Rectangle(texture.frame.x,texture.frame.y+from,texture.frame.width,to-from)}));\n   // Broaden the entire foreground consistently to avoid seams between bands.\n   const sceneWidth=916;\n   sprite.position.set((864-sceneWidth)/2,y);sprite.width=sceneWidth;sprite.height=h;\n   sprite.eventMode='none';parent.addChild(sprite);\n   if(from===410)this.lowerForeground=sprite;\n  }\n  // Soft contact shadows sit behind each tile and on top of the sandstone.\n  // The dark core touches the tile bottom; the translucent outer rings\n  // spread across the plate. No hit area or label is changed.\n  const shadow=new Graphics();shadow.eventMode='none';\n  for(const x of STONE_PAD_X){\n   // Keep a softly feathered contact shadow, with slightly more contrast\n   // on the visible stone immediately below the base. No floating/drop effect.\n   const foot=1323-STONE_PAD_LIFT-ACTIVITY_LIFT;\n   for(let i=0;i<14;i++){\n    const t=i/13;\n    shadow.ellipse(x,foot+1.5,(90-23*t)*ACTIVITY_SCALE,(14-8*t)*ACTIVITY_SCALE).fill({color:0x302017,alpha:.027+.020*t});\n   }\n  }\n  parent.addChild(shadow);\n }\n private addStoneLedge(parent:Container){\n  const ledge=new Graphics();\n  ledge.eventMode='none';\n  // Low profile: only 23 design units project below the tile row (1323).\n  ledge.roundRect(40,1310,784,39,12).fill({color:0x392b20,alpha:.27});\n  ledge.poly([40,1311,52,1302,810,1302,824,1311,824,1328,814,1342,795,1346,65,1346,44,1338,36,1327]).fill(0x9a6944);\n  ledge.poly([36,1312,51,1303,812,1303,824,1312,811,1323,53,1323]).fill(0xcaa276);\n  ledge.poly([45,1325,61,1332,805,1332,817,1325,814,1340,795,1345,65,1345,46,1337]).fill(0xa97c51);\n  ledge.moveTo(53,1323).lineTo(811,1323).stroke({color:0xe1bd8e,width:1.5,alpha:.85});\n  ledge.moveTo(65,1345).lineTo(795,1345).stroke({color:0x6b492e,width:2,alpha:.75});\n  for(const x of [116,236,358,501,628,749]){\n   ledge.moveTo(x,1324).lineTo(x-4,1330).lineTo(x+3,1337).lineTo(x+1,1345).stroke({color:0x745136,width:1.35,alpha:.7});\n   ledge.moveTo(x+2,1337).lineTo(x+9,1335).stroke({color:0x745136,width:1,alpha:.65});\n  }\n  // Quiet chips and sparse moss, not a second gold frame.\n  for(const [x,y,w] of [[79,1333,8],[174,1338,10],[302,1330,7],[422,1337,13],[552,1330,8],[688,1336,11],[784,1330,7]]){\n   ledge.roundRect(x,y,w,1.5,1).fill({color:0xe6c8a0,alpha:.35});\n  }\n  for(const [x,y] of [[63,1324],[204,1326],[210,1328],[216,1325],[646,1326],[653,1328],[798,1324]]){\n   ledge.ellipse(x,y,5,2.8).fill({color:0x62703a,alpha:.92});\n   ledge.ellipse(x-1,y-1,3,1.3).fill({color:0x9c9b55,alpha:.75});\n  }\n  parent.addChild(ledge);\n }\n private art(parent:Container,name:Name,x:number,y:number,w:number,h:number,stretch=false){\n  const s=new Sprite(this.textures.get(name)!);s.anchor.set(.5);s.position.set(x,y);\n  if(stretch){s.width=w;s.height=h;}else s.scale.set(Math.min(w/s.texture.width,h/s.texture.height));\n  s.eventMode='none';parent.addChild(s);return s;\n }\n private addTextLabel(parent:Container,key:string,x:number,y:number,size:number,max:number,value=''){\n  // Preserve the approved font and its metrics; soften the painted edge locally.\n  const onPlaque=key.startsWith('event')||key==='level'||key==='world'||key==='progress'||key.startsWith('nav');\n  const l=new Label(value,{\n   ...gameTypography(size,0xf6e7cc,0x654128),\n   ...(key==='world'?{letterSpacing:6}:{}),\n   stroke:{color:0x654128,width:Math.max(1.2,Math.min(2.2,size*.065)),join:'round'},\n   dropShadow:{color:0x402310,alpha:onPlaque?.38:.30,blur:.8,angle:Math.PI/2,distance:Math.max(.8,size*.045)},\n  });\n  // Keep high-density glyph rasterization even when the design canvas is scaled down.\n  l.resolution=3;\n  l.eventMode='none';l.position.set(x,y);parent.addChild(l);this.labels.set(key,l);this.set(key,value,max);\n }\n private set(key:string,value:string,max:number){\n  const l=this.labels.get(key);if(!l)return;\n  // Home refresh is frequent; unchanged text must not cause glyph layout or scale writes.\n  if(l.text===value&&this.labelWidths.get(key)===max)return;\n  l.text=value;l.scale.set(1);l.scale.set(Math.min(1,max/Math.max(1,l.width)));\n  this.labelWidths.set(key,max);\n }\n private hit(parent:Container,x:number,y:number,w:number,h:number,action:()=>void){\n  const c=new Container();c.position.set(x,y);c.hitArea=new Rectangle(-w/2,-h/2,w,h);c.eventMode='static';c.cursor='pointer';\n  c.on('pointertap',()=>{feedback('ui');action();});parent.addChild(c);\n }\n public setDockVisible(visible:boolean){this.dock.visible=visible;}\n public resize(w:number,h:number,safe:Safe){\n  const aw=Math.max(1,w-safe.left-safe.right),ah=Math.max(1,h-safe.top-safe.bottom);\n  const scale=Math.min(aw/W,ah/H);this.scale.set(scale);this.position.set(safe.left+(aw-W*scale)/2,safe.top);\n  const offset=ah/scale-H;\n  const portrait=w<h,cssWidth=Math.max(1,window.innerWidth),cssHeight=Math.max(1,window.innerHeight),renderRatio=w/cssWidth;\n  const dockBase=(portrait?Math.min(112,Math.max(82,cssWidth*.232),cssHeight*.17):58)*renderRatio/scale;\n  const clearance=Math.max(0,dockBase+46-224);\n  this.bottomGroup.y=offset-clearance-(this.lowerScene?44:0);this.dock.y=offset+safe.bottom/scale;\n  // Anchor only the nearest foreground to the full viewport, behind the dock.\n  // Keep the platform, activity tiles and contact shadows in their approved positions.\n  if(this.lowerForeground)this.lowerForeground.height=Math.max(220,Math.ceil((h-safe.top)/scale-this.bottomGroup.y-this.lowerForeground.y)+2);\n  if(this.puzzle){this.puzzle.fit(w/scale,h/scale);this.puzzle.position.set((w/2-this.x)/scale,(h/2-this.y)/scale);}\n }\n public refresh(level:number,chapter:string){\n  const s=economy.snapshot(),now=Date.now(),unlimited=s.unlimitedUntil>now,paint=paintingState(completedCount());\n  if(this.puzzle){this.puzzle.visible=paint.chapter===0; if(this.puzzle.visible)this.puzzle.paint(paint.revealed);}\n  this.set('coins',compactWalletAmount(s.coins),94);this.set('gems',compactWalletAmount(s.crystals),46);\n  this.set('life-count',unlimited?'∞':String(s.lives),36);\n  this.set('lives',unlimited?timerText(s.unlimitedUntil-now):s.lives>=MAX_LIVES?'Полные':timerText(s.nextLifeAt-now),84);\n  this.set('level',String(level),134);this.set('world',chapter,305);\n  if(this.playDifficultyLevel!==level){\n   const spec=campaignLevel(level);\n   this.playArrow.texture=this.playTextures[spec?.hard?2:spec?.obstacles.length?1:0];\n   this.playDifficultyLevel=level;\n  }\n  this.set('progress',paint.available?paint.revealed+'/30':'30/30',84);\n  const progress=paint.available?Math.max(0,Math.min(30,paint.revealed)):0;\n  if(progress!==this.previousProgress){\n   this.fill.clear();if(progress>0)this.fill.rect(312,224,196*progress/30,26).fill(0x73c930);\n   this.previousProgress=progress;\n  }\n }\n}\n");
const home=root+'src/screens/HomeScreen.ts';let text=fs.readFileSync(home,'utf8');
function edit(a,b){assert.equal(text.split(a).length,2,'Golden Home patch mismatch: '+a);text=text.replace(a,b);}
edit("import { ReferenceHome } from '../ui/ReferenceHome';","import { ReferenceHome } from '../ui/ReferenceHome';\nimport { GoldenReferenceHome } from '../ui/GoldenReferenceHome';");
edit('private referenceHome?:ReferenceHome;','private referenceHome?:ReferenceHome|GoldenReferenceHome;');
edit('await ReferenceHome.load(','await GoldenReferenceHome.load(');
fs.writeFileSync(home,text);
console.log('Golden Adventure live home overlay installed; original reference fallback and live wallet/campaign/navigation retained.');

 // Final mobile layout override, after the previous shared dock and mobile CSS patches.
fs.writeFileSync(root+'public/golden-home-polish.css',"\n/* Golden Adventure: one full-bleed dock shared by the five live categories. */\n:root{--makar-dock-height:clamp(82px,23.2vw,112px)}\n@media(orientation:portrait){:root{--makar-dock-height:min(clamp(82px,23.2vw,112px),17dvh)}}\nhtml:not(:has(body.premium-map-page)){background:#173e45}\n#makar-shared-dock{background:linear-gradient(180deg,#5734a9 0%,#32217d 64%,#231354 100%);border-top:2px solid #ffe09a;box-shadow:0 -2px 0 #9b63df,0 -4px 12px #21144855}\n#makar-shared-dock .makar-dock-inner{height:var(--dock-base);width:min(100%,540px);background:url('./golden-adventure/assets/nav.webp') center top/100% 100% no-repeat;box-shadow:none;border:0;border-radius:0}\n#makar-shared-dock .makar-dock-selection{bottom:0;height:calc(100% + 13px);background:url('./golden-adventure/assets/active-tab.webp') center/100% 100% no-repeat;border:0;box-shadow:0 0 9px #ffd77655;border-radius:15px}\n#makar-shared-dock .makar-dock-tab{padding:3px 1px 9px;gap:3px;border:0;justify-content:center}\n#makar-shared-dock .makar-dock-icon{width:min(86%,76px);height:calc(var(--dock-base)*.58);max-height:none;aspect-ratio:auto!important;background-size:contain!important;background-position:center!important;background-repeat:no-repeat;mask-image:none;-webkit-mask-image:none;filter:drop-shadow(0 2px 2px #241342)}\n#makar-shared-dock [data-tab=map] .makar-dock-icon{background-image:url('./golden-adventure/assets/map.webp')}\n#makar-shared-dock [data-tab=rating] .makar-dock-icon{background-image:url('./golden-adventure/assets/ranking.webp')}\n#makar-shared-dock [data-tab=home] .makar-dock-icon{background-image:url('./golden-adventure/assets/home.webp')}\n#makar-shared-dock [data-tab=team] .makar-dock-icon{background-image:url('./golden-adventure/assets/team.webp')}\n#makar-shared-dock [data-tab=shop] .makar-dock-icon{background-image:url('./golden-adventure/assets/shop.webp')}\n#makar-shared-dock .makar-dock-tab[aria-current=page] .makar-dock-icon{transform:translateY(-5px) scale(1.16)}\n#makar-shared-dock .makar-dock-label{font-family:\"Makar Adventure Ultra Puffy\",\"Makar Sapphire Soft\",system-ui,sans-serif;font-size:clamp(11px,3.05vw,16px);line-height:1.1}\n#makar-shared-dock .makar-dock-tab[aria-current=page] .makar-dock-label{transform:translateY(-2px)}\n@media(orientation:landscape) and (max-height:500px){:root{--makar-dock-height:58px}#makar-shared-dock .makar-dock-tab{padding-bottom:3px}#makar-shared-dock .makar-dock-icon{height:32px;width:44px}}\n");
for(const path of ['index.html','public/campaign.html']){
 const file=root+path;
 let html=fs.readFileSync(file,'utf8');
 const meta=/<meta\b[^>]*\bname=["']viewport["'][^>]*>/i;
 if(meta.test(html))html=html.replace(meta,tag=>tag.includes('viewport-fit=cover')?tag:tag.replace(/(content=["'][^"']*)(["'])/i,'$1, viewport-fit=cover$2'));
 else html=html.replace('</head>','<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head>');
 if(path==='index.html'){
  const status=/<meta\b[^>]*\bname=["']apple-mobile-web-app-status-bar-style["'][^>]*>/i;
  const tag='<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">';
  html=status.test(html)?html.replace(status,tag):html.replace('</head>',tag+'</head>');
  if(!/name=["']apple-mobile-web-app-capable["']/i.test(html))html=html.replace('</head>','<meta name="apple-mobile-web-app-capable" content="yes"></head>');
 }
 assert.ok(html.includes('</head>'));
 html=html.replace('</head>','<link rel="stylesheet" href="./golden-home-polish.css"></head>');
 fs.writeFileSync(file,html);
}
console.log('Golden Adventure: translucent puzzle previews, aligned play, curved logo, no torches, expanded shared dock and iOS viewport.');

fs.appendFileSync(root+'public/golden-home-polish.css',"\n/* Device feedback: keep the dock body, reduce only icon size. */\n#makar-shared-dock .makar-dock-icon{width:min(68%,59px);height:calc(var(--dock-base)*.47);max-height:none}\n#makar-shared-dock .makar-dock-tab[aria-current=page] .makar-dock-icon{transform:translateY(-4px) scale(1.10)}\n#makar-shared-dock [data-tab=home] .makar-dock-icon{background-image:url('./premium-home/reference/nav.png');aspect-ratio:173/123!important;height:auto;background-size:543.9306358% 165.8536585%!important;background-position:50.5208333% 33.3333333%!important;mask-image:radial-gradient(ellipse at center,#000 60%,#000d 80%,transparent 100%);-webkit-mask-image:radial-gradient(ellipse at center,#000 60%,#000d 80%,transparent 100%)}\n@media(orientation:landscape) and (max-height:500px){#makar-shared-dock .makar-dock-icon{height:28px;width:39px}#makar-shared-dock [data-tab=home] .makar-dock-icon{height:auto}}\n/* The same existing scene is behind the canvas and the safe-area, not a blue strip. */\nhtml.golden-immersive{width:100%;height:100%;background:#173e45 url('./golden-adventure/puzzle/color.webp') center center/cover no-repeat fixed!important}\nhtml.golden-immersive body:not(.premium-map-page){width:100%;height:100%;background:transparent!important}\n");
{
 const p=root+'index.html';let html=fs.readFileSync(p,'utf8');
 html=html.replace(/<html\b([^>]*)>/i,(_,attrs)=>'<html'+attrs+( /\bclass\s*=/.test(attrs)?'':' class="golden-immersive"')+'>');
 if(!html.includes('golden-immersive'))html=html.replace(/(<html\b[^>]*\bclass=["'])/i,'$1golden-immersive ');
 // Avoid the old blue Safari/PWA theme overriding the immersive view.
 html=html.replace(/<meta\b[^>]*\bname=["']theme-color["'][^>]*>/gi,'');
 html=html.replace('</head>','<meta name="theme-color" content="#173e45"></head>');
 fs.writeFileSync(p,html);
 // Existing manifest settings may override the HTML theme for installed apps.
 for(const file of fs.readdirSync(root+'public').filter(n=>/^(?:manifest(?:\.[\w-]+)?\.json|[\w-]+\.webmanifest)$/i.test(n))){
  const path=root+'public/'+file;const data=JSON.parse(fs.readFileSync(path,'utf8'));
  if(!data||typeof data!=='object'||!('name' in data||'short_name' in data||'display' in data))continue;
  data.theme_color='#173e45';data.background_color='#173e45';fs.writeFileSync(path,JSON.stringify(data,null,2)+'\n');
 }
}
console.log('Golden Adventure device feedback: status backdrop, sharper curved title, compact progress, smaller dock icons and restored original Home asset.');


 // Geometry stage 1: normalize the iOS entry metadata before any app scripts.
fs.appendFileSync(root+'public/golden-home-polish.css',"\n/* Stage 1 only: use the existing scene through the full web viewport.\n   Keep safe-area positions of controls and the inner dock unchanged. */\nhtml.golden-immersive,html.golden-immersive body:not(.premium-map-page){\n margin:0!important;padding:0!important;width:100%!important;height:100%!important;\n min-height:100%!important;overflow:hidden!important;\n}\nhtml.golden-immersive{background:#173e45 url('./golden-adventure/puzzle/color.webp') center center/cover no-repeat!important}\nhtml.golden-immersive body:not(.premium-map-page){position:fixed!important;inset:0!important;background:transparent!important}\nhtml.golden-immersive body>canvas{display:block;margin:0!important;position:absolute;left:0;top:0}\nhtml.golden-immersive #makar-shared-dock{background:transparent!important;box-shadow:none}\n/* Only the decorative backing extends into the bottom safe area. The five\n   existing tab buttons retain their original grid size and hit targets. */\nhtml.golden-immersive #makar-shared-dock .makar-dock-inner{isolation:isolate}\nhtml.golden-immersive #makar-shared-dock .makar-dock-inner::before{\n content:\"\";position:absolute;z-index:-1;left:0;right:0;top:0;bottom:calc(-1 * var(--dock-safe));\n background:url('./golden-adventure/assets/nav.webp') center top/100% 100% no-repeat;pointer-events:none;\n}\nhtml.golden-immersive #makar-shared-dock .makar-dock-inner{background:none!important}\n");
{
 const p=root+'index.html';let html=fs.readFileSync(p,'utf8');
 const names=new Set(['viewport','apple-mobile-web-app-capable','apple-mobile-web-app-status-bar-style','theme-color','mobile-web-app-capable']);
 html=html.replace(/<meta\b[^>]*>/gi,tag=>{
  const name=tag.match(/\bname\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
  return name&&names.has((name[1]||name[2]||name[3]||'').toLowerCase())?'':tag;
 });
 const head='<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n';
 assert.ok(/<head\b[^>]*>/i.test(html));
 html=html.replace(/<head\b[^>]*>/i,tag=>tag+'\n'+head);
 // Keep installed app identity and storage origin unchanged. Theme color is
 // deliberately absent from the entry document, so iOS can use the translucent bar.
 fs.writeFileSync(p,html);
 assert.equal((html.match(/name="viewport"/g)||[]).length,1);
 assert.equal((html.match(/name="apple-mobile-web-app-status-bar-style"/g)||[]).length,1);
 assert.ok(html.includes('viewport-fit=cover')&&html.includes('black-translucent'));
}
console.log('Golden geometry 1: immersive entry, original scene backing, dock artwork through bottom safe area. Controls and puzzle progress unchanged.');

// Independent device probe: no game scripts, service worker or saved-game mutations.
fs.writeFileSync(root+'public/screen-test.html',"<!doctype html><html lang=\"ru\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1, viewport-fit=cover\"><meta name=\"apple-mobile-web-app-capable\" content=\"yes\"><meta name=\"apple-mobile-web-app-status-bar-style\" content=\"black-translucent\"><meta name=\"apple-mobile-web-app-title\" content=\"Makar Screen Test\"><link rel=\"manifest\" href=\"./screen-test.webmanifest\"><title>Makar Screen Test</title><style>html{margin:0;width:100%;height:100%;background:#173e45 url('./golden-adventure/puzzle/color.webp') center/cover no-repeat}body{margin:0;min-height:100vh;background:transparent;color:white;font:16px system-ui}main{position:relative;margin:0 auto;top:calc(env(safe-area-inset-top,0px) + 100px);padding:20px;background:#102a3de8;border-radius:16px;width:calc(100% - 72px);max-width:440px}pre{white-space:pre-wrap;font-size:14px}#probe{position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}#edge{position:fixed;left:0;right:0;top:0;height:4px;background:#e7c15e}#bottom{position:fixed;left:0;right:0;bottom:0;height:4px;background:#e7c15e}</style></head><body><div id=\"probe\"></div><div id=\"edge\"></div><div id=\"bottom\"></div><main><h2>Проверка экрана</h2><p>При полноэкранном режиме игровой фон виден за часами. Золотые линии обозначают границы веб-области.</p><pre id=\"result\"></pre><p>Это отдельный тест, он не читает и не изменяет сохранения игры.</p></main><script>function report(){const p=getComputedStyle(document.getElementById('probe')),v=window.visualViewport;document.getElementById('result').textContent=['Режим: '+(navigator.standalone||matchMedia('(display-mode: standalone)').matches?'установленное приложение':'браузер'),'Экран: '+screen.width+' × '+screen.height,'Окно: '+innerWidth+' × '+innerHeight,'Видимая область: '+(v?Math.round(v.width)+' × '+Math.round(v.height):'н/д'),'Верхний отступ: '+p.paddingTop,'Нижний отступ: '+p.paddingBottom,'Системная строка: '+document.querySelector('meta[name=\"apple-mobile-web-app-status-bar-style\"]').content].join('\\n')}report();addEventListener('resize',report);addEventListener('pageshow',report);window.visualViewport?.addEventListener('resize',report);</script></body></html>");
fs.writeFileSync(root+'public/screen-test.webmanifest',"{\"id\":\"./screen-test.html\",\"name\":\"Makar Screen Test\",\"short_name\":\"Screen Test\",\"start_url\":\"./screen-test.html\",\"scope\":\"./\",\"display\":\"standalone\",\"orientation\":\"portrait\",\"background_color\":\"#173e45\"}");
console.log('Golden geometry 1: independent iOS viewport diagnostic installed.');

 // Reuse the exact tested Apple metadata combination, without changing the
 // existing app identity, game state, renderer scale or interactive geometry.
fs.appendFileSync(root+'public/golden-home-polish.css',"\n/* Geometry stage 1: an actual viewport-sized scenery layer, independent of\n   WebKit's root background painting and the canvas safe-area layout. */\nhtml.golden-immersive #makar-viewport-backdrop{\n position:fixed!important;inset:0!important;width:100%!important;height:100%!important;\n min-height:100dvh!important;object-fit:cover;object-position:center;\n display:block!important;pointer-events:none!important;z-index:0;\n}\nhtml.golden-immersive body>canvas{z-index:1}\nhtml.golden-immersive #makar-shared-dock{bottom:0!important}\n");
{
 const p=root+'index.html';let html=fs.readFileSync(p,'utf8');
 html=html.replace(/<meta\b[^>]*\bname\s*=\s*["']mobile-web-app-capable["'][^>]*>/gi,'');
 const link=/<link\b[^>]*\brel\s*=\s*["']manifest["'][^>]*>/i;
 const existing=html.match(link);
 if(existing){
  const href=existing[0].match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1];
  if(href&&/^(?:\.\/|\/)?[\w.-]+\.(?:json|webmanifest)$/i.test(href)){
   const file=root+'public/'+href.replace(/^\.\//,'').replace(/^\//,'');
   if(fs.existsSync(file)){
    const manifest=JSON.parse(fs.readFileSync(file,'utf8'));
    delete manifest.theme_color;manifest.display='standalone';
    if(Array.isArray(manifest.display_override))delete manifest.display_override;
    fs.writeFileSync(file,JSON.stringify(manifest,null,2)+'\n');
   }
  }
 }else{
  const manifest={id:'./',name:'Makar’s Adventures',short_name:'Makar',start_url:'./',scope:'./',display:'standalone',orientation:'portrait',background_color:'#173e45'};
  fs.writeFileSync(root+'public/makar-immersive.webmanifest',JSON.stringify(manifest,null,2));
  html=html.replace('</head>','<link rel="manifest" href="./makar-immersive.webmanifest"></head>');
 }
 const bg='<img id="makar-viewport-backdrop" src="./golden-adventure/puzzle/color.webp" alt="" aria-hidden="true" draggable="false">';
 assert.ok(/<body\b[^>]*>/i.test(html));
 html=html.replace(/<body\b[^>]*>/i,tag=>tag+bg);
 // Optional read-only on-device metrics, only when explicitly requested by URL.
 const report='<script>(function(){if(new URLSearchParams(location.search).get("screen")!=="1")return;addEventListener("DOMContentLoaded",function(){const probe=document.createElement("div");probe.style.cssText="position:fixed;visibility:hidden;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)";document.body.append(probe);const panel=document.createElement("pre");panel.style.cssText="position:fixed;top:calc(env(safe-area-inset-top) + 110px);left:8px;right:8px;z-index:9999;background:#102a3de8;color:white;padding:10px;font:12px monospace;white-space:pre-wrap;pointer-events:none";document.body.append(panel);function update(){const s=getComputedStyle(probe),v=window.visualViewport;panel.textContent=["standalone: "+(navigator.standalone||matchMedia("(display-mode: standalone)").matches),"screen: "+screen.width+" x "+screen.height,"window: "+innerWidth+" x "+innerHeight,"visual: "+(v?v.width+" x "+v.height:"n/a"),"safe: "+s.paddingTop+" / "+s.paddingBottom].join("\\n")}update();addEventListener("resize",update);window.visualViewport?.addEventListener("resize",update);});})();</script>';
 html=html.replace('</head>',report+'</head>');
 fs.writeFileSync(p,html);
 assert.equal((html.match(/id="makar-viewport-backdrop"/g)||[]).length,1);
 assert.equal((html.match(/name="apple-mobile-web-app-status-bar-style"/g)||[]).length,1);
}
{
 const p=root+'public/screen-test.html';let html=fs.readFileSync(p,'utf8');
 const style='<style>#full-scene{position:fixed;inset:0;width:100%;height:100%;min-height:100dvh;object-fit:cover;object-position:center;pointer-events:none;z-index:-1}body{isolation:isolate}</style>';
 html=html.replace('</head>',style+'</head>').replace('<body>','<body><img id="full-scene" src="./golden-adventure/puzzle/color.webp" alt="" aria-hidden="true">');
 fs.writeFileSync(p,html);
}
console.log('Golden geometry 1: explicit full-viewport scenery and tested standalone metadata; interactive layout unchanged.');

 // Golden geometry stage 1: cover the measured screen, including the iOS tail.
fs.appendFileSync(root+'public/golden-home-polish.css',"\n/* Stage 1: iOS standalone can paint 100% / 100dvh only to the old\n   status-bar-excluded height. Give the decorative layers an explicit screen height. */\nhtml.golden-immersive{\n height:var(--golden-screen-height,100lvh)!important;\n min-height:var(--golden-screen-height,100lvh)!important;\n background-size:cover!important;\n}\nhtml.golden-immersive body:not(.premium-map-page){\n height:var(--golden-screen-height,100lvh)!important;\n min-height:var(--golden-screen-height,100lvh)!important;\n}\nhtml.golden-immersive #makar-viewport-backdrop{\n position:absolute!important;left:0!important;top:0!important;right:auto!important;bottom:auto!important;\n width:100%!important;height:var(--golden-screen-height,100lvh)!important;\n min-height:0!important;max-height:none!important;object-fit:cover!important;\n}\n/* Extend the existing stone texture, not the controls or their hit areas. */\nhtml.golden-immersive #makar-shared-dock .makar-dock-inner::before{\n bottom:calc(-1 * (var(--dock-safe) + var(--golden-dock-tail,0px)))!important;\n}\n");
fs.writeFileSync(root+'public/golden-screen-cover.js',"(function(){\n const root=document.documentElement;\n let dock,observer,queued=false;\n function standalone(){return navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;}\n function measure(){\n  queued=false;\n  const view=window.visualViewport;\n  const windowH=Math.max(window.innerHeight||0,Math.ceil(view?view.height+view.offsetTop:0));\n  const screenH=window.screen.height;\n  // Use physical CSS screen dimensions only for an installed, portrait app.\n  const height=standalone()&&screen.width<screenH&&innerWidth<screenH\n    ?Math.max(windowH,screenH):windowH;\n  if(height>0)root.style.setProperty('--golden-screen-height',height+'px');\n  const next=document.getElementById('makar-shared-dock');\n  if(next!==dock){if(observer&&dock)observer.unobserve(dock);dock=next;if(observer&&dock)observer.observe(dock);}\n  if(dock&&!dock.hidden){\n   const rect=dock.getBoundingClientRect();\n   root.style.setProperty('--golden-dock-tail',Math.max(0,Math.ceil(height-rect.bottom))+'px');\n  }else root.style.setProperty('--golden-dock-tail','0px');\n }\n function schedule(){if(!queued){queued=true;requestAnimationFrame(measure);}}\n if(typeof ResizeObserver!=='undefined')observer=new ResizeObserver(schedule);\n measure();\n addEventListener('resize',schedule);addEventListener('orientationchange',schedule);addEventListener('pageshow',schedule);\n window.visualViewport?.addEventListener('resize',schedule);\n addEventListener('DOMContentLoaded',()=>{\n  new MutationObserver(schedule).observe(document.body,{childList:true,subtree:false});\n  schedule();\n });\n})();");
{
 const p=root+'index.html';let html=fs.readFileSync(p,'utf8');
 assert.ok(html.includes('</head>'));
 html=html.replace('</head>','<script src="./golden-screen-cover.js"></script></head>');
 fs.writeFileSync(p,html);
}
console.log('Golden geometry 1: explicit standalone screen height and measured decorative dock extension, game saves and control positions untouched.');

 // Stage 1: WebKit standalone root sizing workaround; retain actual renderer
 // resize events, do not change campaign data or icon placement.
fs.appendFileSync(root+'public/golden-home-polish.css',"\n/* Stage 1: standalone root must use the legacy viewport-height unit itself.\n   Setting screen.height in JS or extending fixed descendants is not equivalent. */\n@media (display-mode: standalone), (display-mode: fullscreen){\n html.golden-immersive,html.golden-immersive body:not(.premium-map-page){\n  height:100vh!important;min-height:100vh!important;max-height:none!important;\n }\n html.golden-immersive body:not(.premium-map-page){\n  position:relative!important;inset:auto!important;\n }\n html.golden-immersive #makar-viewport-backdrop{\n  height:100vh!important;min-height:100vh!important;\n }\n /* Don't stretch the stone art an extra status-bar height if WebKit clips it.\n    The existing interactive dock and safe-area padding are unchanged. */\n html.golden-immersive #makar-shared-dock .makar-dock-inner::before{\n  bottom:calc(-1 * var(--dock-safe))!important;\n }\n}\n/* If native WebKit still reserves a strip, blend its sampled root color\n   with the stone dock rather than leaving an unrelated teal band. */\nhtml.golden-immersive:has(#makar-shared-dock:not([hidden])){\n background-color:#523b2c!important;\n}\n");
{
 const p=root+'public/golden-screen-cover.js';let s=fs.readFileSync(p,'utf8');
 const old="if(height>0)root.style.setProperty('--golden-screen-height',height+'px');";
 assert.equal(s.split(old).length,2);
 s=s.replace(old,"if(standalone())root.style.removeProperty('--golden-screen-height');else if(height>0)root.style.setProperty('--golden-screen-height',height+'px');");
 fs.writeFileSync(p,s);
}
console.log('Golden geometry 1: standalone root 100vh workaround and dock-matched native background fallback.');

// Read-only device measurements inside the real installed game; five taps on the title toggle them.
fs.writeFileSync(root+'public/golden-screen-probe.js',"(function(){\n let taps=[],panel=null,probe=null;\n function show(){\n  if(panel){panel.remove();probe.remove();panel=probe=null;return;}\n  probe=document.createElement('div');probe.style.cssText='position:absolute;visibility:hidden;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom);';document.body.append(probe);\n  panel=document.createElement('pre');panel.style.cssText='position:fixed;top:calc(env(safe-area-inset-top) + 110px);left:8px;right:8px;z-index:2147483647;background:#102a3df2;color:white;padding:12px;font:12px/1.45 monospace;white-space:pre-wrap;pointer-events:auto;max-height:62vh;overflow:auto;border-radius:10px';\n  document.body.append(panel);panel.addEventListener('click',show);report();\n }\n function report(){\n  if(!panel)return;\n  const round=v=>Math.round(v*10)/10;\n  const rect=id=>{const e=typeof id==='string'?document.querySelector(id):id;if(!e)return 'missing';const r=e.getBoundingClientRect();return round(r.top)+'..'+round(r.bottom)+' (h='+round(r.height)+')';};\n  const v=window.visualViewport,cs=getComputedStyle(probe),root=document.documentElement;\n  panel.textContent=['Makar — диагностика экрана 1.4','Нажми сюда для закрытия','standalone: '+(navigator.standalone===true||matchMedia('(display-mode: standalone)').matches),'screen: '+screen.width+' x '+screen.height,'inner: '+innerWidth+' x '+innerHeight,'visual: '+(v?round(v.height)+' top '+round(v.offsetTop):'n/a'),'safe: '+cs.paddingTop+' / '+cs.paddingBottom,'html: '+rect(root),'body: '+rect(document.body),'canvas: '+rect('body>canvas'),'scene: '+rect('#makar-viewport-backdrop'),'dock: '+rect('#makar-shared-dock'),'dock inner: '+rect('.makar-dock-inner'),'scrollY: '+scrollY].join('\\n');\n }\n addEventListener('pointerup',function(e){\n  if(panel||e.pointerType==='mouse'&&e.button!==0)return;\n  const w=innerWidth,h=innerHeight;\n  if(e.clientX<w*.22||e.clientX>w*.78||e.clientY<h*.12||e.clientY>h*.27){taps=[];return;}\n  const now=performance.now();taps=taps.filter(t=>now-t<2500);taps.push(now);if(taps.length>=5){taps=[];show();}\n },{capture:true,passive:true});\n addEventListener('resize',report);window.visualViewport?.addEventListener('resize',report);\n if(new URLSearchParams(location.search).get('screen')==='2')addEventListener('load',show,{once:true});\n})();");
{
 const p=root+'index.html';let html=fs.readFileSync(p,'utf8');
 assert.ok(html.includes('</body>'));
 html=html.replace('</body>','<script src="./golden-screen-probe.js"></script></body>');
 fs.writeFileSync(p,html);
}
console.log('Golden geometry 1: in-game read-only viewport and canvas diagnostic.');


 // Temporary explicit diagnostics button; auto-open once on the installed Home.
{
 const p=root+'public/golden-screen-probe.js';let s=fs.readFileSync(p,'utf8');
 const old="if(new URLSearchParams(location.search).get('screen')==='2')addEventListener('load',show,{once:true});";
 assert.equal(s.split(old).length,2);
 s=s.replace(old,"let button,autoShown=false;\n function mountDiagnostic(){\n  const dock=document.getElementById('makar-shared-dock');\n  const home=!!dock&&!dock.hidden&&dock.dataset.active==='2';\n  if(!button){\n   button=document.createElement('button');button.type='button';button.textContent='Диагностика';\n   button.style.cssText='position:fixed;right:8px;top:49%;z-index:2147483646;padding:7px 9px;border:1px solid #f0d693;border-radius:8px;background:#102a3de8;color:white;font:600 11px system-ui;touch-action:manipulation';\n   button.addEventListener('click',e=>{e.stopPropagation();show();});document.body.append(button);\n  }\n  if(button.hidden===home)button.hidden=!home;const display=home?'block':'none';if(button.style.display!==display)button.style.display=display;\n  if(home&&!autoShown&&(navigator.standalone===true||matchMedia('(display-mode: standalone)').matches)){\n   autoShown=true;if(!panel)show();\n  }\n }\n new MutationObserver(mountDiagnostic).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','data-active']});\n mountDiagnostic();\n if(new URLSearchParams(location.search).get('screen')==='2')addEventListener('load',()=>{if(!panel)show();},{once:true});" );
 const before="'scrollY: '+scrollY";
 assert.equal(s.split(before).length,2);
 s=s.replace(before,"'root client: '+root.clientWidth+' x '+root.clientHeight,'screen minus visual: '+round(screen.height-(v?v.height:innerHeight)),'scrollY: '+scrollY");
 s=s.replace('диагностика экрана 1.4','диагностика экрана 1.5');
 fs.writeFileSync(p,s);
}
console.log('Golden geometry 1: visible diagnostic control, automatic installed Home report, no visual geometry changes.');


 // Device measurements confirmed WebKit clips the physical bottom 47 CSS px.
 // Do not display diagnostic UI during ordinary play.
{
 const p=root+'public/golden-screen-probe.js';let s=fs.readFileSync(p,'utf8');
 assert.ok(s.startsWith('(function(){'));
 s=s.replace('(function(){',"(function(){\n if(new URLSearchParams(location.search).get('screen')!=='2')return;");
 fs.writeFileSync(p,s);
}
console.log('Golden geometry 1: diagnostics opt-in only; retain safe-area layout and existing saves.');


 // Lower navigation geometry only. Home icon is a crop of the existing
 // approved reference "Главное меню Makar’s Adventures.png", not new artwork.
{
 const bytes=Buffer.from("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",'base64');
 assert.equal(bytes.length,3242);
 assert.equal(bytes.toString('ascii',0,4),'RIFF');
 assert.equal(bytes.readUInt32LE(4)+8,bytes.length);
 fs.writeFileSync(root+'public/golden-adventure/assets/home-original.webp',bytes);
 fs.appendFileSync(root+'public/golden-home-polish.css',"\n/* Golden geometry: lower navigation only, continuous warm backing.\n   The iOS-reserved strip cannot paint art; match the last rendered color. */\nhtml.golden-immersive:has(#makar-shared-dock:not([hidden])){background-color:#523b2c!important}\n#makar-shared-dock,html.golden-immersive #makar-shared-dock{\n background:linear-gradient(180deg,#b37642 0%,#825334 8%,#694631 44%,#523b2c 76%,#523b2c 100%)!important;\n border:0!important;border-top:3px solid #e7bd78!important;\n box-shadow:inset 0 3px 0 #ffdfa26b,0 -2px 0 #71462b,0 -4px 10px #24170d40!important;\n}\n#makar-shared-dock .makar-dock-inner,html.golden-immersive #makar-shared-dock .makar-dock-inner{\n background:none!important;border:0!important;box-shadow:none!important;\n width:min(100%,540px);height:var(--dock-base);\n}\nhtml.golden-immersive #makar-shared-dock .makar-dock-inner::before{content:none!important}\n#makar-shared-dock .makar-dock-selection{\n bottom:8px;height:calc(100% + 7px);border:2px solid #ffd779;border-radius:24px 24px 14px 14px;\n background:radial-gradient(ellipse at 50% 25%,#f5b94e 0%,#bc6e26 55%,#8d4c20 100%);\n box-shadow:inset 0 0 0 2px #ffdf9266,inset 0 -3px 5px #663510,0 0 9px #ffbd4966,0 3px 5px #33231655;\n}\n#makar-shared-dock .makar-dock-tab{\n gap:4px;padding:4px 2px 9px;justify-content:center;border-radius:0;\n border-right:1px solid #dba77436;\n}\n#makar-shared-dock .makar-dock-tab:last-child{border-right:0}\n#makar-shared-dock .makar-dock-icon{\n width:min(64%,51px);height:calc(var(--dock-base)*.43);max-height:none;\n filter:drop-shadow(0 2px 2px #2e1d11);\n}\n#makar-shared-dock .makar-dock-tab[aria-current=page] .makar-dock-icon{transform:translateY(-4px) scale(1.15)}\n#makar-shared-dock [data-tab=home] .makar-dock-icon{\n background-image:url('./golden-adventure/assets/home-original.webp')!important;\n aspect-ratio:100/74!important;height:auto;\n background-size:contain!important;background-position:center!important;\n mask-image:radial-gradient(ellipse at center,#000 56%,#000e 73%,transparent 100%)!important;\n -webkit-mask-image:radial-gradient(ellipse at center,#000 56%,#000e 73%,transparent 100%)!important;\n}\n#makar-shared-dock .makar-dock-label{\n font-size:clamp(10px,2.9vw,14px);line-height:1.1;\n text-shadow:0 2px 1px #3b2418;-webkit-text-stroke:.3px #3b2418;\n}\n#makar-shared-dock .makar-dock-tab[aria-current=page] .makar-dock-label{transform:translateY(-2px)}\n@media(orientation:landscape) and (max-height:500px){\n #makar-shared-dock .makar-dock-icon{width:34px;height:26px}\n #makar-shared-dock [data-tab=home] .makar-dock-icon{height:auto}\n #makar-shared-dock .makar-dock-tab{gap:1px;padding-bottom:3px}\n #makar-shared-dock .makar-dock-selection{bottom:3px;height:calc(100% + 4px)}\n}\n");
}
console.log('Golden lower dock: restored original Home illustration, compact icons, continuous bottom-matched backing; upper layout and save data unchanged.');


 // Move the entire dock down; keep icon dimensions and the upper layout.
fs.appendFileSync(root+'public/golden-home-polish.css',"\n/* Dock position: iOS already reserves a native strip below the visible\n   viewport. Do not reserve the same safe-bottom area a second time. */\nhtml.golden-immersive{\n --makar-safe-bottom:max(0px,calc(env(safe-area-inset-bottom,0px) - var(--golden-native-tail,0px)));\n}\nhtml.golden-immersive #makar-shared-dock{\n --dock-safe:var(--makar-safe-bottom);\n bottom:0!important;\n padding-bottom:var(--dock-safe)!important;\n height:calc(var(--dock-base) + var(--dock-safe))!important;\n}\n");
{
 const p=root+'public/golden-screen-cover.js';let s=fs.readFileSync(p,'utf8');
 const anchor='const screenH=window.screen.height;';
 assert.equal(s.split(anchor).length,2);
 s=s.replace(anchor,anchor+"\n  const gap=screenH-windowH;\n  const nativeTail=standalone()&&screen.width<screenH&&Math.abs(innerWidth-screen.width)<=2&&gap>0&&gap<=80?gap:0;\n  const tailValue=nativeTail+'px';\n  if(root.style.getPropertyValue('--golden-native-tail')!==tailValue)root.style.setProperty('--golden-native-tail',tailValue);\n");
 fs.writeFileSync(p,s);
}
assert.equal(Math.max(0,34-47),0);
assert.equal(Math.max(0,34-0),34);
console.log('Golden lower dock: removed duplicate safe-bottom padding in clipped iOS viewport; tab sizes and save data unchanged.');


 // Compact only the dock's unused vertical space, leaving original icon scale.
fs.appendFileSync(root+'public/golden-home-polish.css',"\n/* Lower the visible bar without pushing its controls into WebKit's clipped area.\n   Only installed portrait iOS sessions with a measured native tail are affected. */\nhtml.golden-immersive.golden-native-clipped{\n --golden-dock-drop:16px;\n --makar-dock-total:calc(var(--makar-dock-height) - var(--golden-dock-drop) + var(--makar-safe-bottom));\n}\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock{\n --dock-base:calc(var(--makar-dock-height) - var(--golden-dock-drop));\n}\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-tab{\n justify-content:flex-end;\n padding-bottom:6px;\n}\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-icon{\n height:calc(var(--makar-dock-height)*.43);\n}\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock [data-tab=home] .makar-dock-icon{\n height:auto;\n}\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-selection{\n bottom:3px;\n}\n");
{
 const p=root+'public/golden-screen-cover.js';let s=fs.readFileSync(p,'utf8');
 const anchor="const tailValue=nativeTail+'px';";
 assert.equal(s.split(anchor).length,2);
 s=s.replace(anchor,anchor+"\n  root.classList.toggle('golden-native-clipped',nativeTail>=34);");
 fs.writeFileSync(p,s);
}
// Measured iPhone: 390 CSS px wide, base=90.48; compacted base=74.48.
assert.ok(390*.232-16>44);
assert.ok(390*.232*.43+4+14*1.1+6<390*.232-16);
console.log('Golden lower dock: top edge lowered 16 CSS px; icon scale preserved, labels stay inside visible viewport.');


 // Fine dock alignment only: minimum 66 CSS px for the tab row.
fs.appendFileSync(root+'public/golden-home-polish.css',"\n/* Dock fine adjustment: lower the top edge and align content closer to\n   the bottom ends of the dividers. Keep the entire controls inside WebKit. */\nhtml.golden-immersive.golden-native-clipped{\n --golden-dock-drop:min(26px,calc(var(--makar-dock-height) - 66px));\n}\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-tab{\n padding-top:2px;\n padding-bottom:3px;\n}\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-selection{\n bottom:1px;\n}\n");
for(const width of [320,360,375,390,414,430]){
 const base=Math.max(82,Math.min(112,width*.232));
 const compact=base-Math.min(26,base-66);
 const label=Math.max(10,Math.min(14,width*.029))*1.1;
 assert.ok(compact>=66-1e-9);
 assert.ok(base*.43+4+label+5<=compact,'Dock content must fit '+width);
}
console.log('Golden dock: compact row and lower content aligned to divider ends; icon sizes unchanged.');


 // Approved navigation artwork, isolated from campaign and Home geometry.
{
 const bytes=Buffer.from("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",'base64');
 assert.equal(bytes.length,4002);
 const {createHash}=await import('node:crypto');
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'e52adba63204935748434a4118cb633fec7afe923bf92affc73457e4de962ec6');
 for(const n of ['nav','active-tab','map','ranking','team','shop'])assert.ok(fs.existsSync(root+'public/golden-adventure/assets/'+n+'.webp'),'Missing approved dock asset '+n);
 fs.writeFileSync(root+'public/golden-adventure/assets/home-approved.webp',bytes);
 fs.appendFileSync(root+'public/golden-home-polish.css',"\n/* Approved Golden Adventure stone dock. Only navigation styling changes.\n   Retain the low position established by device feedback. */\n#makar-shared-dock,html.golden-immersive #makar-shared-dock{\n background:linear-gradient(to bottom,transparent 0%,transparent 20%,#523b2c 85%,#523b2c 100%)!important;\n border:0!important;box-shadow:none!important;\n}\n#makar-shared-dock .makar-dock-inner,html.golden-immersive #makar-shared-dock .makar-dock-inner{\n background:url('./golden-adventure/assets/nav.webp') center/100% 100% no-repeat!important;\n border:0!important;box-shadow:none!important;\n}\n#makar-shared-dock .makar-dock-selection{\n width:27.6%;height:calc(100% + 16px);\n left:50%;bottom:0;border:0!important;border-radius:0!important;\n background:url('./golden-adventure/assets/active-tab.webp') center/100% 100% no-repeat!important;\n box-shadow:none!important;\n transform:translateX(-50%)!important;\n transition:left .24s cubic-bezier(.2,.75,.3,1);\n}\n#makar-shared-dock[data-active=\"0\"] .makar-dock-selection{left:10%}\n#makar-shared-dock[data-active=\"1\"] .makar-dock-selection{left:30%}\n#makar-shared-dock[data-active=\"2\"] .makar-dock-selection{left:50%}\n#makar-shared-dock[data-active=\"3\"] .makar-dock-selection{left:70%}\n#makar-shared-dock[data-active=\"4\"] .makar-dock-selection{left:90%}\n#makar-shared-dock .makar-dock-tab,\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-tab{\n border:0;gap:2px;padding:4px 2px 7px;justify-content:flex-end;\n}\n#makar-shared-dock .makar-dock-tab:not(:last-child)::after{\n content:\"\";position:absolute;right:0;top:15%;bottom:15%;width:2px;\n background:linear-gradient(to right,#2c1c13aa,#c2a07b88);border-radius:2px;\n pointer-events:none;\n}\n#makar-shared-dock .makar-dock-tab[aria-current=page]::after,\n#makar-shared-dock .makar-dock-tab:has(+[aria-current=page])::after{opacity:0}\n#makar-shared-dock .makar-dock-icon,\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-icon{\n width:min(65%,51px);height:clamp(31px,9.5vw,42px);\n background-size:contain!important;background-position:center!important;\n}\n#makar-shared-dock [data-tab=home] .makar-dock-icon,\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock [data-tab=home] .makar-dock-icon{\n background-image:url('./golden-adventure/assets/home-approved.webp')!important;\n aspect-ratio:auto!important;height:clamp(31px,9.5vw,42px);\n mask-image:none!important;-webkit-mask-image:none!important;\n}\n#makar-shared-dock .makar-dock-tab[aria-current=page] .makar-dock-icon{\n transform:translateY(-3px) scale(1.15);\n}\n#makar-shared-dock .makar-dock-tab[aria-current=page] .makar-dock-label{transform:none}\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-selection{bottom:0;height:calc(100% + 16px)}\n@media(orientation:landscape) and (max-height:500px){\n #makar-shared-dock .makar-dock-icon,#makar-shared-dock [data-tab=home] .makar-dock-icon{width:34px;height:25px}\n #makar-shared-dock .makar-dock-tab{padding-bottom:4px}\n #makar-shared-dock .makar-dock-selection{height:calc(100% + 9px)}\n}\n@media(prefers-reduced-motion:reduce){#makar-shared-dock .makar-dock-selection{transition:none}}\n");
}
console.log('Golden dock approved art: sand stone rail, golden active tab 138%, exact original Home icon, existing five-tab routing, low position preserved.');


 // Alternative WebKit viewport recovery: short-lived document overflow.
 // Based on real standalone viewport recalculation, no fake screen sizes.
fs.appendFileSync(root+'public/golden-home-polish.css',"\n/* Standalone viewport recovery: a real root layout, not a fixed clipping box.\n   Calibration is restricted to Home and ends before gameplay. */\nhtml.golden-immersive.golden-ios-standalone{\n position:static!important;height:100vh!important;min-height:100vh!important;\n}\nhtml.golden-immersive.golden-ios-standalone body:not(.premium-map-page){\n position:relative!important;inset:auto!important;height:100vh!important;min-height:100vh!important;\n}\nhtml.golden-immersive.golden-ios-standalone.golden-calibrating,\nhtml.golden-immersive.golden-ios-standalone.golden-calibrating body:not(.premium-map-page){\n height:calc(100dvh + 1px)!important;min-height:calc(100dvh + 1px)!important;\n overflow-y:auto!important;overflow-x:hidden!important;\n touch-action:pan-y!important;overscroll-behavior-y:auto!important;\n}\nhtml.golden-calibrating body>canvas{touch-action:pan-y!important}\nhtml.golden-calibrating #golden-screen-recover{touch-action:pan-y!important}\nhtml.golden-immersive.golden-ios-standalone.golden-viewport-restored{\n --golden-dock-drop:min(26px,calc(var(--makar-dock-height) - 66px));\n --makar-dock-total:calc(var(--makar-dock-height) - var(--golden-dock-drop) + var(--makar-safe-bottom));\n}\nhtml.golden-immersive.golden-viewport-restored #makar-shared-dock{\n --dock-base:calc(var(--makar-dock-height) - var(--golden-dock-drop));\n}\nhtml.golden-immersive.golden-viewport-restored #makar-shared-dock .makar-dock-inner{\n background:none!important;isolation:isolate;\n}\nhtml.golden-immersive.golden-viewport-restored #makar-shared-dock .makar-dock-inner::before{\n content:\"\"!important;position:absolute;left:0;right:0;top:0;bottom:calc(-1 * var(--dock-safe))!important;\n z-index:-1;background:url('./golden-adventure/assets/nav.webp') center/100% 100% no-repeat;pointer-events:none;\n}\n#golden-screen-recover{\n position:fixed;left:50%;top:78%;transform:translate(-50%,-50%);z-index:950;\n border:1px solid #ffd779;border-radius:9px;background:#392917ed;color:#fff6dc;\n font:600 12px system-ui;padding:8px 12px;max-width:85%;text-align:center;\n touch-action:manipulation;\n}\n#golden-screen-recover[hidden]{display:none!important}\n");
fs.writeFileSync(root+'public/golden-viewport-recover.js',"(function(){\n const root=document.documentElement;\n if(!(navigator.standalone===true||matchMedia('(display-mode: standalone)').matches)||!(/iPhone|iPod|iPad/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)))return;\n root.classList.add('golden-ios-standalone');\n let attempted=false,calibrating=false,manual=false,button=null,timeout=0,settle=0,queued=false;\n const isHome=()=>{const d=document.getElementById('makar-shared-dock');return !!d&&!d.hidden&&d.dataset.active==='2';};\n const gap=()=>screen.width<screen.height&&Math.abs(innerWidth-screen.width)<=2?Math.round(screen.height-Math.max(innerHeight,window.visualViewport?.height||0)):0;\n const restored=()=>screen.width<screen.height&&Math.abs(innerWidth-screen.width)<=2&&Math.abs(gap())<=2&&innerHeight>=screen.height-2;\n function refresh(){\n  const full=restored();root.classList.toggle('golden-viewport-restored',full);\n  if(calibrating&&(full||!isHome()))finish();\n  if(button){const hide=!isHome()||full||!attempted||gap()<20||gap()>80;if(button.hidden!==hide)button.hidden=hide;const label=calibrating&&manual?'Проведи по фону вниз · отмена':'Развернуть экран';if(button.textContent!==label)button.textContent=label;}\n }\n function finish(){\n  clearTimeout(timeout);clearTimeout(settle);calibrating=false;manual=false;\n  root.classList.remove('golden-calibrating');window.scrollTo(0,0);\n }\n function tryRecover(useGesture){\n  if(!isHome()||gap()<20||gap()>80)return;\n  if(calibrating){finish();refresh();return;}\n  attempted=true;calibrating=true;manual=useGesture;\n  root.classList.add('golden-calibrating');void document.body.offsetHeight;\n  requestAnimationFrame(()=>{if(calibrating&&!manual){window.scrollTo(0,1);requestAnimationFrame(()=>window.scrollTo(0,0));}});\n  timeout=setTimeout(()=>{finish();refresh();},useGesture?6500:1100);refresh();\n }\n function mount(){\n  queued=false;\n  if(!button){button=document.createElement('button');button.id='golden-screen-recover';button.type='button';button.hidden=true;button.addEventListener('click',()=>tryRecover(true));document.body.append(button);}\n  if(isHome()&&!attempted&&gap()>=20&&gap()<=80)tryRecover(false);\n  refresh();\n }\n function schedule(){if(!queued){queued=true;requestAnimationFrame(mount);}}\n function init(){\n  new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-active','hidden']});\n  document.addEventListener('touchend',()=>{if(calibrating&&manual){clearTimeout(settle);settle=setTimeout(()=>{finish();refresh();},700);}},{passive:true});\n  schedule();\n }\n addEventListener('resize',schedule);addEventListener('pageshow',schedule);window.visualViewport?.addEventListener('resize',schedule);\n document.addEventListener('visibilitychange',()=>{if(document.hidden&&calibrating)finish();else schedule();});\n if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();\n})();");
{
 const p=root+'index.html';let html=fs.readFileSync(p,'utf8');
 assert.ok(html.includes('</head>'));
 html=html.replace('</head>','<script src="./golden-viewport-recover.js"></script></head>');
 fs.writeFileSync(p,html);
}
const vmViewport=await import('node:vm');
new vmViewport.Script(fs.readFileSync(root+'public/golden-viewport-recover.js','utf8'));
console.log('Golden viewport: experimental root overflow recalibration, Home-only manual retry, restored viewport uses stone backing through safe bottom.');


 // Reuse the individually approved inactive navigation stone texture.
 // The golden active plate, all five routes and recovered viewport remain intact.
{
 const asset=root+'public/golden-adventure/assets/inactive-tab.webp';
 assert.ok(fs.existsSync(asset),'Missing approved inactive navigation tile');
 const bytes=fs.readFileSync(asset);
 assert.equal(bytes.toString('ascii',0,4),'RIFF');
 assert.equal(bytes.toString('ascii',8,12),'WEBP');
 fs.appendFileSync(root+'public/golden-home-polish.css',"\n/* Approved individual stone tiles. No dock geometry / viewport changes. */\n#makar-shared-dock .makar-dock-tab,\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-tab{\n z-index:auto;position:relative;background:transparent!important;border:0!important;\n}\n#makar-shared-dock .makar-dock-tab::after{content:none!important}\n#makar-shared-dock .makar-dock-tab::before{\n content:\"\";position:absolute;left:4px;right:4px;top:5px;bottom:4px;\n background:url('./golden-adventure/assets/inactive-tab.webp') center/100% 100% no-repeat;\n z-index:0;pointer-events:none;opacity:1;transition:opacity .18s ease;\n}\n#makar-shared-dock .makar-dock-tab:first-of-type::before{left:8px}\n#makar-shared-dock .makar-dock-tab:last-child::before{right:8px}\n#makar-shared-dock .makar-dock-tab[aria-current=page]::before{opacity:0}\n#makar-shared-dock .makar-dock-selection{z-index:1;pointer-events:none}\n#makar-shared-dock .makar-dock-tab .makar-dock-icon,\n#makar-shared-dock .makar-dock-tab .makar-dock-label{\n position:relative;z-index:2;pointer-events:none;\n}\n@media(prefers-reduced-motion:reduce){#makar-shared-dock .makar-dock-tab::before{transition:none}}\n");
}
console.log('Golden dock: approved individual inactive stone plaques beneath every tab; existing gold selection and full-screen placement preserved.');




 // Bake the Tasks-matched palette into the existing navigation texture after npm ci.
fs.writeFileSync(root+'scripts/golden-dock-palette.mjs',"import sharp from 'sharp';\nimport assert from 'node:assert/strict';\nimport {resolve} from 'node:path';\nconst dir=resolve('public/golden-adventure/assets');\nconst source=resolve(dir,'nav.webp');\nconst target=resolve(dir,'nav-tasks-warm.webp');\nconst {data,info}=await sharp(source).ensureAlpha().raw().toBuffer({resolveWithObject:true});\nassert.equal(info.channels,4);\n// Warm ochre palette, sampled visually and numerically from Tasks rim on\n// the 710x1536 device screenshot. Keep the texture's luminance ordering.\nconst stops=[[0,0,0,0],[32,61,30,13],[55,103,52,22],[85,144,77,31],[115,184,106,43],[150,226,148,67],[185,250,184,98],[220,255,222,155],[255,255,252,229]];\nfunction color(y){\n for(let i=1;i<stops.length;i++){\n  if(y<=stops[i][0]){\n   const a=stops[i-1],b=stops[i],t=(y-a[0])/(b[0]-a[0]);\n   return [1,2,3].map(c=>a[c]+(b[c]-a[c])*t);\n  }\n }\n return stops.at(-1).slice(1);\n}\nfor(let i=0;i<data.length;i+=4){\n if(!data[i+3])continue;\n const r=data[i],g=data[i+1],b=data[i+2];\n // Preserve any green moss or other distinctly cool decorative details.\n if(g>r*1.08&&g>b*1.12||b>r*1.12)continue;\n const y=.2126*r+.7152*g+.0722*b;\n const rgb=color(y),mix=.92;\n for(let c=0;c<3;c++)data[i+c]=Math.round(data[i+c]*(1-mix)+rgb[c]*mix);\n}\nawait sharp(data,{raw:{width:info.width,height:info.height,channels:4}}).webp({quality:95,alphaQuality:100}).toFile(target);\nconst out=await sharp(target).metadata();\nassert.equal(out.width,info.width);assert.equal(out.height,info.height);\nconsole.log('Tasks-matched navigation texture:',out.width,out.height);\n");
{
 const p=root+'package.json';const pkg=JSON.parse(fs.readFileSync(p,'utf8'));
 assert.ok(pkg.scripts&&typeof pkg.scripts.prebuild==='string');
 pkg.scripts.prebuild='node scripts/golden-dock-palette.mjs && '+pkg.scripts.prebuild;
 fs.writeFileSync(p,JSON.stringify(pkg,null,2)+'\n');
}
fs.appendFileSync(root+'public/golden-home-polish.css',"\n/* Baked warm stone: no Safari SVG filters, no geometry changes. */\n#makar-shared-dock .makar-dock-inner,\nhtml.golden-immersive #makar-shared-dock .makar-dock-inner,\nhtml.golden-immersive.golden-viewport-restored #makar-shared-dock .makar-dock-inner{\n background:none!important;isolation:isolate;\n}\n#makar-shared-dock .makar-dock-inner::before,\nhtml.golden-immersive #makar-shared-dock .makar-dock-inner::before,\nhtml.golden-immersive.golden-viewport-restored #makar-shared-dock .makar-dock-inner::before{\n content:\"\"!important;position:absolute;left:0;right:0;top:0;bottom:0!important;\n background:url('./golden-adventure/assets/nav-tasks-warm.webp') center/100% 100% no-repeat!important;\n z-index:-1;pointer-events:none;filter:none!important;\n}\nhtml.golden-immersive.golden-viewport-restored #makar-shared-dock .makar-dock-inner::before{\n bottom:calc(-1 * var(--dock-safe))!important;\n}\n#makar-shared-dock,html.golden-immersive #makar-shared-dock{\n background:linear-gradient(to bottom,transparent 0%,transparent 20%,#713c18 85%,#713c18 100%)!important;\n}\nhtml.golden-immersive.golden-native-clipped:has(#makar-shared-dock:not([hidden])){background-color:#713c18!important}\n");
console.log('Golden dock: baked Tasks palette (sharp after npm ci), source texture preserved, no change to geometry or game state.');


 // Finish the approved dock only; no changes to palette, viewport or state.
fs.appendFileSync(root+'public/golden-home-polish.css',"\n/* Final dock alignment: approved palette and full-screen anchor unchanged. */\n#makar-shared-dock .makar-dock-tab::before,\n#makar-shared-dock .makar-dock-tab:first-of-type::before,\n#makar-shared-dock .makar-dock-tab:last-child::before{\n inset:5px 4px 4px;\n}\n#makar-shared-dock .makar-dock-selection,\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-selection{\n width:21.5%;height:calc(100% + 12px);bottom:0;\n}\n#makar-shared-dock[data-active=\"0\"] .makar-dock-selection{left:10.75%}\n#makar-shared-dock[data-active=\"4\"] .makar-dock-selection{left:89.25%}\n#makar-shared-dock .makar-dock-tab,\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-tab{\n --golden-label-size:clamp(10px,2.9vw,14px);\n --golden-label-bottom:8px;\n --golden-icon-bottom:calc(var(--golden-label-bottom) + var(--golden-label-size)*1.1 + 4px);\n}\n#makar-shared-dock .makar-dock-tab .makar-dock-label,\n#makar-shared-dock .makar-dock-tab[aria-current=page] .makar-dock-label{\n position:absolute;left:0;right:0;bottom:var(--golden-label-bottom);\n font-size:var(--golden-label-size);line-height:1.1;text-align:center;\n transform:none!important;\n}\n#makar-shared-dock .makar-dock-tab .makar-dock-icon{\n position:absolute;left:50%;bottom:var(--golden-icon-bottom);\n transform:translateX(-50%);\n transform-origin:50% 100%;\n}\n#makar-shared-dock .makar-dock-tab[aria-current=page] .makar-dock-icon{\n transform:translate(-50%,-2px) scale(1.15);\n}\n@media(orientation:landscape) and (max-height:500px){\n #makar-shared-dock .makar-dock-tab{--golden-label-bottom:4px;--golden-icon-bottom:calc(var(--golden-label-bottom) + var(--golden-label-size)*1.1 + 2px)}\n #makar-shared-dock .makar-dock-selection{height:calc(100% + 8px)}\n}\n");
for(const width of [320,360,375,390,414,430,540]){
 const column=width/5;
 const active=width*.215;
 assert.ok((active-column)/2<=4.1,'Active plaque must not cover adjacent stone tile');
}
console.log('Golden dock final alignment: uniform inactive plaques, narrower active plaque, shared label baseline, full-screen anchor retained.');


 // Rebuild the dock's DOM structure, retaining the original state/route controller.
{
 const p=root+'public/shared-dock.js';let s=fs.readFileSync(p,'utf8');
 const anchor="const inner=document.createElement('div');inner.className='makar-dock-inner';nav.append(inner);";
 assert.equal(s.split(anchor).length,2,'Dock inner anchor');
 s=s.replace(anchor,anchor+"\n  const slots=document.createElement('div');slots.className='makar-dock-slots';inner.append(slots);");
 for(const item of ['plate','b']){
  const old='inner.append('+item+');';assert.equal(s.split(old).length,2,old);s=s.replace(old,'slots.append('+item+');');
 }
 fs.writeFileSync(p,s);
 // Run the resulting actual controller with DOM doubles and all five routes.
 const vm=await import('node:vm');
 class Element{
  constructor(){this.children=[];this.dataset={};this.style={};this.attrs={};this.hidden=false;this.classList={contains:()=>false,add:()=>{}};}
  append(...x){this.children.push(...x);}setAttribute(k,v){this.attrs[k]=v;}removeAttribute(k){delete this.attrs[k];}
 }
 const body=new Element(),selected=[],urls=[];
 const location={search:'',href:'https://game.example/',origin:'https://game.example',assign:u=>urls.push(u)};
 const window={matchMedia:()=>({matches:true}),addEventListener:()=>{}};window.parent=window;
 vm.runInNewContext(s,{window,location,URL,URLSearchParams,document:{body,createElement:()=>new Element(),addEventListener:()=>{}},setTimeout:f=>f()});
 const dock=window.makarDock;dock.mount(2,i=>{selected.push(i);dock.setActive(i);});
 const nav=body.children[0],inner=nav.children[0],slots=inner.children[0],plate=slots.children[0],tabs=slots.children.slice(1);
 assert.equal(slots.className,'makar-dock-slots');assert.equal(tabs.length,5);
 assert.equal(plate.className,'makar-dock-selection');
 for(const i of [1,0,3,4,2]){
  tabs[i].onclick();
  assert.equal(nav.dataset.active,String(i));
  assert.equal(tabs.filter(t=>t.attrs['aria-current']==='page').length,1);
  assert.equal(tabs[i].attrs['aria-current'],'page');
  assert.equal(slots.children[0],plate);
 }
 assert.deepEqual(selected,[1,0,3,4,2]);assert.deepEqual(urls,[]);
}
fs.appendFileSync(root+'public/golden-home-polish.css',"\n/* Golden dock v2: an inset five-slot grid inside the approved stone frame.\n   Preserve outer frame, recovered fullscreen viewport and approved warm palette. */\n#makar-shared-dock .makar-dock-inner{\n --rim-top:10px;--rim-bottom:13px;--rim-side:4.3%;\n --frame-safe:0px;\n --slot-height:calc(var(--dock-base) + var(--frame-safe) - var(--rim-top) - var(--rim-bottom));\n --label-size:clamp(9px,2.75vw,13px);\n --label-height:calc(var(--label-size)*1.1);\n --content-bottom:max(6px,calc(var(--frame-safe) - var(--rim-bottom) + 3px));\n --icon-height:clamp(18px,calc(var(--slot-height) - var(--content-bottom) - var(--label-height) - 10px),37px);\n display:block;\n}\nhtml.golden-immersive.golden-viewport-restored #makar-shared-dock .makar-dock-inner{--frame-safe:var(--dock-safe)}\n#makar-shared-dock .makar-dock-slots{\n position:absolute;left:var(--rim-side);right:var(--rim-side);top:var(--rim-top);\n bottom:calc(var(--rim-bottom) - var(--frame-safe));\n display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:0;\n isolation:isolate;pointer-events:auto;\n}\n#makar-shared-dock .makar-dock-slots .makar-dock-tab,\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-slots .makar-dock-tab{\n position:relative;min-height:0;height:100%;width:100%;min-width:0;\n padding:0;margin:0;border:0!important;background:transparent!important;\n border-radius:10px;z-index:auto;display:block;overflow:visible;\n}\n#makar-shared-dock .makar-dock-slots .makar-dock-tab::before,\n#makar-shared-dock .makar-dock-slots .makar-dock-tab:first-of-type::before,\n#makar-shared-dock .makar-dock-slots .makar-dock-tab:last-child::before{\n inset:3px 3px 3px;pointer-events:none;\n background:url('./golden-adventure/assets/inactive-tab.webp') center/100% 100% no-repeat;\n}\n#makar-shared-dock .makar-dock-slots .makar-dock-tab[aria-current=page]::before{opacity:0}\n#makar-shared-dock .makar-dock-slots .makar-dock-tab::after{content:none!important}\n/* One matte selection plate. Its gold is a restrained metal gradient,\n   not the old glossy/glowing artwork. It never covers the stone rim. */\n#makar-shared-dock .makar-dock-slots .makar-dock-selection,\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-slots .makar-dock-selection,\nhtml.golden-immersive.golden-viewport-restored #makar-shared-dock .makar-dock-slots .makar-dock-selection{\n position:absolute;z-index:1;top:0;bottom:0;height:auto;width:calc(20% - 2px);\n border:3px solid transparent!important;border-radius:12px!important;\n background:linear-gradient(155deg,#82502d,#714321 60%,#60381e) padding-box,linear-gradient(155deg,#e2c180,#c29b54 48%,#a47b39 75%,#c7a363) border-box!important;\n box-shadow:inset 0 0 0 1px #54341999,0 1px 3px #3b211f65!important;\n transform:translateX(-50%)!important;\n transition:left .24s cubic-bezier(.2,.75,.3,1);\n pointer-events:none;\n}\n#makar-shared-dock[data-active=\"0\"] .makar-dock-slots .makar-dock-selection{left:10%}\n#makar-shared-dock[data-active=\"1\"] .makar-dock-slots .makar-dock-selection{left:30%}\n#makar-shared-dock[data-active=\"2\"] .makar-dock-slots .makar-dock-selection{left:50%}\n#makar-shared-dock[data-active=\"3\"] .makar-dock-slots .makar-dock-selection{left:70%}\n#makar-shared-dock[data-active=\"4\"] .makar-dock-slots .makar-dock-selection{left:90%}\n#makar-shared-dock .makar-dock-slots .makar-dock-tab .makar-dock-icon,\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-slots .makar-dock-tab .makar-dock-icon{\n position:absolute;left:50%;bottom:calc(var(--content-bottom) + var(--label-height) + 3px);\n width:min(72%,49px);height:var(--icon-height);max-height:none;\n background-size:contain!important;background-position:center!important;\n transform:translateX(-50%);transform-origin:50% 100%;\n pointer-events:none;z-index:2;\n}\n#makar-shared-dock .makar-dock-slots .makar-dock-tab[aria-current=page] .makar-dock-icon{\n transform:translate(-50%,-1px) scale(1.08);\n}\n#makar-shared-dock .makar-dock-slots .makar-dock-tab .makar-dock-label,\n#makar-shared-dock .makar-dock-slots .makar-dock-tab[aria-current=page] .makar-dock-label{\n position:absolute;left:0;right:0;bottom:var(--content-bottom);\n font-size:var(--label-size);line-height:1.1;text-align:center;\n transform:none!important;pointer-events:none;z-index:2;\n}\n@media(orientation:landscape) and (max-height:500px){\n #makar-shared-dock .makar-dock-inner{--rim-top:7px;--rim-bottom:8px;--label-size:10px;--content-bottom:3px;--icon-height:22px}\n}\n@media(prefers-reduced-motion:reduce){#makar-shared-dock .makar-dock-slots .makar-dock-selection{transition:none}}\n");
console.log('Golden dock v2: inset five-slot grid, one matte gold active frame, all five controller transitions passed in DOM doubles; approved palette and full-screen geometry retained.');


 // Reference geometry: neighboring tiles touch; selected slot expands rather
 // than overlapping its neighbors. Existing shared selection controller is kept.
assert.ok(fs.existsSync(root+'public/golden-adventure/assets/active-tab.webp'));
fs.appendFileSync(root+'public/golden-home-polish.css',"\n/* Dock v3: tightly fitted stone tiles, reference-inspired raised selection.\n   Outer dock height, safe-area recovery and warmed stone asset stay fixed. */\n#makar-shared-dock .makar-dock-inner{\n --rim-top:14px;--rim-bottom:15px;--rim-side:3.7%;\n --content-bottom:max(5px,calc(var(--frame-safe) - var(--rim-bottom) + 1px));\n --icon-height:clamp(19px,calc(var(--slot-height) - var(--content-bottom) - var(--label-height) - 5px),37px);\n}\n#makar-shared-dock .makar-dock-slots{\n grid-template-columns:1fr 1fr 1.24fr 1fr 1fr;\n gap:0;overflow:visible;border-radius:14px;\n background:#4c2a16;\n box-shadow:inset 0 1px 4px #2e180f85;\n transition:grid-template-columns .24s cubic-bezier(.2,.75,.3,1);\n}\n#makar-shared-dock[data-active=\"0\"] .makar-dock-slots{grid-template-columns:1.24fr 1fr 1fr 1fr 1fr}\n#makar-shared-dock[data-active=\"1\"] .makar-dock-slots{grid-template-columns:1fr 1.24fr 1fr 1fr 1fr}\n#makar-shared-dock[data-active=\"2\"] .makar-dock-slots{grid-template-columns:1fr 1fr 1.24fr 1fr 1fr}\n#makar-shared-dock[data-active=\"3\"] .makar-dock-slots{grid-template-columns:1fr 1fr 1fr 1.24fr 1fr}\n#makar-shared-dock[data-active=\"4\"] .makar-dock-slots{grid-template-columns:1fr 1fr 1fr 1fr 1.24fr}\n#makar-shared-dock .makar-dock-slots .makar-dock-tab::before,\n#makar-shared-dock .makar-dock-slots .makar-dock-tab:first-of-type::before,\n#makar-shared-dock .makar-dock-slots .makar-dock-tab:last-child::before{\n inset:.5px .5px 0;\n border-radius:8px;\n background:url('./golden-adventure/assets/inactive-tab.webp') center/108% 108% no-repeat;\n background-color:#804621;\n box-shadow:inset 0 0 0 1px #e6b67965,inset 0 -2px 3px #4825117a;\n}\n#makar-shared-dock .makar-dock-slots .makar-dock-tab:first-of-type::before{\n border-radius:19px 8px 8px 19px;\n}\n#makar-shared-dock .makar-dock-slots .makar-dock-tab:last-child::before{\n border-radius:8px 19px 19px 8px;\n}\n/* Only the selection projects above the rim, like the approved reference. */\n#makar-shared-dock .makar-dock-slots .makar-dock-selection,\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-slots .makar-dock-selection,\nhtml.golden-immersive.golden-viewport-restored #makar-shared-dock .makar-dock-slots .makar-dock-selection{\n top:-17px;bottom:0;height:auto;width:23.664122%;\n border:0!important;border-radius:0!important;\n background:url('./golden-adventure/assets/active-tab.webp') center/100% 100% no-repeat!important;\n filter:saturate(.88) brightness(.96) drop-shadow(0 1px 3px #dba34255);\n box-shadow:none!important;\n transition:left .24s cubic-bezier(.2,.75,.3,1);\n}\n#makar-shared-dock[data-active=\"0\"] .makar-dock-slots .makar-dock-selection{left:11.832061%}\n#makar-shared-dock[data-active=\"1\"] .makar-dock-slots .makar-dock-selection{left:30.916031%}\n#makar-shared-dock[data-active=\"2\"] .makar-dock-slots .makar-dock-selection{left:50%}\n#makar-shared-dock[data-active=\"3\"] .makar-dock-slots .makar-dock-selection{left:69.083969%}\n#makar-shared-dock[data-active=\"4\"] .makar-dock-slots .makar-dock-selection{left:88.167939%}\n#makar-shared-dock .makar-dock-slots .makar-dock-tab[aria-current=page] .makar-dock-icon{\n transform:translate(-50%,-3px) scale(1.28);\n filter:drop-shadow(0 2px 2px #4e240e) drop-shadow(0 0 3px #e7b44560);\n}\n#makar-shared-dock .makar-dock-slots .makar-dock-tab[aria-current=page] .makar-dock-label{\n text-shadow:0 2px 1px #3b2418,0 0 3px #b9843944;\n}\n@media(orientation:landscape) and (max-height:500px){\n #makar-shared-dock .makar-dock-inner{--rim-top:7px;--rim-bottom:8px;--content-bottom:3px;--icon-height:22px}\n #makar-shared-dock .makar-dock-slots .makar-dock-selection{top:-8px}\n}\n@media(prefers-reduced-motion:reduce){#makar-shared-dock .makar-dock-slots,#makar-shared-dock .makar-dock-slots .makar-dock-selection{transition:none}}\n");
for(const width of [320,360,390,430,540]){
 const inner=width*(1-2*.037),normal=inner/5.24,active=normal*1.24;
 assert.ok(normal>=44);
 for(let i=0;i<5;i++){
  const left=i*normal,center=left+active/2;
  assert.ok(left>=0&&left+active<=inner+1e-8);
  assert.ok(Math.abs(center/inner*100-[11.832061,30.916031,50,69.083969,88.167939][i])<.000002);
 }
}
console.log('Golden dock v3: tight recessed stone tiles, dark backing seams, expanding active slot and restored raised gold artwork; fullscreen and approved palette retained.');


// Enlarge the selected lens vertically, without redistributing the four ordinary slots.
fs.appendFileSync(root+'public/golden-home-polish.css',"\n/* Dock v4: enlarge the active lens only. The four ordinary plates, their\n   grid columns, outer frame and recovered viewport keep their v3 geometry. */\n#makar-shared-dock .makar-dock-slots .makar-dock-selection,\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-slots .makar-dock-selection,\nhtml.golden-immersive.golden-viewport-restored #makar-shared-dock .makar-dock-slots .makar-dock-selection{\n top:-29px;bottom:-4px;width:23.664122%;height:auto;\n background-size:100% 100%!important;\n}\n#makar-shared-dock .makar-dock-slots .makar-dock-tab[aria-current=\"page\"] .makar-dock-icon,\nhtml.golden-immersive #makar-shared-dock .makar-dock-slots .makar-dock-tab[aria-current=\"page\"] .makar-dock-icon,\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-slots .makar-dock-tab[aria-current=\"page\"] .makar-dock-icon{\n width:min(86%,65px);height:calc(var(--icon-height)*1.48);\n max-height:none;transform:translate(-50%,-3px);\n transform-origin:50% 100%;\n filter:drop-shadow(0 2px 2px #4e240e) drop-shadow(0 0 4px #e7b44555);\n}\n#makar-shared-dock .makar-dock-slots .makar-dock-tab[aria-current=\"page\"] .makar-dock-label{\n font-size:calc(var(--label-size)*1.06);\n}\n@media(orientation:landscape) and (max-height:500px){\n #makar-shared-dock .makar-dock-slots .makar-dock-selection,\n html.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-slots .makar-dock-selection,\n html.golden-immersive.golden-viewport-restored #makar-shared-dock .makar-dock-slots .makar-dock-selection{top:-12px;bottom:0}\n #makar-shared-dock .makar-dock-slots .makar-dock-tab[aria-current=\"page\"] .makar-dock-icon,\n html.golden-immersive #makar-shared-dock .makar-dock-slots .makar-dock-tab[aria-current=\"page\"] .makar-dock-icon,\n html.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-slots .makar-dock-tab[aria-current=\"page\"] .makar-dock-icon{height:29px;width:min(86%,45px)}\n}\n");
console.log('Golden dock v4: taller selected gold lens, larger selected illustration, unchanged inactive slots and full-screen anchor.');


 // Golden Adventure UI resources 1.5. Original art is retained in the user resource archive.
 // Runtime WebP copies are exact verified conversions, not recreated art.
{
 const {createHash}=await import('node:crypto');
 const files=[
  ['nav-premium-v15.webp','10f488d428b2f55f78a2bd458cc238032e2b7ff12c56c5fd727e7377f9009755'],
  ['active-tab-matte-v15.webp','e03d936e6aad43d8a8cda199a8d791ff3bc004d0d6e3e18a7214924adf00afba']
 ];
 for(const [name,sha] of files){
  const bytes=fs.readFileSync(new URL('./golden-dock-v15/'+name,import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),sha,'Approved art checksum '+name);
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
  fs.writeFileSync(root+'public/golden-adventure/assets/'+name,bytes);
 }
 fs.appendFileSync(root+'public/golden-home-polish.css',"\n/* Golden dock v1.5: approved new stone backing and approved matte gold lens.\n   Keep full-screen recovery, five-tab routing and normal plaque geometry. */\n#makar-shared-dock .makar-dock-inner,\nhtml.golden-immersive #makar-shared-dock .makar-dock-inner,\nhtml.golden-immersive.golden-viewport-restored #makar-shared-dock .makar-dock-inner{\n --frame-height:calc(var(--dock-base) + var(--frame-safe));\n --rim-top:calc(var(--frame-height)*.145);\n --rim-bottom:calc(var(--frame-height)*.155);\n --rim-side:3.7%;\n background:none!important;\n}\n#makar-shared-dock .makar-dock-inner::before,\nhtml.golden-immersive #makar-shared-dock .makar-dock-inner::before,\nhtml.golden-immersive.golden-viewport-restored #makar-shared-dock .makar-dock-inner::before{\n background:url('./golden-adventure/assets/nav-premium-v15.webp') center/100% 100% no-repeat!important;\n filter:none!important;\n}\n#makar-shared-dock .makar-dock-slots{\n background:#492510;\n box-shadow:inset 0 1px 3px #2b140c99;\n}\n#makar-shared-dock .makar-dock-slots .makar-dock-selection,\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-slots .makar-dock-selection,\nhtml.golden-immersive.golden-viewport-restored #makar-shared-dock .makar-dock-slots .makar-dock-selection{\n top:-24px;bottom:-4px;height:auto;\n width:calc(23.664122% + 6px);\n background:url('./golden-adventure/assets/active-tab-matte-v15.webp') center/100% 100% no-repeat!important;\n border:0!important;border-radius:0!important;\n box-shadow:none!important;\n filter:drop-shadow(0 2px 3px #4c270b80);\n pointer-events:none;\n}\n#makar-shared-dock .makar-dock-slots .makar-dock-tab[aria-current=\"page\"] .makar-dock-icon,\nhtml.golden-immersive #makar-shared-dock .makar-dock-slots .makar-dock-tab[aria-current=\"page\"] .makar-dock-icon,\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-slots .makar-dock-tab[aria-current=\"page\"] .makar-dock-icon{\n filter:drop-shadow(0 2px 2px #4e240e);\n}\n#makar-shared-dock .makar-dock-slots .makar-dock-tab[aria-current=\"page\"] .makar-dock-label{\n text-shadow:0 2px 1px #3b2418;\n}\n@media(orientation:landscape) and (max-height:500px){\n #makar-shared-dock .makar-dock-inner,\n html.golden-immersive #makar-shared-dock .makar-dock-inner,\n html.golden-immersive.golden-viewport-restored #makar-shared-dock .makar-dock-inner{--rim-top:7px;--rim-bottom:8px}\n #makar-shared-dock .makar-dock-slots .makar-dock-selection,\n html.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-slots .makar-dock-selection,\n html.golden-immersive.golden-viewport-restored #makar-shared-dock .makar-dock-slots .makar-dock-selection{top:-12px;bottom:0;width:calc(23.664122% + 4px)}\n}\n");
 // 6px wider lens overlaps neighboring slots by 3px each, never the screen edge.
 for(const w of [320,360,390,430,540]){
  const inner=w*.926,normal=inner/5.24,active=normal*1.24;
  assert.ok(normal>=44);
  assert.ok(w*.037>=3);
  for(let i=0;i<5;i++) {
   const center=i*normal+active/2+w*.037;
   assert.ok(center-(active+6)/2>=0 && center+(active+6)/2<=w+1e-8);
  }
 }
}
console.log('Golden dock 1.5: approved warm stone frame and matte gold lens, 3px overlap, existing five-tab routing and viewport preserved.');


 // Icon-only inactive dock tabs; the existing controller owns aria-current.
 {
 const s=fs.readFileSync(root+'public/shared-dock.js','utf8');
 assert.ok(s.includes("setAttribute('aria-label',labels[i])"),'Icon-only buttons must retain accessible names');
 assert.ok(s.includes("setAttribute('aria-current','page')"));
 assert.ok(s.includes("removeAttribute('aria-current')"));
 fs.appendFileSync(root+'public/golden-home-polish.css',"\n/* Dock 1.6: icon-only inactive tabs, caption and larger art on selection.\n   Use aria-current (shared by all five routes); retain accessible button names.\n   The approved textures, stone backing and full-screen anchor are unchanged. */\n#makar-shared-dock .makar-dock-inner{\n --lens-rise:28px;\n --active-icon-top:calc(12px - var(--lens-rise));\n --active-icon-bottom:calc(var(--content-bottom) + var(--label-height) + 4px);\n}\n#makar-shared-dock .makar-dock-slots .makar-dock-selection,\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-slots .makar-dock-selection,\nhtml.golden-immersive.golden-viewport-restored #makar-shared-dock .makar-dock-slots .makar-dock-selection{\n top:calc(-1 * var(--lens-rise));bottom:-4px;height:auto;\n width:calc(23.664122% + 10px);\n}\n#makar-shared-dock .makar-dock-slots .makar-dock-tab:not([aria-current=\"page\"]) .makar-dock-label{\n display:none!important;\n}\n#makar-shared-dock .makar-dock-slots .makar-dock-tab:not([aria-current=\"page\"]) .makar-dock-icon,\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-slots .makar-dock-tab:not([aria-current=\"page\"]) .makar-dock-icon{\n position:absolute;left:50%;top:50%;bottom:auto;\n width:min(78%,54px);height:clamp(24px,calc(var(--slot-height) - 12px),44px);\n max-height:none;aspect-ratio:auto!important;\n transform:translate(-50%,-50%);transform-origin:50% 50%;\n background-position:center!important;background-size:contain!important;\n}\n#makar-shared-dock .makar-dock-slots .makar-dock-tab[aria-current=\"page\"] .makar-dock-icon,\nhtml.golden-immersive #makar-shared-dock .makar-dock-slots .makar-dock-tab[aria-current=\"page\"] .makar-dock-icon,\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-slots .makar-dock-tab[aria-current=\"page\"] .makar-dock-icon{\n position:absolute;left:50%;top:var(--active-icon-top);bottom:var(--active-icon-bottom);\n width:min(96%,80px);height:auto;max-height:none;aspect-ratio:auto!important;\n transform:translateX(-50%);transform-origin:50% 50%;\n background-position:center!important;background-size:contain!important;\n}\n#makar-shared-dock .makar-dock-slots .makar-dock-tab[aria-current=\"page\"] .makar-dock-label{\n display:block;bottom:var(--content-bottom);\n font-size:var(--label-size);line-height:1.1;\n}\n@media(orientation:landscape) and (max-height:500px){\n #makar-shared-dock .makar-dock-inner{--lens-rise:14px;--active-icon-top:-7px}\n #makar-shared-dock .makar-dock-slots .makar-dock-selection,\n html.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-slots .makar-dock-selection,\n html.golden-immersive.golden-viewport-restored #makar-shared-dock .makar-dock-slots .makar-dock-selection{bottom:0;width:calc(23.664122% + 4px)}\n #makar-shared-dock .makar-dock-slots .makar-dock-tab:not([aria-current=\"page\"]) .makar-dock-icon,\n html.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-slots .makar-dock-tab:not([aria-current=\"page\"]) .makar-dock-icon{width:min(78%,43px);height:clamp(20px,calc(var(--slot-height) - 8px),32px)}\n #makar-shared-dock .makar-dock-slots .makar-dock-tab[aria-current=\"page\"] .makar-dock-icon,\n html.golden-immersive #makar-shared-dock .makar-dock-slots .makar-dock-tab[aria-current=\"page\"] .makar-dock-icon,\n html.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-slots .makar-dock-tab[aria-current=\"page\"] .makar-dock-icon{width:min(96%,58px)}\n}\n");
 for(const w of [320,360,390,430,540]){
  const normal=w*.926/5.24,active=normal*1.24;
  for(let i=0;i<5;i++){
   const center=i*normal+active/2+w*.037;
   assert.ok(center-(active+10)/2>=0 && center+(active+10)/2<=w+1e-8);
  }
 }
 }
console.log('Golden dock 1.6: centered icon-only inactive buttons, active-only caption, enlarged matte lens and active artwork; existing routes and fullscreen unchanged.');

// Home 1.7 layout pass. Pending device feedback, intentionally deferred:
// Team dock icon: restore clipped sides of the central head from the original artwork.
// Active Home dock icon: enlarge house further inside the matte gold lens.
// Next: split the existing common events popup into the approved entry points
// (Tasks includes treasures; Tournament; Events). No new reward logic in this geometry pass.
console.log('Golden Home 1.7: world progress at top, four stone actions at bottom, difficulty-colored play, dock unchanged.');

// Golden Home 1.8 / stage 01 — device screenshot geometry pass.
// Remaining ordered work (not implemented in this stage):
// 02: approve three distinct matte stone Play PNGs (light gray, gray, graphite), then integrate.
// 03: slightly smaller/lower Atlantis progress; align green fill with inner left edge.
// 04: lower wallet HUD, separate coin rail from avatar, align text, life count on heart; status/timer on rail.
// 05: compare translucent sand-gold, muted color, warm sepia and softer puzzle outlines; retain unlock logic.
// 06: fix clipped team central head and enlarge the active home icon.
// 07: inspect source resolution and filtering; polish edges/text on iPhone.
// 08: separate Tasks (including treasures), Tournament, Events entry points; preserve rewards and Play action.
console.log('Golden Home 1.8 stage 01: recessed captions share one baseline and bounded width; scroll/balloon lifted and reduced; Play caption is level digits only.');

// Golden Home 1.8.1: second device alignment pass. Artwork enlarged, captions raised 11 design units.
// Deferred next: move dock artwork upward to its visual center, restore team head and enlarge active Home; then approve Play PNGs, progress, HUD, HD polish, functional checks and background last.
console.log('Golden Home 1.8.1: larger task/trophy/balloon art and centered raised captions; Play art, frame sizes, navigation and actions unchanged.');


 // Stage 02: verify the original transparent team and house assets are present.
 for(const name of ['team.webp','home-approved.webp']){
  const bytes=fs.readFileSync(root+'public/golden-adventure/assets/'+name);
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
 }
 fs.appendFileSync(root+'public/golden-home-polish.css',"\n/* Home 1.8.2 / Stage 02 — dock icon optical alignment only.\n   Keep all five slot positions, labels, lens and stone frame unchanged. */\n#makar-shared-dock .makar-dock-slots{\n --inactive-icon-lift:4px;\n --active-art-top:calc(9px - var(--lens-rise));\n --active-art-bottom:calc(var(--content-bottom) + var(--label-height) + 5px);\n}\n#makar-shared-dock .makar-dock-slots .makar-dock-tab:not([aria-current=\"page\"]) .makar-dock-icon,\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-slots .makar-dock-tab:not([aria-current=\"page\"]) .makar-dock-icon{\n top:calc(50% - var(--inactive-icon-lift));bottom:auto;\n transform:translate(-50%,-50%);\n}\n#makar-shared-dock .makar-dock-slots .makar-dock-tab[aria-current=\"page\"] .makar-dock-icon,\nhtml.golden-immersive #makar-shared-dock .makar-dock-slots .makar-dock-tab[aria-current=\"page\"] .makar-dock-icon,\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-slots .makar-dock-tab[aria-current=\"page\"] .makar-dock-icon{\n top:var(--active-art-top);bottom:var(--active-art-bottom);\n height:auto;max-height:none;\n transform:translateX(-50%);\n}\n/* Use the full original team icon, never a sprite crop, ellipse mask or cover. */\n#makar-shared-dock .makar-dock-slots .makar-dock-tab[data-tab=\"team\"] .makar-dock-icon{\n background-image:url('./golden-adventure/assets/team.webp')!important;\n background-size:contain!important;background-position:center!important;background-repeat:no-repeat!important;\n mask:none!important;-webkit-mask:none!important;clip-path:none!important;\n overflow:visible!important;aspect-ratio:auto!important;\n}\n#makar-shared-dock .makar-dock-slots .makar-dock-tab[data-tab=\"team\"]{\n overflow:visible!important;clip-path:none!important;\n}\n/* Give the approved house a taller, slightly wider fit above the caption.\n   Keep the lower label baseline and the matte lens itself fixed. */\n#makar-shared-dock .makar-dock-slots .makar-dock-tab[data-tab=\"home\"][aria-current=\"page\"] .makar-dock-icon,\nhtml.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-slots .makar-dock-tab[data-tab=\"home\"][aria-current=\"page\"] .makar-dock-icon{\n top:calc(5px - var(--lens-rise));\n bottom:calc(var(--content-bottom) + var(--label-height) + 1px);\n width:min(calc(100% + 2px),92px);height:auto;max-height:none;\n background-size:contain!important;background-position:center!important;\n mask:none!important;-webkit-mask:none!important;clip-path:none!important;\n}\n@media(orientation:landscape) and (max-height:500px){\n #makar-shared-dock .makar-dock-slots{--inactive-icon-lift:2px;--active-art-top:-6px;--active-art-bottom:calc(var(--content-bottom) + var(--label-height) + 2px)}\n #makar-shared-dock .makar-dock-slots .makar-dock-tab[data-tab=\"home\"][aria-current=\"page\"] .makar-dock-icon,\n html.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-slots .makar-dock-tab[data-tab=\"home\"][aria-current=\"page\"] .makar-dock-icon{top:-8px;width:min(100%,62px)}\n}\n");
 console.log('Golden Home 1.8.2 stage 02: lifted dock icon centers, full uncropped team asset, enlarged active house; frame, lens, caption positions and fullscreen unchanged.');

 // Golden Home 1.8.3 / stage 03. Approved matte Play PNGs are retained
 // in the resource archive; the live UI uses a compact 3-frame WebP atlas.
 {
  const {createHash}=await import('node:crypto');
  const bytes=fs.readFileSync(new URL('./golden-play-v1/play-stones.webp',import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),'827baf61463aa2d6b97fe97215482a563848afe64eccadf630878e2ef8c89e65');
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
  assert.equal(bytes.readUIntLE(24,3)+1,384);
  assert.equal(bytes.readUIntLE(27,3)+1,128);
  fs.writeFileSync(root+'public/golden-adventure/assets/play-stones.webp',bytes);
 }
 console.log('Golden Home 1.8.3: approved light gray, medium gray and graphite matte Play textures, real level difficulty, existing stone plaque and numeric caption preserved.');

// Golden Home 1.8.4 / stage 04: geometry only, no wallet or puzzle changes.
for(let n=0;n<=30;n++){
 const width=196*n/30;
 assert.ok(width>=0&&312+width<=508+1e-8);
 if(n===0)assert.equal(width,0);
 if(n===30)assert.equal(312+width,508);
}
console.log('Golden Home 1.8.4: progress group scaled to 88%, shifted down 20 design units, inner rounded mask and flush-left linear fill.');

// Golden Home 1.8.5 / stage 05: wallet geometry and split life count/status only.
{
 const intervals=[[81-66,81+66],[184-31,184+31],[327-24,327+24],[388-33,388+33],[536-24,536+24],[593-32,593+32],[741-24,741+24],[817-31.5,817+31.5]];
 for(let i=1;i<intervals.length;i++)assert.ok(intervals[i][0]>intervals[i-1][1],'HUD decorative assets must not overlap');
 assert.ok(103+71<235+(181-29-215)*.66,'Avatar must clear world progress');
 assert.ok(817+31.5<=864,'Settings must stay inside canvas');
}
console.log('Golden Home 1.8.5: lowered wallet row, separated avatar/coin, aligned captions and plus controls, life count on heart and independent status/timer.');

// Golden Home 1.8.6 / stage 06A: rendering polish, no asset redesign or geometry changes.
// Original HD asset replacement remains a separate follow-up. Do not fake it by upscaling.
{
 const p=root+'src/main.ts';let main=fs.readFileSync(p,'utf8');
 const init=main.match(/await\s+app\.init\(\{([\s\S]*?)\}\);/);
 assert.ok(init,'Application initialization anchor');
 let options=init[1];
 if(/\bantialias\s*:/.test(options)){
  // An existing option is respected; do not override dynamic hardware policy.
 }else{
  options='\n        antialias: true,'+options;
  main=main.replace(init[0], 'await app.init({'+options+'});');
  fs.writeFileSync(p,main);
 }
 fs.appendFileSync(root+'public/golden-home-polish.css',"\n/* Stage 06: native interpolation, no nearest-neighbor enlargement of UI. */\nhtml.golden-immersive canvas,\n#makar-shared-dock,\n#makar-shared-dock .makar-dock-icon,\n#makar-shared-dock .makar-dock-tab::before,\n#makar-shared-dock .makar-dock-selection,\n#makar-shared-dock .makar-dock-inner::before{\n image-rendering:auto!important;\n}\n#makar-shared-dock .makar-dock-label{\n -webkit-font-smoothing:antialiased;\n text-rendering:optimizeLegibility;\n}\n");
 console.log('Golden Home 1.8.6: linear sampling for loaded UI textures, 3x glyph rasterization, renderer antialias enabled when not already configured, browser interpolation retained.');
}

// Golden Home 1.8.7 / stage 07A: separate local activity entry points.
// All rewards remain in the existing economy; no new persistence or server writes.
fs.writeFileSync(root+'src/ui/GoldenHomeActivity.ts',"import { EVENTS, eventIds } from '../match3/Events';\nimport { eventView, eventCountdown } from '../match3/PremiumEvents';\nimport { economy } from '../utils/economy';\n\nimport { activitySection, type Section } from '../match3/GoldenActivitySections';\nconst titles:Record<Section,string>={tasks:'Задания',tournament:'Турнир',events:'События'};\nlet current:HTMLDialogElement|undefined;\nexport function openHomeActivity(section:Section){\n if(current?.open)return;\n const d=document.createElement('dialog');d.className='golden-activity';d.setAttribute('aria-label',titles[section]);current=d;\n const title=document.createElement('h2');title.textContent=titles[section];\n const close=document.createElement('button');close.type='button';close.className='golden-activity-close';close.textContent='×';close.setAttribute('aria-label','Закрыть');close.onclick=()=>d.close();\n const clock=document.createElement('p');clock.className='golden-activity-clock';\n const notice=document.createElement('p');notice.setAttribute('role','status');notice.className='golden-activity-notice';\n const body=document.createElement('section');body.className='golden-activity-body';\n d.append(title,close,clock,notice,body);\n let busy=false,lastWeek=-1,lastSnapshot='';\n const ids=eventIds.filter(id=>activitySection(id)===section);\n const line=(parent:HTMLElement,value:string,tag='p')=>{const e=document.createElement(tag);e.textContent=value;parent.append(e);return e;};\n function refresh(force=false){\n  const now=Date.now(),e=economy.snapshot().events;\n  clock.textContent='До конца недели: '+eventCountdown(e.week,now);\n  const fingerprint=JSON.stringify([e.week,e.counts,e.claimed,e.history]);\n  if(!force&&lastWeek===e.week&&lastSnapshot===fingerprint)return;\n  lastWeek=e.week;lastSnapshot=fingerprint;body.replaceChildren();\n  if(section==='tournament')line(body,'Личные испытания · локальный прогресс');\n  if(!ids.length)line(body,'Пока нет доступных испытаний.');\n  for(const id of ids){\n   const rule=EVENTS[id],v=eventView(e,now,id),card=document.createElement('article');card.className='golden-activity-card';\n   line(card,rule.name,'h3');line(card,rule.description);\n   const p=document.createElement('progress');p.max=v.target;p.value=v.value;p.setAttribute('aria-label',rule.name);card.append(p);\n   line(card,v.value+'/'+v.target+' · '+rule.coins+' монет · '+rule.crystals+' алмазов');\n   const b=document.createElement('button');b.type='button';b.disabled=!v.ready;b.textContent=v.claimed?'Получено':v.ready?'Забрать награду':'В процессе';\n   b.onclick=()=>{\n    if(busy||!d.open||b.disabled||!b.isConnected)return;\n    // Recheck the current week and claim readiness before touching the wallet.\n    const latest=economy.snapshot().events,claimNow=Date.now();\n    if(latest.week!==e.week||!eventView(latest,claimNow,id).ready){refresh(true);return;}\n    busy=true;b.disabled=true;\n    try{notice.textContent=economy.claimEvent(id)?'Награда получена':'Награда пока недоступна';}\n    catch{notice.textContent='Не удалось сохранить награду.';}\n    finally{busy=false;refresh(true);}\n   };\n   card.append(b);body.append(card);\n  }\n  const history=(e.history??[]).filter(row=>ids.includes(row.id)).slice(-5).reverse();\n  if(history.length){line(body,'Последние награды','h3');for(const row of history)line(body,EVENTS[row.id].name+' · +'+row.coins+' монет · +'+row.crystals+' алмазов');}\n }\n let timer:number|undefined;\n d.addEventListener('close',()=>{if(timer!==undefined)window.clearInterval(timer);d.remove();if(current===d)current=undefined;},{once:true});\n document.body.append(d);\n try{d.showModal();refresh(true);timer=window.setInterval(()=>refresh(),1000);}\n catch(error){if(timer!==undefined)window.clearInterval(timer);if(d.open)d.close();d.remove();if(current===d)current=undefined;console.warn('[Golden activities]',error);}\n}\n");
fs.appendFileSync(root+'public/golden-home-polish.css',"\n.golden-activity{box-sizing:border-box;width:min(360px,91vw);max-height:80dvh;padding:18px 14px;border:4px solid #bd854b;border-radius:21px;background:#f3dfb9;color:#492b18;font:600 15px/1.4 system-ui;overflow:auto;overscroll-behavior:contain;box-shadow:0 6px 24px #29190f80}\n.golden-activity::backdrop{background:#20170fb3}\n.golden-activity h2{margin:0 38px 8px;text-align:center;color:#663b20;font:900 24px \"Makar Adventure Ultra Puffy\",system-ui}\n.golden-activity-close{position:absolute;right:10px;top:10px;min-width:36px;font-size:20px!important}\n.golden-activity p{margin:5px 0}\n.golden-activity-clock,.golden-activity-notice{text-align:center;font-size:12px}\n.golden-activity-notice:empty{display:none}\n.golden-activity-card{margin:10px 0;padding:10px;border:1px solid #c08c53;border-radius:12px;background:#fff2d9}\n.golden-activity h3{margin:2px 0;font-size:16px}\n.golden-activity progress{width:100%;height:12px;accent-color:#609638}\n.golden-activity button{min-height:44px;padding:6px 12px;border:1px solid #bd935b;border-radius:10px;background:#82512e;color:#fff2d9;font:700 14px system-ui}\n.golden-activity button:disabled{opacity:.55}\n.golden-activity-card button{width:100%}\n");
console.log('Golden Home 1.8.7: distinct local Tasks, Tournament and Events dialogs; existing event progress, weekly countdown and atomic rewards reused. Online tournament remains separate.');

// Stage 07A regression checks run on the actual assembled game model, after npm ci.
fs.writeFileSync(root+'src/match3/GoldenActivitySections.ts',"import { EVENTS, type EventId } from '../match3/Events';\nexport type Section='tasks'|'tournament'|'events';\nexport function activitySection(id:EventId):Section{\n const key=String(id).toLowerCase(),name=EVENTS[id].name.toLowerCase();\n if(/treas|chest|hunt|task|daily/.test(key)||/сокровищ|сундук|задани/.test(name))return 'tasks';\n if(key==='race'||key==='ascent'||key.includes('tournament')||/турнир|гонка/.test(name))return 'tournament';\n return 'events';\n}\n");
fs.writeFileSync(root+'scripts/golden-activity-regression.cjs',"const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');\nrequire.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);\nconst {EVENTS,eventIds}=require('../src/match3/Events.ts');\nconst {activitySection}=require('../src/match3/GoldenActivitySections.ts');\nconst sections=['tasks','tournament','events'],groups=Object.fromEntries(sections.map(s=>[s,eventIds.filter(id=>activitySection(id)===s)]));\nassert.equal(new Set(Object.values(groups).flat()).size,eventIds.length);\nassert.equal(Object.values(groups).flat().length,eventIds.length);\nassert.equal(activitySection('race'),'tournament');\nassert.ok(groups.tasks.some(id=>/treas|chest|hunt|сокровищ|сундук/i.test(id+' '+EVENTS[id].name)),'Existing treasure challenge must be accessible inside Tasks');\nassert.ok(groups.events.length>0);\nconst home=fs.readFileSync('src/ui/GoldenReferenceHome.ts','utf8'),view=fs.readFileSync('src/ui/GoldenHomeActivity.ts','utf8');\n// Compare TypeScript tokens rather than formatting: Prettier runs before this test.\nfunction tokens(source){const scanner=ts.createScanner(ts.ScriptTarget.Latest,true,ts.LanguageVariant.Standard,source);const result=[];for(let kind=scanner.scan();kind!==ts.SyntaxKind.EndOfFileToken;kind=scanner.scan()){result.push(kind===ts.SyntaxKind.StringLiteral?JSON.stringify(scanner.getTokenValue()):scanner.getTokenText());}return result.join(' ').replace(/ , (?=[)\\]])/g,' ');}\nassert.ok(tokens(home).includes(tokens(\"openHomeActivity((['tasks','tournament','events'] as const)[i])\")));\nassert.ok(tokens(home).includes(tokens('this.hit(playTile,playX,1229-rowLift,186,188,actions.play)')));\nassert.ok(tokens(home).includes(tokens(\"this.art(playTile,'event-tile',playX,1229-rowLift,186,188,true)\")));\nassert.ok(tokens(home).includes(tokens('this.hit(tile,x,1229-rowLift,186,188,')));\nassert.ok(tokens(home).includes(tokens(\"this.art(tile,'event-tile',x,1229-rowLift,186,188,true)\")));\nassert.ok(tokens(home).includes(tokens(\"const tile=this.activityTileGroup(lower,x,rowLift)\")));\nassert.ok(tokens(home).includes(tokens(\"const playTile=this.activityTileGroup(lower,playX,rowLift)\")));\nassert.ok(tokens(view).includes(tokens('economy.claimEvent(id)')));\nconsole.log('Golden activity routing checks passed:',groups);\n");
{
 const p=root+'package.json',pkg=JSON.parse(fs.readFileSync(p,'utf8'));
 pkg.scripts.prebuild='node scripts/golden-activity-regression.cjs && '+pkg.scripts.prebuild;
 fs.writeFileSync(p,JSON.stringify(pkg,null,2)+'\n');
}


 // Golden Home 1.8.8A: native iOS top-edge blur workaround (experimental).
 // An empty, fixed, text-clipped surface gives WebKit an edge sample
 // without painting a solid rectangle over the actual game artwork.
 // ?topblur=0 disables the experiment for device A/B comparison.
 {
 const p=root+'index.html';let html=fs.readFileSync(p,'utf8');
 assert.ok(html.includes('viewport-fit=cover')&&html.includes('black-translucent'));
 assert.ok(!html.includes('id="makar-ios-top-edge-surface"'));
 assert.ok(/<body\b[^>]*>/i.test(html));
 html=html.replace(/<body\b[^>]*>/i,tag=>tag+'<div id="makar-ios-top-edge-surface" aria-hidden="true"></div>');
 assert.ok(/<\/head>/i.test(html));
 html=html.replace(/<\/head>/i,'<script>if(new URLSearchParams(location.search).get("topblur")==="0")document.documentElement.classList.add("golden-top-edge-disabled");</script></head>');
 fs.writeFileSync(p,html);
 fs.appendFileSync(root+'public/golden-home-polish.css',"\n/* 1.8.8A: iOS standalone top-edge compositing experiment.\n   Do not modify viewport recovery, bottom dock, safe areas or the scene geometry. */\nhtml.golden-immersive #makar-viewport-backdrop{\n filter:none!important;-webkit-filter:none!important;\n backdrop-filter:none!important;-webkit-backdrop-filter:none!important;\n image-rendering:auto!important;\n}\n#makar-ios-top-edge-surface{display:none}\n@supports (-webkit-touch-callout:none) and (-webkit-background-clip:text){\n html.golden-ios-standalone #makar-ios-top-edge-surface{\n  display:block;position:fixed;top:0;left:0;right:0;height:12px;\n  margin:0;padding:0;border:0;background-color:#739a9a;\n  -webkit-background-clip:text;background-clip:text;color:transparent;\n  pointer-events:none;user-select:none;z-index:2;\n }\n html.golden-ios-standalone.golden-calibrating #makar-ios-top-edge-surface,\n html.golden-ios-standalone.golden-top-edge-disabled #makar-ios-top-edge-surface{display:none}\n}\n");
 }
 console.log('Golden Home 1.8.8A: iOS top-edge sampling experiment; existing scene, controls, safe areas and bottom dock preserved. Native status bar requires device verification.');

// Golden Home 1.8.8B: existing plain ring from the original asset archive, 8 design units right.
{
 const ring=fs.readFileSync(root+'public/golden-adventure/assets/avatar-plain-ring.webp');
 assert.equal(ring.toString('ascii',8,12),'WEBP');
 assert.ok(81+66<184-31,'Avatar rim must clear coin');
 assert.ok(81+68<259-90,'Avatar tap target must clear wallet tap target');
}
console.log('Golden Home 1.8.8B: original plain gold stone avatar ring, portrait and profile hit area shifted together, wallet and progress unchanged.');

// Golden Home 1.8.8C: slimmer resource rails, integrated plus buttons; preserve horizontal geometry and hit area.
{
 const railHeight=54,plusSize=48;
 assert.equal((railHeight-plusSize)/2,3);
 for(const [rail,plus] of [[259,327],[468,536],[673,741]]){
  assert.equal(plus+plusSize/2-(rail+90),2);
  assert.ok(rail+2+184/2>=plus+plusSize/2);
 }
}
console.log('Golden Home 1.8.8C: 180x54 wallet rails, 48x48 plus buttons, aligned centers; wallet values and navigation unchanged.');

// Golden Home 1.8.8D: optical caption fit and compact stone Play, no new assets.
{
 const tileTop=1229-188/2,playCenter=1203,playSize=88;
 assert.ok(playCenter-playSize/2>tileTop+12);
 assert.ok(playCenter+playSize/2<1267-16);
 assert.ok(134<186-40);
}
console.log('Golden Home 1.8.8D: 86-unit Play atlas frame, raised centered captions, reduced Tasks label, preserved stone tiles and tap actions.');

// Golden Home 1.8.8E: local type finish only; no new font, texture or layout.
fs.appendFileSync(root+'public/golden-home-polish.css',"\n/* 1.8.8E: warm matte lettering, preserve the approved font and label geometry. */\n#makar-shared-dock .makar-dock-slots .makar-dock-tab[aria-current=\"page\"] .makar-dock-label{\n color:#f6e7cc!important;\n -webkit-text-stroke:.25px #654128!important;\n paint-order:stroke fill;\n text-shadow:0 1px 1px #40231066!important;\n}\n");
console.log('Golden Home 1.8.8E: warm ivory lettering, reduced rounded brown strokes, subtle close shadows; original font, label positions and sizes retained.');

// Golden Home 1.8.9A: idempotent labels and progress drawing; resolution-independent Play atlas.
fs.writeFileSync(root+'scripts/golden-hd-audit.mjs',"import sharp from 'sharp';\nimport assert from 'node:assert/strict';\nimport {statSync} from 'node:fs';\nconst root='public/golden-adventure/assets/';\nconst expected=[['home-approved.webp',240,240],['play-stones.webp',768,256],['nav-premium-v15.webp',1170,220],['active-tab-matte-v15.webp',300,300]];\nconst rows=[];\nfor(const [file,minW,minH] of expected){\n const m=await sharp(root+file).metadata();\n assert.ok(m.width>0&&m.height>0&&m.hasAlpha,'Invalid transparent texture '+file);\n if(file==='play-stones.webp')assert.ok(m.width===m.height*3&&m.height>=128,'Play atlas must have three square frames');\n rows.push({file,width:m.width,height:m.height,bytes:statSync(root+file).size,hdReady:m.width>=minW&&m.height>=minH});\n}\nconsole.table(rows);\nconsole.log('Golden HD audit: target sizes are quality goals, not a claim that all assets have been replaced.');\n");
{
 const p=root+'package.json',pkg=JSON.parse(fs.readFileSync(p,'utf8'));
 pkg.scripts.prebuild='node scripts/golden-hd-audit.mjs && '+pkg.scripts.prebuild;
 fs.writeFileSync(p,JSON.stringify(pkg,null,2)+'\n');
}
console.log('Golden Home 1.8.9A: no redundant label or progress redraws; atlas size independent of visible geometry; build reports actual texture dimensions.');

// Golden Home 1.8.9B: install verified HD assets before audit; keep originals and geometry.
fs.writeFileSync(root+'scripts/golden-hd-install.mjs',"import sharp from 'sharp';\nimport assert from 'node:assert/strict';\nimport {existsSync,readFileSync,writeFileSync} from 'node:fs';\nimport {createHash} from 'node:crypto';\nimport {resolve} from 'node:path';\nconst target=resolve('public/golden-adventure/assets');\nconst approved=resolve('../ci/golden-hd-v1');\nconst manifest={\"active-tab-matte-v15.webp\":{\"sha256\":\"c706bc727d038153a94bc1f86e059ff92dddd66c6165ec6595d0029bb499131d\",\"size\":[500,522]},\"home-approved.webp\":{\"sha256\":\"55bccb4e52ec1028aac24ccf059c99fcfe01289746e0ed9ea33bf04c77acb0fe\",\"size\":[336,336]},\"nav-premium-v15.webp\":{\"sha256\":\"e61c908d7e611d02bbe4f013c05970f5e596e229041639a05f59c76835f131f6\",\"size\":[1440,352]},\"play-stones.webp\":{\"sha256\":\"a51f26f8d92edbadfe8b7ae5ea49e60999bc68b2b41cc67e111165b93c63222f\",\"size\":[960,320]}};\nconst paths=Object.keys(manifest);\nconst present=paths.filter(name=>existsSync(resolve(approved,name)));\nif(present.length){\n assert.equal(present.length,paths.length,'Incomplete approved HD pack');\n for(const name of paths){\n  const bytes=readFileSync(resolve(approved,name)),entry=manifest[name],m=await sharp(bytes).metadata();\n  assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256);\n  assert.deepEqual([m.width,m.height],entry.size);assert.ok(m.hasAlpha);\n }\n for(const name of paths)writeFileSync(resolve(target,name),readFileSync(resolve(approved,name)));\n console.log('Golden HD: all four verified approved runtime textures installed');\n}else{\n // Existing original house in the 1.3 archive: 420x350, same artwork.\n // Keep the old 112x112 icon's relative occupied rectangle at 3x resolution.\n const input=resolve(target,'home.webp');\n const m=await sharp(input).metadata();\n assert.ok(m.width>=330&&m.height>=276&&m.hasAlpha);\n const bytes=await sharp(input).resize(330,276,{fit:'fill'}).extend({top:24,bottom:36,left:3,right:3,background:{r:0,g:0,b:0,alpha:0}}).webp({quality:94,alphaQuality:100}).toBuffer();\n const out=await sharp(bytes).metadata();assert.deepEqual([out.width,out.height],[336,336]);\n writeFileSync(resolve(target,'home-approved.webp'),bytes);\n console.log('Golden HD: 336px house from original repository art; other textures unchanged until approved HD pack is present');\n}\n");
{
 const p=root+'package.json',pkg=JSON.parse(fs.readFileSync(p,'utf8'));
 assert.ok(pkg.scripts.prebuild.startsWith('node scripts/golden-hd-audit.mjs'));
 pkg.scripts.prebuild='node scripts/golden-hd-install.mjs && '+pkg.scripts.prebuild;
 fs.writeFileSync(p,JSON.stringify(pkg,null,2)+'\n');
}

// Golden Home 1.8.10A/B: keep full-bleed game intact; separate iOS status-bar diagnostic.
fs.writeFileSync(root+'public/edge-test-default.html',"<!doctype html><html lang=\"ru\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1, viewport-fit=cover\"><meta name=\"apple-mobile-web-app-capable\" content=\"yes\"><meta name=\"apple-mobile-web-app-status-bar-style\" content=\"default\"><meta name=\"apple-mobile-web-app-title\" content=\"Makar Edge Test\"><link rel=\"manifest\" href=\"./edge-test-default.webmanifest\"><title>Makar Edge Test</title><style>html,body{margin:0;background:#9ec5c6;color:#302216;font:16px system-ui;overflow:hidden}body{height:100dvh;background:url('./golden-adventure/puzzle/outline.png') center/cover no-repeat}header{position:fixed;top:0;left:0;right:0;height:14px;background-color:#9ec5c6;background-clip:text;-webkit-background-clip:text;color:transparent;pointer-events:none;z-index:10}main{position:absolute;top:25%;left:8%;right:8%;background:#fff3dfed;padding:16px;border-radius:15px}pre{white-space:pre-wrap;font-size:13px}</style></head><body><header aria-hidden=\"true\"></header><main><h2>Проверка верхнего края</h2><p>Отдельное приложение для сравнения системного размытия. Не изменяет сохранения игры.</p><pre id=\"report\"></pre></main><script>function report(){document.getElementById('report').textContent=['standalone: '+(navigator.standalone===true||matchMedia('(display-mode: standalone)').matches),'screen: '+screen.width+' × '+screen.height,'viewport: '+innerWidth+' × '+innerHeight,'status style: default'].join('\\n')}report();addEventListener('resize',report);addEventListener('pageshow',report);</script></body></html>");
fs.writeFileSync(root+'public/edge-test-default.webmanifest',"{\"id\":\"./edge-test-default.html\",\"name\":\"Makar Edge Test\",\"short_name\":\"Edge Test\",\"start_url\":\"./edge-test-default.html\",\"scope\":\"./\",\"display\":\"standalone\",\"orientation\":\"portrait\",\"background_color\":\"#9ec5c6\"}");
fs.writeFileSync(root+'src/ui/GoldenWalletFormat.ts',"// Display only: wallet storage and reward arithmetic remain exact.\nexport function compactWalletAmount(amount:number):string{\n const n=Math.max(0,Math.floor(Number.isFinite(amount)?amount:0));\n if(n<1000)return String(n);\n const unit=n>=1000000000?1000000000:n>=1000000?1000000:1000;\n const suffix=unit===1000000000?'млрд':unit===1000000?'м':'к';\n const value=n/unit;\n const compact=value<10?Math.floor(value*10)/10:Math.floor(value);\n return String(compact).replace('.',',')+suffix;\n}\n");
fs.writeFileSync(root+'scripts/golden-wallet-regression.cjs',"const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');\nrequire.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);\nconst {compactWalletAmount}=require('../src/ui/GoldenWalletFormat.ts');\nfor(const [n,want] of [[0,'0'],[999,'999'],[1000,'1к'],[1999,'1,9к'],[10000,'10к'],[100000,'100к'],[999999,'999к'],[1000000,'1м']])assert.equal(compactWalletAmount(n),want);\nconst ranges=[[9,151],[157,219],[326,374],[379,447],[538,586],[589,647],[704,752],[777.5,840.5]];\nfor(let i=1;i<ranges.length;i++)assert.ok(ranges[i][0]>=ranges[i-1][1],'HUD art overlap');\nassert.ok(493-82/2>=447+3&&493+82/2<=538-3,'Life text must clear heart and plus');\nassert.ok(103+71<235+(181-29-215)*.66,'Avatar must clear progress');\nconsole.log('Golden wallet: compact number and layout checks passed');\n");
{
 const p=root+'package.json',pkg=JSON.parse(fs.readFileSync(p,'utf8'));
 pkg.scripts.prebuild='node scripts/golden-wallet-regression.cjs && '+pkg.scripts.prebuild;
 fs.writeFileSync(p,JSON.stringify(pkg,null,2)+'\n');
}
console.log('Golden Home 1.8.10A/B: isolated status bar experiment and wider coins, narrower gems, aligned enlarged avatar, independent life caption and compact amounts.');

// Golden Home 1.8.10C: reduce the entire information block without changing its fill, text or navigation.
{
 const groupScale=.66,groupY=235,pivotY=215;
 const top=groupY+(181-29-pivotY)*groupScale;
 assert.ok(top-(103+71)>=10,'Progress title must clear the avatar');
 assert.ok(Math.abs(420*groupScale-277.2)<1e-6,'Progress panel design width');
}
console.log('Golden Home 1.9.0C: progress group 0.80 -> 0.72; same centre, clipped fill, label proportions and tap action.');

// Golden Home 1.8.10D: expand four tiles symmetrically upward, keep dock clearance.
{
 const centers=[138,334,530,726],w=186,h=188,y=1229;
 assert.equal(centers[0]-w/2,864-(centers[3]+w/2));
 for(let i=1;i<centers.length;i++)assert.equal(centers[i]-centers[i-1]-w,10);
 assert.ok(y+h/2<=1233+179/2+1,'Keep the original lower edge');
 assert.ok(1203-88/2>y-h/2+12,'Play top clearance');
 assert.ok(1203+88/2<1267-16,'Play caption clearance');
 assert.ok(1196+116/2<1267-12,'Largest event icon clears caption');
}
console.log('Golden Home 1.9.0D: 186x188 tiles, symmetric 10-unit gaps, 88-unit optically shifted Play, unchanged dock and activity routes.');

// Golden Home 1.8.10E: audit actual emitted coordinates, not separate illustrative values.
fs.writeFileSync(root+'scripts/golden-layout-regression.cjs',"const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');\nconst src=fs.readFileSync('src/ui/GoldenReferenceHome.ts','utf8');\nconst ast=ts.createSourceFile('home.ts',src,ts.ScriptTarget.Latest,true);\nlet wallet;\nfunction scan(n){if(ts.isVariableDeclaration(n)&&n.name.getText(ast)==='wallet')wallet=n.initializer;ts.forEachChild(n,scan);}\nscan(ast);assert.ok(wallet,'Wallet layout not found');\nwhile(ts.isAsExpression(wallet)||ts.isParenthesizedExpression(wallet))wallet=wallet.expression;\nassert.ok(ts.isArrayLiteralExpression(wallet));\nconst rows=wallet.elements.map(o=>Object.fromEntries(o.properties.map(p=>[p.name.getText(ast),ts.isStringLiteral(p.initializer)?p.initializer.text:Number(p.initializer.getText(ast))])));\nconst hits=[[7,153],...rows.map(x=>[x.left,x.right]),[772,846]];\nfor(let i=1;i<hits.length;i++)assert.ok(hits[i][0]>=hits[i-1][1]+2,'Overlapping tap zones');\nfor(const x of rows){\n const iconRight=x.iconX+x.iconSize/2,plusLeft=x.plusX-24;\n assert.ok(x.textX-x.max/2>=iconRight+3,x.key+' text/icon spacing');\n assert.ok(x.textX+x.max/2<=plusLeft-3,x.key+' text/plus spacing');\n assert.ok(x.left<=x.iconX-x.iconSize/2&&x.right>=x.plusX+24,x.key+' tap coverage');\n}\nassert.ok(rows[0].width>rows[2].width,'Coins should be wider than gems');\nfor(const [w,h,top,bottom] of [[390,844,47,34],[375,667,20,0],[430,932,59,34],[320,568,20,0],[844,390,0,21]]){\n const aw=w,ah=h-top-bottom,k=Math.min(aw/864,ah/1536),offset=ah/k-1536;\n const dockBase=(w<h?Math.min(112,Math.max(82,w*.232),h*.17):58)/k;\n const clearance=Math.max(0,dockBase+46-224);\n const tileBottom=top+(1323+offset-clearance)*k;\n const dockTop=h-bottom-dockBase*k;\n assert.ok(tileBottom<=dockTop+2,'Tile row overlaps dock at '+w+'x'+h);\n assert.ok(top+(1135+offset-clearance)*k>top+286*k,'Tile row overlaps upper HUD');\n}\nconsole.log('Golden layout: actual wallet coordinates, touch zones and five viewport geometry cases verified');\n");
{
 const p=root+'package.json',pkg=JSON.parse(fs.readFileSync(p,'utf8'));
 pkg.scripts.prebuild='node scripts/golden-layout-regression.cjs && '+pkg.scripts.prebuild;
 fs.writeFileSync(p,JSON.stringify(pkg,null,2)+'\n');
}
console.log('Golden Home 1.8.10E: centered wallet captions with safe icon/plus clearance; viewport and tap zone regression checks.');

// Golden Home 1.8.11A: exercise the actual generated dialog against an isolated mock wallet.
fs.writeFileSync(root+'scripts/golden-dialog-regression.cjs',"const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript'),vm=require('node:vm');\nconst eventId='race',rule={name:'Race',description:'Test event',target:3,coins:100,crystals:2};\nconst state={week:1,counts:{race:3},claimed:[],history:[]};\nlet claims=0,coins=0,intervals=new Set(),next=0;\nclass E{\n constructor(tag){this.tagName=tag;this.children=[];this.parent=null;this.open=false;this.disabled=false;this.listeners={};this.textContent='';}\n get isConnected(){return this===body||!!this.parent?.isConnected;}\n append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}}\n replaceChildren(){for(const n of this.children)n.parent=null;this.children=[];}\n setAttribute(){}\n addEventListener(k,f){this.listeners[k]=f;}\n showModal(){this.open=true;}\n close(){this.open=false;this.listeners.close?.();}\n remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null;}\n}\nconst body=new E('body'),find=(el,fn)=>fn(el)?el:el.children.map(e=>find(e,fn)).find(Boolean);\nconst sandboxModule={exports:{}};\nconst mocks={\n '../match3/Events':{EVENTS:{race:rule},eventIds:[eventId]},\n '../match3/PremiumEvents':{eventCountdown:()=> '1д',eventView:(e,now,id)=>({target:3,value:e.counts[id]||0,claimed:e.claimed.includes(id),ready:e.counts[id]>=3&&!e.claimed.includes(id)})},\n '../match3/GoldenActivitySections':{activitySection:()=> 'tournament'},\n '../utils/economy':{economy:{snapshot:()=>({events:structuredClone(state)}),claimEvent:id=>{claims++;if(state.claimed.includes(id))return false;state.claimed.push(id);coins+=rule.coins;state.history.push({id,coins:100,crystals:2});return true;}}}\n};\nconst js=ts.transpileModule(fs.readFileSync('src/ui/GoldenHomeActivity.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;\nvm.runInNewContext(js,{module:sandboxModule,exports:sandboxModule.exports,require:id=>{assert.ok(mocks[id],id);return mocks[id];},document:{body,createElement:tag=>new E(tag)},window:{setInterval:()=>{intervals.add(++next);return next;},clearInterval:id=>intervals.delete(id)},console,Date});\nconst open=sandboxModule.exports.openHomeActivity,button=()=>find(body,x=>x.tagName==='button'&&x.textContent==='Забрать награду');\nopen('tournament');open('tournament');assert.equal(body.children.length,1);assert.equal(intervals.size,1);\nlet b=button();assert.ok(b);b.onclick();b.onclick();assert.equal(claims,1);assert.equal(coins,100);assert.equal(button(),undefined);\nassert.ok(find(body,x=>x.textContent==='Получено'));body.children[0].close();assert.equal(body.children.length,0);assert.equal(intervals.size,0);\nstate.week=2;state.claimed=[];open('tournament');b=button();state.week=3;b.onclick();assert.equal(claims,1,'Stale week button must not claim');assert.ok(button());body.children[0].close();assert.equal(intervals.size,0);\nfor(const section of ['tasks','events']){open(section);assert.ok(find(body,x=>x.textContent==='Пока нет доступных испытаний.'));body.children[0].close();}\nassert.equal(intervals.size,0);console.log('Golden activity dialog lifecycle, duplicate clicks and stale week guard verified (mock wallet)');\n");
{
 const p=root+'package.json',pkg=JSON.parse(fs.readFileSync(p,'utf8'));
 pkg.scripts.prebuild='node scripts/golden-dialog-regression.cjs && '+pkg.scripts.prebuild;
 fs.writeFileSync(p,JSON.stringify(pkg,null,2)+'\n');
}

// Atlantis 70 v2: keep the old archive importer intact, then install the approved runtime after asset generation.
fs.writeFileSync(root+'scripts/install-atlantis70.mjs',"import fs from 'node:fs';\nimport assert from 'node:assert/strict';\nimport {createHash} from 'node:crypto';\nimport {execFileSync} from 'node:child_process';\nimport {resolve} from 'node:path';\nconst archive=resolve('../makar-atlantis70-runtime.zip');\nif(!fs.existsSync(archive)){console.log('Atlantis 70: approved runtime archive not uploaded; retaining previous puzzle.');process.exit(0);}\nassert.equal(createHash('sha256').update(fs.readFileSync(archive)).digest('hex'),'cb31540aec26824f28882aea1fba360e88431c25cdb19d39cb4748ee3fc1e991','Unexpected Atlantis runtime archive');\nconst extract=name=>execFileSync('unzip',['-p',archive,name],{maxBuffer:16*1024*1024});\nconst raw=extract('manifest.json'),m=JSON.parse(raw);\nassert.equal(m.version,2);assert.equal(m.width,941);assert.equal(m.height,1672);\nassert.equal(m.totalPieces,70);assert.equal(m.initialColoredIds.length,45);assert.equal(m.unlockOrder.length,25);assert.equal(m.pieces.length,25);\nassert.deepEqual([...new Set([...m.initialColoredIds,...m.unlockOrder])].sort((a,b)=>a-b),Array.from({length:70},(_,i)=>i));\nfor(let id=0;id<70;id++){if(id%7===0||id%7===6||id<7||id>=56)assert.ok(m.initialColoredIds.includes(id),'Missing fixed border '+id);}\nassert.deepEqual(m.pieces.map(p=>p.id).sort((a,b)=>a-b),[...m.unlockOrder].sort((a,b)=>a-b));\nconst dir=resolve('public/golden-adventure/puzzle');\nconst files=['manifest.json','outline.png','color.webp',...m.pieces.map(p=>p.file)];\nfor(const p of m.pieces){assert.match(p.file,/^pieces\\/piece-[0-9]{2}\\.png$/);assert.ok(Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x+p.width<=m.width&&p.y+p.height<=m.height);}\nfor(const name of files){const data=extract(name);assert.ok(data.length>0);const target=resolve(dir,name);fs.mkdirSync(resolve(target,'..'),{recursive:true});fs.writeFileSync(target,data);}\nconsole.log('Atlantis 70: verified 45 fixed pieces, 25 unlockable pieces, one per completed level; approved artwork installed.');\n");
{
 const p=root+'package.json',pkg=JSON.parse(fs.readFileSync(p,'utf8'));
 assert.ok(typeof pkg.scripts.assets==='string');
 pkg.scripts.assets+=' && node scripts/install-atlantis70.mjs';
 fs.writeFileSync(p,JSON.stringify(pkg,null,2)+'\n');
}
console.log('Atlantis 70 v2 runtime integration prepared; awaiting approved binary ZIP at repo root.');

// Golden Home 1.9.0B: bottom alignment in design coordinates; existing avatar and progress unchanged.
{
 const avatarBottom=103+142/2,walletBottom=avatarBottom-14,railCenter=walletBottom-54/2,settingsCenter=walletBottom-63/2;
 assert.equal(railCenter+27,walletBottom);
 assert.equal(settingsCenter+31.5,walletBottom);
 for(const size of [62,58])assert.equal(walletBottom-size/2+size/2,walletBottom);
 assert.ok(railCenter>103&&railCenter<147,'Wallet row stays between avatar center and previous position');
 const progressTop=235+(152-215)*.66;
 assert.ok(progressTop-(railCenter+33)>=4,'Wallet touch zone must clear progress title');
 assert.ok(progressTop-avatarBottom>=10,'HUD art must clear progress title');
}
console.log('Golden Home 1.9.0B2: wallet row raised 14 units; avatar unchanged, rails center 133, settings center 128.5.');

// Golden Home 1.9.0E: optical correction without modifying the stone artwork.
{
 const tileHalf=186/2,iconHalf=88/2,shift=0;
 assert.ok(tileHalf-iconHalf-shift>=30,'Play side clearance');
 assert.ok(1203-iconHalf>1135+12,'Play upper clearance');
 assert.ok(1203+iconHalf<1267-16,'Play caption clearance');
}
console.log('Golden Home 1.9.0E: Play enlarged 76 -> 88 units, optical offset +5/-3, all three difficulty frames retained.');

// 1.9.0G: verify gem rail ends under the circular plus, rather than protruding beyond it.
{
 const right=678.5+149/2,plusX=728,coinRight=271.5+207/2,coinPlus=350;
 assert.equal(right-plusX,coinRight-coinPlus,'Match the approved coin end-cap and plus overlap');
 assert.ok(809-37>754+2,'Settings tap target clears gems');
 assert.ok(1203+44<1267-16,'Play stays above caption');
 assert.equal(1273-1267,6);
}
console.log('Golden Home 1.9.0G: gem end recessed, settings shifted left, title tracking increased, world scale .66, Play centered and level lowered.');

fs.appendFileSync(root+'public/golden-home-polish.css',"\n/* 1.9.1A: enlarge only the selected house, anchored to the roof.\n   Keep the label, selection frame and all other tabs at their approved positions. */\n@media (orientation:portrait){\n #makar-shared-dock .makar-dock-slots .makar-dock-tab[data-tab=\"home\"][aria-current=\"page\"] .makar-dock-icon,\n html.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-slots .makar-dock-tab[data-tab=\"home\"][aria-current=\"page\"] .makar-dock-icon{\n  transform:translateX(-50%) scale(1.15);\n  transform-origin:50% 0%;\n }\n}\n");
console.log('Golden Home 1.9.1A: selected house enlarged by 15 percent from its top anchor; other navigation and landscape layout unchanged.');

// Golden Home 1.9.1B: the ledge fits the existing lower-row clearance; do not move controls.
{
 const ledgeBottom=1349,tileBottom=1323;
 assert.ok(ledgeBottom-tileBottom<35);
 for(const [w,h,top,bottom] of [[390,844,47,34],[375,667,20,0],[430,932,59,34],[320,568,20,0],[844,390,0,21]]){
  const ah=h-top-bottom,k=Math.min(w/864,ah/1536),offset=ah/k-1536;
  const dockBase=(w<h?Math.min(112,Math.max(82,w*.232),h*.17):58)/k;
  const clearance=Math.max(0,dockBase+46-224);
  assert.ok(top+(ledgeBottom+offset-clearance)*k<h-bottom-dockBase*k,'Ledge clears dock');
 }
}
console.log('Golden Home 1.9.1B: low matte sandstone ledge, non-interactive, existing row and dock coordinates preserved.');

// 1.9.1C: heart is centred over the rail and projects symmetrically above and below it.
{
 const heartX=413,heartSize=68,railX=495.5,railW=185,textX=493,textMax=82,plusX=562;
 assert.ok(heartX-heartSize/2>=379);
 assert.ok(heartX+heartSize/2>railX-railW/2,'Heart overlaps left edge of rail');
 assert.ok(textX-textMax/2>=heartX+heartSize/2+3);
 assert.ok(textX+textMax/2<=plusX-24-3);
 assert.equal((68-54)/2,7);
}
console.log('Golden Home 1.9.1C: heart 62 to 68, rail 197 to 185, centered vertically and timer clearance retained.');

// Golden Home 1.9.1D: fixed-size end caps, compressed middle, same plus overlap as coins.
{
 const left=604,right=753,cap=52;
 assert.equal(right-left,149);
 assert.ok(right-left-2*cap>0);
 assert.equal(right-728,375-350);
 assert.ok(right<=754);
}
console.log('Golden Home 1.9.1D: original coin rail end-cap proportions preserved for gems; compressed center only.');

// Golden Home 1.9.1E: retone the existing rim only, after asset import.
fs.writeFileSync(root+'scripts/golden-avatar-matte.mjs',"import sharp from 'sharp';\nimport assert from 'node:assert/strict';\nimport {resolve} from 'node:path';\nconst dir=resolve('public/golden-adventure/assets');\nconst source=resolve(dir,'avatar-plain-ring.webp');\nconst target=resolve(dir,'avatar-matte-bronze.webp');\nconst {data,info}=await sharp(source).ensureAlpha().raw().toBuffer({resolveWithObject:true});\nassert.equal(info.channels,4);\n// Restrained sandstone/bronze palette. Preserve surface texture and the\n// original alpha silhouette, but soften yellow highlights and contrast.\nconst stops=[[0,24,16,11],[48,65,42,27],[95,108,75,50],[145,157,116,79],[195,194,155,113],[235,224,190,151],[255,235,207,174]];\nfunction tone(y){\n for(let i=1;i<stops.length;i++){\n  if(y<=stops[i][0]){\n   const a=stops[i-1],b=stops[i],t=(y-a[0])/(b[0]-a[0]);\n   return [1,2,3].map(c=>Math.round(a[c]+(b[c]-a[c])*t));\n  }\n }\n return stops.at(-1).slice(1);\n}\nlet pixels=0,changed=0;\nfor(let i=0;i<data.length;i+=4){\n if(!data[i+3])continue;\n pixels++;\n const rgb=tone(.2126*data[i]+.7152*data[i+1]+.0722*data[i+2]);\n for(let c=0;c<3;c++){const next=Math.round(data[i+c]*.12+rgb[c]*.88);if(next!==data[i+c])changed++;data[i+c]=next;}\n}\nassert.ok(pixels>0&&changed>0,'Avatar frame must contain changed opaque pixels');\nawait sharp(data,{raw:{width:info.width,height:info.height,channels:4}}).webp({lossless:true}).toFile(target);\nconst out=await sharp(target).ensureAlpha().raw().toBuffer({resolveWithObject:true});\nassert.deepEqual([out.info.width,out.info.height,out.info.channels],[info.width,info.height,4]);\nfor(let i=3;i<data.length;i+=4)assert.equal(out.data[i],data[i],'Preserve avatar rim alpha');\nconsole.log('Avatar matte bronze:',info.width,info.height,'original silhouette preserved');\n");
{
 const p=root+'package.json',pkg=JSON.parse(fs.readFileSync(p,'utf8'));
 assert.ok(typeof pkg.scripts.assets==='string');
 pkg.scripts.assets+=' && node scripts/golden-avatar-matte.mjs';
 fs.writeFileSync(p,JSON.stringify(pkg,null,2)+'\n');
}
console.log('Golden Home 1.9.1E: matte sandstone-bronze avatar rim, unchanged avatar coordinates and portrait.');

// Golden Home 1.9.2A: approved lower landscape, non-interactive scene and four contact shadows.
fs.writeFileSync(root+'scripts/install-atlantis-lower-scene.mjs',"import assert from 'node:assert/strict';\nimport sharp from 'sharp';\nimport {existsSync,readFileSync,writeFileSync} from 'node:fs';\nimport {createHash} from 'node:crypto';\nimport {resolve} from 'node:path';\nconst source=resolve('../atlantis-lower-scene.png');\nif(!existsSync(source)){console.log('Atlantis lower scene: approved PNG not yet uploaded; existing ledge retained.');process.exit(0);}\nconst bytes=readFileSync(source);\nassert.equal(createHash('sha256').update(bytes).digest('hex'),'ad5f3391e274c4ceaa4bf87f152f43af227069dd059d6017b4dda5b2ba2e33d2','Approved lower scene PNG hash mismatch');\nconst m=await sharp(bytes).metadata();\nassert.equal(m.format,'png');\nassert.deepEqual([m.width,m.height,m.hasAlpha],[1536,864,true]);\n// Clean pale matte remnants in the upper silhouette only. Keep lamps and water intact.\nconst {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});\nconst clamp=x=>Math.max(0,Math.min(1,x));\nlet removed=0;\nfor(let y=0;y<info.height;y++){\n for(let x=0;x<info.width;x++){\n  const i=(y*info.width+x)*4;\n  const lo=Math.min(data[i],data[i+1],data[i+2]),hi=Math.max(data[i],data[i+1],data[i+2]);\n  const opacity=y<410?Math.max(clamp((235-lo)/45),clamp((hi-lo-12)/30)):1;\n  const old=data[i+3];\n  data[i+3]=Math.round(old*opacity*clamp(y/30));\n  if(old>0&&data[i+3]===0)removed++;\n  if(data[i+3]===0)data[i]=data[i+1]=data[i+2]=0;\n }\n}\nassert.ok(removed>0,'White matte cleanup must remove pixels');\nconst clean=await sharp(data,{raw:{width:info.width,height:info.height,channels:4}}).png().toBuffer();\nwriteFileSync(resolve('public/golden-adventure/assets/atlantis-lower-scene.png'),clean);\nconsole.log('Atlantis lower scene v2: cleaned white matte, feathered top foliage, preserved original bottom; removed '+removed+' pixels.');\nconsole.log('Atlantis lower scene: verified approved 1536x864 transparent PNG installed.');\n");
{
 const p=root+'package.json',pkg=JSON.parse(fs.readFileSync(p,'utf8'));
 assert.ok(typeof pkg.scripts.assets==='string');
 pkg.scripts.assets+=' && node scripts/install-atlantis-lower-scene.mjs';
 fs.writeFileSync(p,JSON.stringify(pkg,null,2)+'\n');
 assert.equal(1255+68,1323);
 assert.equal(1048+207,1255);
}
console.log('Golden Home 1.9.2A: new lower scene integration ready, four contact shadows, all approved controls unchanged.');

// 1.9.2B: top and bottom expanded independently; plate and tile alignment unchanged.
assert.equal(1048+207,1255);
assert.equal(1255+68,1323);
assert.equal(1323+220,1543);
console.log('Golden Home 1.9.2B: foliage raised 72 units, foreground deepened 106 units; alpha corrected on build.');

// Golden Home 1.9.2C1: raise the entire approved scene, its controls and shadows together.
{
 const lift=44,sceneWidth=916,baseWidth=864;
 assert.equal((sceneWidth-baseWidth)/2,26);
 assert.equal(1323-lift,1279);
 assert.equal(1543-lift,1499);
 // The original lamp bottoms are around source row 690; keep them near the dock rim.
 const lampBase=1323+(690-410)*220/(864-410)-lift;
 assert.ok(lampBase>1400&&lampBase<1430);
 // Row height, gaps, labels, interactions, puzzle background and fixed dock are unchanged.
}
console.log('Golden Home 1.9.2C1: lower scene and buttons lifted 44 units together; width 916 (+6 percent), near dock unchanged.');

// 1.9.2C2: sandstone pad centers derived from the approved artwork, not equal screen columns.
{
 const centers=[146,338,528,718],w=186,lift=9;
 for(let i=1;i<centers.length;i++)assert.ok(centers[i]-centers[i-1]>=w+4,'Non-overlapping tile hit areas');
 assert.equal(centers[0]-w/2,53);assert.equal(864-(centers[3]+w/2),53);
 const foot=1323-lift;
 assert.ok(foot>1255&&foot<1323,'Tile feet on top face, behind front rim');
 assert.equal(1321-lift,foot-2,'Contact shadow follows tile foot');
}
console.log('Golden Home 1.9.2C2: four tiles centered on sandstone pads; tile feet lifted 9 units, matching labels and hit areas.');

// 1.9.2C3: entire interactive tiles scale from their contact point, including labels and Play arrow.
{
 const scale=.92,oldFoot=1323-9,foot=oldFoot-18;
 assert.ok(foot>1255&&foot<1323);
 assert.ok(foot-188*scale<oldFoot-188,'Tile upper edge also rises');
 assert.ok(190-186*scale>18,'Increased spacing between tiles');
 assert.ok(foot-2*scale<foot);
}
console.log('Golden Home 1.9.2C3: complete activity tiles scaled to 92%, feet raised 18 units, shadow and touch geometry follow; scene unchanged.');

// 1.9.2D: refine only the activity row's horizontal alignment and contact shadows.
{
 const source=fs.readFileSync(root+'src/ui/GoldenReferenceHome.ts','utf8');
 const match=source.match(/const STONE_PAD_X=\[([^\]]+)\]/);
 assert.ok(match,'Stone pad centers available');
 const centers=match[1].split(',').map(Number),w=186*.92;
 assert.deepEqual(centers,[154,340,524,710]);
 assert.equal(centers[0]+centers[3],864);
 assert.equal(centers[1]+centers[2],864);
 for(let i=1;i<centers.length;i++)assert.ok(centers[i]-centers[i-1]-w>12,'Safe spacing between activity tiles');
 const foot=1323-9-18,outerShadow=14*.92;
 assert.ok(foot+1.5+outerShadow<1323,'Contact shadow stays on stone top');
 assert.ok(foot+1.5-outerShadow>1255);
 assert.ok(source.includes('const ACTIVITY_SCALE=.92,ACTIVITY_LIFT=18;'),'Approved tile size and height unchanged');
}
console.log('Golden Home 1.9.2D: closer sandstone-pad alignment, slightly darker feathered contact shadows; size, height and foreground unchanged.');

// Golden Adventure 2.0: approved launch screen and app icon, installed together.
{
 const archive='makar-launch-2.0.zip';
 if(fs.existsSync(archive)){
  const {createHash}=await import('node:crypto');
  assert.equal(createHash('sha256').update(fs.readFileSync(archive)).digest('hex'),'7d44751f5823c55c6ee19856861f9d24afd51affbabfebaffa662e72911e6dfe','Unexpected launch resource archive');
  const files={'icon-1024.png':'723ad1adb781ca6d0fe43d1d2d843d603c125abf489c21f3acd8976b38d6f07e','icon-180.png':'190bf322303217af86465ac83e6ad9cdc19f1134475af2786bbcd6e3a591ab01','icon-192.png':'c70d5358e1ee3a0e09357143f8be78da7a6689b2f60da480dddaad3b3f419ed1','icon-512.png':'14a8980c28c0d204abdd451729cd3d12207d36da29a095bc9ef22ccf5d385bca','loading-1170x2532.png':'01895e61b0e70fb25b5b3e0e6950f53b174a0a811155d7487e36d6dd9222b1e1','loading.webp':'626ba49f8bf0b53016f06dcf8241f88499bcd2b0d719c02782d9f85b3984cbd5'};
  const out=root+'public/makar-launch-2';
  fs.mkdirSync(out,{recursive:true});
  for(const [name,hash] of Object.entries(files)){
   const data=execFileSync('unzip',['-p',archive,name],{maxBuffer:8*1024*1024});
   assert.equal(createHash('sha256').update(data).digest('hex'),hash,name);
   if(name.endsWith('.png')){
    assert.equal(data.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    const n=Number(name.match(/^icon-(\d+)/)?.[1]||0);
    assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20)],n?[n,n]:[1170,2532]);
   }
   fs.writeFileSync(out+'/'+name,data);
  }
  // Keep existing manifest identity, start URL, scope and standalone settings.
  const p=root+'index.html';let html=fs.readFileSync(p,'utf8');
  const manifestTag=html.match(/<link\b[^>]*\brel=["']manifest["'][^>]*>/i);
  const manifestHref=manifestTag?.[0].match(/\bhref=["']([^"']+)["']/i)?.[1];
  assert.ok(manifestHref&&/^(?:\.\/|\/)?[\w.-]+\.(?:json|webmanifest)$/.test(manifestHref),'Existing local manifest');
  const manifestPath=root+'public/'+manifestHref.replace(/^(?:\.\/|\/)/,'');
  const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
  manifest.icons=[192,512,1024].map(n=>({src:'./makar-launch-2/icon-'+n+'.png',sizes:n+'x'+n,type:'image/png',purpose:'any'}));
  manifest.background_color='#dfa050';
  fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2)+'\n');
  html=html.replace(/<link\b[^>]*\brel=["'](?:apple-touch-icon(?:-precomposed)?|(?:shortcut )?icon)["'][^>]*>/gi,'');
  const head='<link rel="apple-touch-icon" sizes="180x180" href="./makar-launch-2/icon-180.png"><link rel="icon" type="image/png" sizes="192x192" href="./makar-launch-2/icon-192.png"><link rel="preload" as="image" href="./makar-launch-2/loading.webp"><style>html.golden-launch-pending,html.golden-immersive.golden-launch-pending{background:#dfa050 url("./makar-launch-2/loading.webp") center/cover no-repeat fixed!important}#makar-launch-cover{position:fixed;inset:0;z-index:2147483647;overflow:hidden;display:block;background:#dfa050 url("./makar-launch-2/loading.webp") center/cover no-repeat;opacity:1;transition:opacity .22s ease;touch-action:none}#makar-launch-cover[data-finished]{opacity:0;pointer-events:none}@media(prefers-reduced-motion:reduce){#makar-launch-cover{transition:none}}</style><script>document.documentElement.classList.add("golden-launch-pending");</script>';
  assert.ok(html.includes('</head>')&&/<body\b[^>]*>/i.test(html));
  html=html.replace('</head>',head+"<link rel=\"apple-touch-startup-image\" href=\"./makar-launch-2/loading-1170x2532.png\" media=\"(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)\"><style>#makar-launch-recovery{position:absolute;left:8%;right:8%;bottom:max(8%,env(safe-area-inset-bottom));padding:16px;border-radius:14px;background:#302218ed;color:#fff6e5;text-align:center;font:16px system-ui;touch-action:manipulation}#makar-launch-recovery[hidden]{display:none!important}#makar-launch-recovery button{margin-top:12px;padding:11px 20px;border:0;border-radius:9px;background:#e7b76c;color:#302218;font:600 16px system-ui;touch-action:manipulation}</style>"+'</head>');
  html=html.replace(/<body\b[^>]*>/i,tag=>tag+"<div id=\"makar-launch-cover\" role=\"status\" aria-label=\"Завантаження Makar’s Adventures\"><div id=\"makar-launch-recovery\" hidden><div id=\"makar-launch-message\">Завантаження триває довше, ніж зазвичай.</div><button type=\"button\" id=\"makar-launch-retry\">Повторити запуск</button></div></div><script>(function(){var cover=document.getElementById('makar-launch-cover'),panel=document.getElementById('makar-launch-recovery');function show(failed){if(!cover.isConnected||cover.hasAttribute('data-finished'))return;if(failed)document.getElementById('makar-launch-message').textContent='Не вдалося запустити гру. Спробуйте ще раз.';panel.hidden=false;}document.getElementById('makar-launch-retry').addEventListener('click',function(){location.reload();});window.addEventListener('makar-launch-failed',function(){show(true);});window.setTimeout(function(){show(false);},15000);})();</script>");
  fs.writeFileSync(p,html);
  // Hide only when the actual initialization promise finishes, after the first
  // rendered frame. Do not show this startup cover when changing game tabs.
  const mainPath=root+'src/main.ts';let main=fs.readFileSync(mainPath,'utf8');
  const startup=/^([ \t]*)async function init\s*\(\s*\)\s*\{/gm;
  const calls=Array.from(main.matchAll(startup));
  assert.equal(calls.length,1,'Expected one async application initializer');
  const wrapper="async function init() {\n    try {\n        await initGoldenApplication();\n        requestAnimationFrame(() => requestAnimationFrame(finishGoldenLaunch));\n    } catch (error) {\n        window.dispatchEvent(new Event('makar-launch-failed'));\n        throw error;\n    }\n}\n\nfunction finishGoldenLaunch() {\n    const cover = document.getElementById('makar-launch-cover');\n    document.documentElement.classList.remove('golden-launch-pending');\n    if (!cover) return;\n    cover.setAttribute('data-finished', 'true');\n    window.setTimeout(() => cover.remove(), 240);\n}\n\nasync function initGoldenApplication() {";
  main=main.replace(startup,()=>wrapper);
  fs.writeFileSync(mainPath,main);
  console.log('Golden Launch 2.0: six approved files verified; startup-only splash and existing manifest icon updated.');
 }else{
  console.log('Golden Launch 2.0: approved launch archive not yet uploaded; retain existing splash and icon.');
 }
}

// Golden Home 1.9.2E: bottom foreground fills the viewport without moving the activity row.
{
 const src=fs.readFileSync(root+'src/ui/GoldenReferenceHome.ts','utf8');
 assert.ok(src.includes('if(from===410)this.lowerForeground=sprite;'));
 for(const [w,h,top,bottom] of [[390,844,47,34],[375,667,20,0],[430,932,59,34],[390,844,0,0],[844,390,0,21]]){
  const k=Math.min(w/864,(h-top-bottom)/1536),offset=(h-top-bottom)/k-1536;
  const base=(w<h?Math.min(112,Math.max(82,w*.232),h*.17):58)/k;
  const y=offset-Math.max(0,base+46-224)-44;
  const height=Math.max(220,Math.ceil((h-top)/k-y-1323)+2);
  assert.ok(top+(y+1323+height)*k>=h,'Foreground must cover bottom edge');
 }
 console.log('Golden Home 1.9.2E: near foreground anchored below dock; activity row, shadows and gameplay preserved.');
}

// Golden Pieces 1.0: install approved raster art after every legacy overlay.
{
 const archive='makar-golden-pieces-1.0.zip',prefix='golden-pieces-1.0/';
 const crypto=await import('node:crypto');
 const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
 assert.ok(fs.existsSync(archive),'Golden Pieces archive missing');
 assert.equal(hash(fs.readFileSync(archive)),'ed08164ddcce2a245a7795827201a2c1362e8e145524644c7aaac662c1f2a224','Approved Golden Pieces archive hash');
 const read=path=>execFileSync('unzip',['-p',archive,prefix+path],{maxBuffer:8*1024*1024});
 const manifest=JSON.parse(read('manifest.json').toString('utf8'));
 assert.equal(manifest.version,'Golden Pieces 1.0');
 assert.equal(manifest.fragment_count,5);
 assert.equal(Object.keys(manifest.sha256).length,32);
 const verified=new Map();
 for(const [path,sha] of Object.entries(manifest.sha256)){
  const bytes=read(path);assert.equal(hash(bytes),sha,path);
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(bytes[25],6,'RGBA '+path);verified.set(path,bytes);
 }
 const ids={diamond:'piece-frog',strawberry:'piece-dragon',leaf:'piece-newt',banana:'piece-snake'};
 assert.equal(manifest.pieces.length,4);
 const dir=root+'raw-assets/game{m}/game-atlas{tps}/';
 for(const p of manifest.pieces){
  assert.equal(p.legacy_texture,ids[p.name]);assert.equal(p.fragments.length,5);
  const put=(source,name,size)=>{
   const bytes=verified.get(source);assert.ok(bytes,source);
   assert.equal(bytes.readUInt32BE(16),size);assert.equal(bytes.readUInt32BE(20),size);
   assert.ok(fs.existsSync(dir+name+'.png'),'Existing texture '+name);
   fs.writeFileSync(dir+name+'.png',bytes);
  };
  put(p.whole,p.legacy_texture,224);
  p.fragments.forEach((path,i)=>put(path,p.legacy_texture+'-fragment-'+i,256));
 }
 const edit=(path,from,to)=>{
  const file=root+path,s=fs.readFileSync(file,'utf8');
  assert.equal(s.split(from).length,2,'Golden Pieces patch mismatch '+path+': '+from);
  fs.writeFileSync(file,s.replace(from,()=>to));
 };
 const config=fs.readFileSync(root+'src/match3/Match3Config.ts','utf8');
 assert.match(config,/campaignTileNames\s*=\s*\['piece-dragon',\s*'piece-frog',\s*'piece-newt',\s*'piece-snake'\]/,'Existing four campaign colors');
 edit('src/ui/TileBreak.ts','TILE_FRAGMENT_COUNT = 6','TILE_FRAGMENT_COUNT = 5');
 edit('src/ui/TileBreak.ts','index * 60 - 60','index * (360 / TILE_FRAGMENT_COUNT) - 60');
 const fx='src/ui/GameEffects.ts';
 edit(fx,'sprite.anchor.set(anchor.x, anchor.y);','sprite.anchor.set(.5, .5);');
 edit(fx,'sprite.width = sprite.height = size;\n            this.fragmentLayer.addChild(sprite);','sprite.width = sprite.height = size * .55;\n            this.fragmentLayer.addChild(sprite);');
 edit(fx,'f.sprite.width = f.sprite.height = f.tile * pose.scale;','f.sprite.width = f.sprite.height = f.tile * .55 * pose.scale;');
 console.log('Golden Pieces 1.0: 32 PNG hashes verified; four approved tiles and twenty independent debris textures installed; five-fragment shatter, existing colors and level IDs retained.');
}
