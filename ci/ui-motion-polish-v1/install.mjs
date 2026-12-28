import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(dir,'../../puzzling-potions');
const write=(file,text)=>fs.writeFileSync(path.join(root,file),text);
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
function patch(file,from,to){
 const content=read(file);if(content.includes(to))return;
 assert.equal(content.split(from).length,2,'Unique anchor: '+file);
 write(file,content.replace(from,to));
}
const css='adventure-crafted/ui-motion-polish-v1.css';
fs.copyFileSync(path.join(dir,'interface.css'),path.join(root,'public',css));
const link='<link rel="stylesheet" href="./'+css+'?v=1">';
if(!read('index.html').includes(link))patch('index.html','</head>',link+'</head>');

// Compact exact first frames extracted from the newest original approved atlases.
// Keep the recipe, file format and loading-cover lifecycle. No redundant legacy atlas download.
const tipDir='public/adventure-crafted/loading-motion-v1';
fs.mkdirSync(path.join(root,tipDir),{recursive:true});
for(const name of ['spear-horizontal','spear-vertical','bomb','tnt','sphere','phoenix-coral','phoenix-aqua']){
 const bytes=fs.readFileSync(path.join(dir,'tips',name+'.webp'));
 assert.ok(bytes.length<20000&&bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP',name);
 fs.writeFileSync(path.join(root,tipDir,name+'.webp'),bytes);
 const file='src/ui/AdventureCraftedLoadingTips.ts',source=read(file);
 const re=new RegExp("    "+(name==='bomb'||name==='tnt'||name==='sphere'?name:"'"+name+"'")+": \\{ file: root \\+ 'bonuses/[^']+', tile: \\d+, stride: \\d+ \\},");
 const next="    "+(name==='bomb'||name==='tnt'||name==='sphere'?name:"'"+name+"'")+": { file: root + 'loading-motion-v1/"+name+".webp' },";
 if(!source.includes(next)){assert.ok(re.test(source),'Tip anchor '+name);write(file,source.replace(re,next));}
}

// Two modest parallel groups; keep the large approved bonus and obstacle atlas
// sets sequential. Never warm WebGL/decoded atlases on iOS behind the home screen.
const assets='src/utils/assets.ts';
patch(assets, '                    if (name === \'game\') await loadVictoryMakarArt();\n','                    // UI Motion 1.0: victory art loads in the game phase below.\n');
patch(assets, `                        await Assets.load(matteGameplayAssets());
                        try {
                            await loadBonusEnergy();
                        } catch (error) {
                            console.warn('[AC.20.16] energy art unavailable', error);
                        }
                        if (craftedFieldRequested()) {
                            try {
                                await Assets.load(craftedFieldAssets());
                            } catch (error) {
                                console.warn('[AC.10.2] original field retained', error);
                            }
                            try {
                                await loadApprovedBonuses();
                            } catch (error) {
                                console.warn('[AC.20.14] original bonuses retained', error);
                            }
                            try {
                                await loadObstacleFrames();
                            } catch (error) {
                                console.warn('[AC.20.13] original obstacle art retained', error);
                            }
                            try {
                                await Assets.load(craftedPopupAssets());
                            } catch (error) {
                                console.warn('[AC.11.2] original game windows retained', error);
                            }
                        }
                        registerGameplayVisual40();
                    }`, `                        const start = performance.now();
                        const timing = typeof location !== 'undefined' && new URLSearchParams(location.search).get('perf') === '1';
                        const report = (phase: string, since: number) => {
                            if (timing) console.info('[Game loading]', phase, Math.round(performance.now() - since), 'ms');
                        };
                        let stage = performance.now();
                        // Victory is a small independent atlas. Wait for both requests to settle even on failure.
                        const base = await Promise.allSettled([Assets.load(matteGameplayAssets()), loadVictoryMakarArt()]);
                        const failed = base.find((result): result is PromiseRejectedResult => result.status === 'rejected');
                        if (failed) throw failed.reason;
                        report('base + victory', stage);
                        const energy = async () => {
                            try {
                                await loadBonusEnergy();
                            } catch (error) {
                                console.warn('[AC.20.16] energy art unavailable', error);
                            }
                        };
                        stage = performance.now();
                        if (craftedFieldRequested()) {
                            const field = async () => {
                                try {
                                    await Assets.load(craftedFieldAssets());
                                } catch (error) {
                                    console.warn('[AC.10.2] original field retained', error);
                                }
                            };
                            const popups = async () => {
                                try {
                                    await Assets.load(craftedPopupAssets());
                                } catch (error) {
                                    console.warn('[AC.11.2] original game windows retained', error);
                                }
                            };
                            // Each loader retains its fallback; all finish before the large atlas phases.
                            await Promise.all([energy(), field(), popups()]);
                            report('field + energy + windows', stage);
                            stage = performance.now();
                            try {
                                await loadApprovedBonuses();
                            } catch (error) {
                                console.warn('[AC.20.14] original bonuses retained', error);
                            }
                            report('bonuses', stage);
                            stage = performance.now();
                            try {
                                await loadObstacleFrames();
                            } catch (error) {
                                console.warn('[AC.20.13] original obstacle art retained', error);
                            }
                            report('obstacles', stage);
                        } else {
                            await energy();
                        }
                        registerGameplayVisual40();
                        report('game art total', start);
                    } else if (name === 'game') {
                        await loadVictoryMakarArt();
                    }`);

// The controller has one composed scene texture; the temporary mask is derived
// from precisely the same PNG/WebP foreground and sceneFrame as the live scene.
// Do NOT repaint a full scene each animation frame or allocate a second full-resolution background.
const runtime='public/adventure-crafted/home-v3/runtime.mjs';
patch(runtime,
 '   if(!art)return;return {canvas:art.canvas,x:(art.x+art.width/2)*sx,y:(art.y+art.height/2)*sy,width:art.width*sx,height:art.height*sy};',
 `   if(!art)return;
   let clipMask;
   try{
    const q=Math.min(1,540/l.w,Math.sqrt(450000/(l.w*l.h)));
    const mask=Object.assign(document.createElement('canvas'),{width:Math.max(1,Math.round(l.w*q)),height:Math.max(1,Math.round(l.h*q))});
    const m=mask.getContext('2d');
    if(m){
     m.setTransform(mask.width/l.w,0,0,mask.height/l.h,0,0);
     m.fillStyle='#fff';m.fillRect(0,0,l.w,l.h);
     m.globalCompositeOperation='destination-out';draw(m,assets['scenes/'+world+'-foreground'],l.sceneFrame);
     for(const box of [l.hud,l.avatar,l.levelBadge,l.banner,l.gear,l.toggle,l.tasks,l.events,l.play,l.bar,l.lens])if(box)m.fillRect(...box);
     clipMask=mask;
    }
   }catch(error){console.warn('[Puzzle Reveal] foreground mask fallback',error);}
   if(!clipMask){art.canvas.width=art.canvas.height=1;return;}
   return {canvas:art.canvas,x:(art.x+art.width/2)*sx,y:(art.y+art.height/2)*sy,width:art.width*sx,height:art.height*sy,clipMask};`);
const flight='src/ui/AdventureCraftedPuzzleFlight.ts';
patch(flight,'export type CraftedPieceArt = PieceTarget & { canvas: HTMLCanvasElement };','export type CraftedPieceArt = PieceTarget & { canvas: HTMLCanvasElement; clipMask?: HTMLCanvasElement };');
patch(flight,'        host.addChildAt(sprite, host.getChildIndex(before));\n        let raf = 0,',`        let maskTexture: Texture | undefined;
        let mask: Sprite | undefined;
        try {
            if (art.clipMask) {
                maskTexture = Texture.from(art.clipMask);
                mask = new Sprite(maskTexture);
                mask.eventMode = 'none';
                mask.width = w;
                mask.height = h;
                host.addChildAt(mask, host.getChildIndex(before));
                sprite.mask = mask;
            }
            host.addChildAt(sprite, host.getChildIndex(before));
        } catch (error) {
            sprite.mask = null;
            mask?.destroy();
            maskTexture?.destroy(true);
            sprite.destroy();
            texture.destroy(true);
            art.canvas.width = art.canvas.height = 1;
            if (art.clipMask) art.clipMask.width = art.clipMask.height = 1;
            reveal();
            feedback('puzzle');
            complete();
            console.warn('[AC puzzle] static mask fallback', error);
            return;
        }
        let raf = 0,`);
patch(flight,'            cancelAnimationFrame(raf);\n            sprite.destroy();\n            texture.destroy(true);',`            cancelAnimationFrame(raf);
            if (mask) {
                sprite.mask = null;
                mask.destroy();
                maskTexture?.destroy(true);
                if (art.clipMask) art.clipMask.width = art.clipMask.height = 1;
            }
            sprite.destroy();
            texture.destroy(true);`);
patch(flight,'                const p = puzzleRevealPose(now - start, art, w, h);','                const p = puzzleRevealPose(now - start, art, w, h, art.clipMask ? 0.31 : 0.46);');
const pose='src/ui/PuzzleRevealMotion.ts';
patch(pose,'export function puzzleRevealPose(elapsed:number,target:PieceTarget,w:number,h:number) {','export function puzzleRevealPose(elapsed:number,target:PieceTarget,w:number,h:number,centerRatio=0.46) {');
patch(pose,'    const centerX=w/2,centerY=h*.46;','    const centerX=w/2,centerY=h*centerRatio;');
const home='src/ui/AdventureCraftedHome.ts';
patch(home,'adventure-crafted/home-v3/runtime.mjs?v=28','adventure-crafted/home-v3/runtime.mjs?v=29');
const pkgPath='package.json',pkg=JSON.parse(read(pkgPath));
if(!pkg.scripts.prebuild.includes('ui-motion-polish-v1/regression.cjs')){
 pkg.scripts.prebuild='node ../ci/ui-motion-polish-v1/regression.cjs && '+pkg.scripts.prebuild;
 write(pkgPath,JSON.stringify(pkg,null,2)+'\n');
}
console.log('UI Motion & Visual Polish 1.0: sapphire foundation, compact tips, staged loading, foreground-safe puzzle reveal.');
