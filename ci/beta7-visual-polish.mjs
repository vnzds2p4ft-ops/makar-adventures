import fs from 'node:fs';
const root = 'puzzling-potions/';
function edit(path, from, to) {
  const p = root + path, text = fs.readFileSync(p, 'utf8');
  if (text.includes(to)) return;
  if (text.split(from).length !== 2) throw new Error('Unexpected source: ' + path + ' / ' + from);
  fs.writeFileSync(p, text.replace(from, to));
}
edit('src/ui/PremiumGameplayLayout.ts', 'const sceneWidth = Math.min(width, 375 * hudScale);', 'const sceneWidth = wide ? Math.min(width, 375 * hudScale) : width;');
edit('src/ui/PremiumGameplayLayout.ts', 'const top = 152 * hudScale;', 'const top = 140 * hudScale;');
edit('src/ui/PremiumGameplayLayout.ts', 'const bottom = height - 108 * hudScale;', 'const bottom = height - 84 * hudScale;');
edit('src/ui/PremiumGameplayLayout.ts', '(sceneWidth - 26 * hudScale)', '(sceneWidth - 18 * hudScale)');
edit('src/ui/PremiumGameplayLayout.ts', 'toolsY: height - 45 * hudScale', 'toolsY: height - 43 * hudScale');
edit('src/screens/GameScreen.ts', "gameTypography(32, 0xffffff, 0x352061)", "{ ...gameTypography(37, 0xffffff, 0x28124d), fontFamily: 'system-ui, Arial Black, sans-serif', stroke: { color: 0x28124d, width: 2.8, join: 'round' } }");
edit('src/screens/GameScreen.ts', 'gameTypography(17, 0xffffff, 0x352061)', "{ ...gameTypography(17, 0xffffff, 0x28124d), fontFamily: 'system-ui, Arial Black, sans-serif', stroke: { color: 0x28124d, width: 2, join: 'round' } }");
edit('src/screens/GameScreen.ts', 'this.movesLabel.position.set(hc.moves.x, 80);','this.movesLabel.position.set(hc.moves.x, 79);');
edit('src/ui/PremiumHud.ts', 'gameTypography(13,0xffffff,0x72132c)', "{ ...gameTypography(15,0xffffff,0x631126), fontFamily: 'system-ui, Arial Black, sans-serif', stroke: { color: 0x631126, width: 1.8, join: 'round' } }");
edit('src/ui/PremiumHud.ts', 'gearArt.width = gearArt.height = 48;', 'gearArt.width = gearArt.height = 53;');
edit('src/ui/Shelf.ts', 'cells.rect(x+c*s,y+r*s,s+.15,s+.15).fill((r+c)%2?0x858fd4:0x8995df);', 'cells.rect(x+c*s,y+r*s,s+.15,s+.15).fill((r+c)%2?0x7f8cd3:0x8491d9);');
edit('src/ui/Shelf.ts', 'const layers=[{color:0x15336a,width:.29},{color:0xe7b34a,width:.23},{color:0x423281,width:.195},{color:0x7e72d4,width:.14},{color:0xa7a1ef,width:.055}];', 'const layers=[{color:0x102453,width:.38,offset:.035},{color:0xe7b450,width:.34,offset:0},{color:0x44246e,width:.29,offset:0},{color:0x6651ad,width:.22,offset:0},{color:0x9e97e0,width:.12,offset:-.018},{color:0x39317a,width:.065,offset:.026}];');
edit('src/ui/Shelf.ts', 'contour.moveTo(x+(h?run.start:run.line)*s,y+(h?run.line:run.start)*s)\n                .lineTo(x+(h?run.end:run.line)*s,y+(h?run.line:run.end)*s)', 'contour.moveTo(x+(h?run.start:run.line)*s,y+(h?run.line:run.start)*s+layer.offset*s)\n                .lineTo(x+(h?run.end:run.line)*s,y+(h?run.line:run.end)*s+layer.offset*s)');
edit('src/ui/Shelf.ts', 'this.framePadding={horizontal:s*.29,vertical:s*.29};','this.framePadding={horizontal:s*.38,vertical:s*.45};');
edit('src/ui/TilePolish.ts', "'piece-frog': { width: .59, height: .18, y: .44, alpha: .34 }", "'piece-frog': { width: .66, height: .21, y: .40, alpha: .35 }");
edit('src/ui/TilePolish.ts', "'piece-newt': { width: .71, height: .19, y: .44, alpha: .35 }", "'piece-newt': { width: .74, height: .22, y: .41, alpha: .35 }");
edit('src/ui/TilePolish.ts', "'piece-dragon': { width: .70, height: .19, y: .40, alpha: .35 }", "'piece-dragon': { width: .74, height: .23, y: .40, alpha: .35 }");
console.log('BETA 7.1 reference visual polish applied');

await import('./beta72-abilities.mjs');

// Install the approved Sapphire art overlay only after its archive is uploaded.
if (fs.existsSync('makar-beta-8-sapphire.zip')) {
    const { execFileSync } = await import('node:child_process');
    execFileSync('unzip', ['-oq', 'makar-beta-8-sapphire.zip'], { stdio: 'inherit' });
    await import('./beta8-sapphire.mjs');
    await import('./beta81-polish.mjs');
    await import('./beta82-typography.mjs');
    await import('./beta822-hud.mjs');
    await import('./beta823-typography.mjs');
    await import('./beta824-practice.mjs');
    await import('./beta825-cells.mjs');
    await import('./beta826-pieces.mjs');
    await import('./beta827-powerups.mjs');
    await import('./beta8271-polish.mjs');
    await import('./beta828-obstacles.mjs');
    // Install staged obstacles only when the approved binary asset archive has been uploaded.
    if (fs.existsSync('makar-beta-8.2.8.1-obstacles.zip')) {
        execFileSync('unzip', ['-tq', 'makar-beta-8.2.8.1-obstacles.zip'], { stdio: 'inherit' });
        execFileSync('unzip', ['-oq', 'makar-beta-8.2.8.1-obstacles.zip'], { stdio: 'inherit' });
        await import('./beta8281-destruction.mjs');
        await import('./beta8281-regression-fix.mjs');
        await import('./beta8282-solid.mjs');
        await import('./beta8283-physics.mjs');
        await import('./beta8284-activation.mjs');
    }
    // BETA 8.2.9: approved ability icon overlay, no layout or gameplay changes.
    if (fs.existsSync('makar-beta-8.2.9-abilities.zip')) {
        execFileSync('unzip', ['-tq', 'makar-beta-8.2.9-abilities.zip'], { stdio: 'inherit' });
        execFileSync('unzip', ['-oq', 'makar-beta-8.2.9-abilities.zip'], { stdio: 'inherit' });
        console.log('BETA 8.2.9 Premium Super Abilities art installed');
        await import('./beta8291-toolbar.mjs');
    }
    if (fs.existsSync('makar-beta-8.2.9.2-toolbar.zip')) {
        execFileSync('unzip', ['-tq', 'makar-beta-8.2.9.2-toolbar.zip'], { stdio: 'inherit' });
        execFileSync('unzip', ['-oq', 'makar-beta-8.2.9.2-toolbar.zip'], { stdio: 'inherit' });
        await import('./beta8292-reference-toolbar.mjs');
        await import('./beta8210-counters.mjs');
        await import('./beta8211-settings.mjs');
        await import('./beta8212-atlantis.mjs');
        await import('./beta8213-harmony.mjs');
        await import('./beta90-91-sapphire-home.mjs');
        await import('./beta92-puzzle.mjs');
        await import('./beta921-original-font.mjs');
        await import('./beta934-adventure-economy.mjs');
        await import('./beta95-shop.mjs');
        await import('./beta96-profile.mjs');
        await import('./beta97-rankings.mjs');
        await import('./beta98-teams.mjs');
        await import('./beta99-events.mjs');
        await import('./beta910-living.mjs');
        await import('./beta101-online.mjs');
        await import('./beta1012-shared-rules.mjs');
        await import('./beta1013-wallet.mjs');
        await import('./beta1014-cloud-save.mjs');
        await import('./beta1015-league.mjs');
        await import('./beta1016-life-exchange.mjs');
        await import('./beta1017-online-events.mjs');
        await import('./beta1018-security.mjs');
        // BETA 10.2.2: use the user-approved raster archive, not regenerated assets.
        const referenceHomeArchive='makar-beta-10.2.2-home-reference.zip';
        if(fs.existsSync(referenceHomeArchive)){
            execFileSync('unzip',['-tq',referenceHomeArchive],{stdio:'inherit'});
            execFileSync('unzip',['-oq',referenceHomeArchive],{stdio:'inherit'});
            await import('./beta1022-reference-install.mjs');
            await import('./beta10221-reference-tests.mjs');
            await import('./beta10222-full-bleed.mjs');
            // BETA 10.2.3 approved map reference overlay, installed only after archive upload.
            const referenceMapArchive='makar-beta-10.2.3-map-reference.zip';
            if(fs.existsSync(referenceMapArchive)){
                execFileSync('unzip',['-tq',referenceMapArchive],{stdio:'inherit'});
                execFileSync('unzip',['-oq',referenceMapArchive],{stdio:'inherit'});
                await import('./beta1023-map-reference-install.mjs');
                await import('./beta10231-map-test.mjs');
                await import('./beta10232-map-feedback.mjs');
                await import('./beta10233-shared-dock.mjs');
                const ratingArchive='makar-beta-10.2.4-rating-reference.zip';
                if(fs.existsSync(ratingArchive)){
                    execFileSync('unzip',['-tq',ratingArchive],{stdio:'inherit'});
                    execFileSync('unzip',['-oq',ratingArchive],{stdio:'inherit'});
                    await import('./beta1024-rating-install.mjs');
                    const teamArchive='makar-beta-10.2.5-team-reference.zip';
                    if(fs.existsSync(teamArchive)){
                        execFileSync('unzip',['-tq',teamArchive],{stdio:'inherit'});
                        execFileSync('unzip',['-oq',teamArchive],{stdio:'inherit'});
                        await import('./beta1025-team-install.mjs');
                        const shopArchive='makar-beta-10.2.6-shop-reference.zip';
                        if(fs.existsSync(shopArchive)){
                            execFileSync('unzip',['-tq',shopArchive],{stdio:'inherit'});
                            execFileSync('unzip',['-oq',shopArchive],{stdio:'inherit'});
                            await import('./beta1026-shop-install.mjs');
                            const cleanArchive='makar-beta-10.3.1-asset-cleanup.zip';
                            if(fs.existsSync(cleanArchive)){
                                execFileSync('unzip',['-tq',cleanArchive],{stdio:'inherit'});
                                execFileSync('unzip',['-oq',cleanArchive],{stdio:'inherit'});
                                await import('./beta1031-asset-cleanup.mjs');
                                await import('./beta10311-navigation.mjs');
                                await import('./beta1032-harmony.mjs');
                                await import('./beta1033-mobile.mjs');
                                await import('./beta1034-smooth.mjs');
                                await import('./beta1035-windows.mjs');
                                await import('./beta1036-type.mjs');
                                await import('./beta1037-performance.mjs');
                                await import('./beta1038-final.mjs');
                                await import('./beta1111-audit.mjs');
                                await import('./beta1112-combo.mjs');
                                await import('./beta1113-obstacles.mjs');
                                await import('./beta1114-tools.mjs');
                                await import('./beta1115-cascade.mjs');
                                await import('./beta1116-regions.mjs');
                                await import('./beta1117-completion.mjs');
                                await import('./beta1118-attempts.mjs');
                                await import('./beta1119-integration.mjs');
                                await import('./beta1121-campaign-audit.mjs');
                                await import('./beta1122-expansion.mjs');
                                await import('./beta1123-balance.mjs');
                                await import('./beta1124-preview.mjs');
                                await import('./beta1125-map.mjs');
                                await import('./beta1126-tutorial.mjs');
                                await import('./beta1127-painting.mjs');
                                await import('./beta1128-rewards.mjs');
                                await import('./beta1129-integrated.mjs');
                                await import('./beta1131-resources.mjs');
                                await import('./beta1132-life.mjs');
                                await import('./beta1133-rewards.mjs');
                                await import('./beta1134-inventory.mjs');
                                await import('./beta1135-shop.mjs');
                                await import('./beta1136-daily.mjs');
                                await import('./beta1137-protection.mjs');
                                await import('./beta1138-sync.mjs');
                                await import('./beta1139-integration.mjs');
                                await import('./beta1141-account.mjs');
                                await import('./beta1142-session.mjs');
                                await import('./beta1143-save.mjs');
                                await import('./beta1144-sync.mjs');
                                await import('./beta1145-recovery.mjs');
                                await import('./beta1146-management.mjs');
                                await import('./beta1147-offline.mjs');
                                await import('./beta1148-protection.mjs');
                                await import('./beta1149-integration.mjs');
                                await import('./beta1151-rankings.mjs');
                                await import('./beta1152-global.mjs');
                                await import('./beta1153-national.mjs');
                                await import('./beta1154-weekly.mjs');
                                await import('./beta1155-friends.mjs');
                                await import('./beta1156-teams.mjs');
                                await import('./beta1157-rewards.mjs');
                                await import('./beta1158-integrity.mjs');
                                await import('./beta1159-integration.mjs');
                                await import('./beta1161-system.mjs');
                                await import('./beta1162-discovery.mjs');
                                await import('./beta1163-management.mjs');
                                await import('./beta1164-chat.mjs');
                                await import('./beta1165-lives.mjs');
                                await import('./beta1166-invitations.mjs');
                                await import('./beta1167-achievements.mjs');
                                await import('./beta1168-rewards.mjs');
                                await import('./beta1169-integration.mjs');
                                await import('./beta1171-events.mjs');
                                await import('./beta1172-race.mjs');
                                await import('./beta1173-treasure.mjs');
                                await import('./beta1174-magic.mjs');
                                await import('./beta1175-ascent.mjs');
                                await import('./beta1176-battle.mjs');
                                await import('./beta1177-secret.mjs');
                                await import('./beta1178-rewards.mjs');
                                await import('./beta1179-integration.mjs');
                                await import('./ultra-puffy22.mjs');
                                await import('./golden-live-home.mjs');
                            }else console.log('BETA 10.3.1 asset cleanup archive pending; approved previous assets retained.');
                        }else console.log('BETA 10.2.6 shop archive pending; existing shop retained.');
                    }else console.log('BETA 10.2.5 team archive pending; existing team retained.');
                }else console.log('BETA 10.2.4 rating archive pending; existing rating retained.');
            }else console.log('BETA 10.2.3 map archive not yet uploaded; retaining existing map.');
        }else console.log('BETA 10.2.2 approved Home archive not uploaded; keep previous working Home.');
    }
} else {
    console.log('Sapphire archive not yet uploaded; retaining BETA 7.2 artwork.');
}


// Premium Matte spear overlay (approved PNG archive).
if (fs.existsSync('makar-premium-matte-spear-vfx.zip')) {
    const { execFileSync } = await import('node:child_process');
    const archive = 'makar-premium-matte-spear-vfx.zip';
    execFileSync('unzip', ['-tq', archive], { stdio:'inherit' });
    execFileSync('unzip', ['-oq', archive], { stdio:'inherit' });
    const root='puzzling-potions/';
    const boardPath=root+'src/match3/Match3Board.ts';
    const fxPath=root+'src/ui/GameEffects.ts';
    let board=fs.readFileSync(boardPath,'utf8'), fx=fs.readFileSync(fxPath,'utf8');
    const replaceOne=(s,from,to,label)=>{
        if(s.split(from).length!==2)throw new Error('Spear 1.1 patch mismatch: '+label);
        return s.replace(from,()=>to);
    };
    const declaration='public async popRocketWave(origin: Match3Position, positions: Match3Position[]) {';
    const wrapper=`public async popRocketWave(origin: Match3Position, positions: Match3Position[]) {
        const epoch = this.getAnimationEpoch();
        const vertical = positions.some(p => p.row !== origin.row);
        const horizontal = positions.some(p => p.column !== origin.column);
        if (vertical && horizontal) { await this.matteOriginalPopRocketWave(origin, positions); return; }
        const hitCells = new Set<string>();
        try {
            await runSpearWave(this, origin, positions, epoch, async p => {
                if (this.getAnimationEpoch() !== epoch) return;
                const key = p.row + ':' + p.column;
                if (hitCells.has(key)) return;
                hitCells.add(key);
                await this.popPiece(p, true);
            });
        } catch (error) {
            console.warn('Spear 1.1 visual fallback', error);
            if (this.getAnimationEpoch() === epoch) await this.matteOriginalPopRocketWave(origin, positions.filter(p=>!hitCells.has(p.row+':'+p.column)));
        }
    }

    private async matteOriginalPopRocketWave(origin: Match3Position, positions: Match3Position[]) {`;
    board=replaceOne(board,declaration,wrapper,'wave declaration');
    board="import { runSpearWave } from './MatteSpearVfx';\n"+board;
    const directEdits=[];
    for(const [file,name] of [['Match3SpecialRow.ts','special-row'],['Match3SpecialColumn.ts','special-column']]){
        const p=root+'src/match3/specials/'+file,s=fs.readFileSync(p,'utf8');
        const old="        this.match3.board.specialVisual('"+name+"', position, list);";
        directEdits.push([p,replaceOne(s,old,'','direct legacy '+name)]);
    }
    const oldFragment=`            if (f.age >= TILE_FRAGMENT_LIFE) { this.recycleSprite(f.sprite); return false; }
            const pose = tileFragmentPose(f.index, f.age, f.tile);
            f.sprite.position.set(f.point.x + pose.x, f.point.y + pose.y);`;
    const newFragment=`            // Screen-space destination, independent of the board's height.
            const parent = f.sprite.parent;
            const bottom = parent ? parent.toLocal({x:0,y:spearViewportApp.screen.height}).y : f.point.y + f.tile * 14;
            const distance = Math.max(f.tile, bottom - f.point.y + f.tile * .65);
            const compact = compactSpearDebris.has(f.sprite);
            const life = compact ? 260 + f.index*8 : Math.max(TILE_FRAGMENT_LIFE, 360 + Math.min(270, distance / Math.max(1,f.tile) * 23) + f.index*9);
            if (f.age >= life) { this.recycleSprite(f.sprite); return false; }
            const t = Math.min(1, f.age / life);
            const pose = tileFragmentPose(f.index, t*TILE_FRAGMENT_LIFE, f.tile);
            const lift = f.tile*(.25+.13*(f.index%3));
            pose.y = (compact ? Math.min(distance,f.tile*1.25) : distance)*t*t + lift*(t*t-t);
            pose.x *= compact ? .58 : .82;
            pose.alpha = Math.min(1,(1-t)/(compact ? .58 : .26));
            if(compact)pose.scale=.72-.18*t;
            f.sprite.position.set(f.point.x + pose.x, f.point.y + pose.y);`;
    fx=replaceOne(fx,oldFragment,newFragment,'full-screen fragment tick');
    fx=replaceOne(fx,'this.fragments.push({ sprite, point: origin, tile: size, index, age: 0 });',`compactSpearDebris.delete(sprite);
            if(isSpearImpactActive())compactSpearDebris.add(sprite);
            this.fragments.push({ sprite, point: origin, tile: size, index, age: 0 });`,'spear-only fragment tag');
    fx="import { app as spearViewportApp } from '../main';\nimport { isSpearImpactActive } from '../match3/MatteSpearVfx';\nconst compactSpearDebris=new WeakSet<object>();\n"+fx;
    const atlas=root+'raw-assets/game{m}/game-atlas{tps}/';
    for(const [name,count] of Object.entries({charge:7,split:6,flight:6,wave:7,sparks:4,smoke:4})){
        for(let i=0;i<count;i++){
            const p=atlas+'spear-'+name+'-'+String(i).padStart(2,'0')+'.png';
            if(!fs.existsSync(p))throw new Error('Missing approved spear texture '+p);
        }
    }
    fs.writeFileSync(root+'src/match3/MatteSpearVfx.ts',"import { Container, Graphics, Sprite, Texture } from 'pixi.js';\nimport { app } from '../main';\nimport type { Match3Board } from './Match3Board';\nimport type { Match3Position } from './Match3Utility';\n\nlet spearImpactDepth=0;\nexport function isSpearImpactActive(){return spearImpactDepth>0;}\nfunction invokeSpearHit(hit:(p:Match3Position)=>Promise<void>, p:Match3Position){\n    spearImpactDepth++;\n    try{return hit(p);}finally{spearImpactDepth--;}\n}\nconst make = (texture:Texture) => { const s=new Sprite(texture); s.anchor.set(.5); s.eventMode='none'; return s; };\nfunction layer() {\n    const c=new Container(); c.eventMode='none'; c.zIndex=9999; app.stage.addChild(c); return c;\n}\nfunction dispose(c:Container) { if(!c.destroyed){ c.parent?.removeChild(c); c.destroy({children:true}); } }\nfunction point(board:Match3Board,p:Match3Position) {\n    return app.stage.toLocal(board.match3.toGlobal(board.getViewPositionByGridPosition(p)));\n}\nfunction unit(board:Match3Board,p:Match3Position) {\n    const a=board.getViewPositionByGridPosition(p);\n    const x=app.stage.toLocal(board.match3.toGlobal(a));\n    const y=app.stage.toLocal(board.match3.toGlobal({x:a.x+board.tileSize,y:a.y}));\n    return Math.max(1,Math.hypot(y.x-x.x,y.y-x.y));\n}\nasync function timeline(board:Match3Board,epoch:number,duration:number,draw:(t:number)=>void) {\n    let elapsed=0;\n    while(elapsed<duration){\n        if(board.getAnimationEpoch()!==epoch || board.match3.destroyed)return false;\n        draw(elapsed/duration);\n        const before=performance.now();\n        if(!(await board.waitForSpecial(1,epoch)))return false;\n        elapsed+=Math.min(32,Math.max(1,performance.now()-before));\n    }\n    if(board.getAnimationEpoch()!==epoch || board.match3.destroyed)return false;\n    draw(1);\n    return true;\n}\nasync function charge(board:Match3Board,origin:Match3Position,vertical:boolean,epoch:number,tile:number) {\n    const c=layer(), a=point(board,origin); c.position.set(a.x,a.y); c.rotation=vertical?Math.PI/2:0;\n    const s=make(Texture.from('special-row')), pulse=new Graphics(); c.addChild(pulse,s);\n    try {\n        return await timeline(board,epoch,95,t=>{\n            // Use the approved resting spear itself; no intermediate cylindrical atlas frame.\n            const scale=tile*(.94-.07*Math.sin(t*Math.PI)+.04*Math.sin(t*Math.PI/2))/Math.max(s.texture.width,s.texture.height,1);\n            s.scale.set(scale);\n            s.alpha=1;\n            const power=Math.sin(t*Math.PI/2);\n            pulse.clear().circle(0,0,tile*(.20+.24*t)).stroke({width:tile*.024,color:0xffd16a,alpha:.68*power});\n            pulse.circle(0,0,tile*.24).fill({color:0xffbf4d,alpha:.13*power});\n            for(let n=0;n<6;n++){\n                const angle=n*Math.PI/3+t*.6,rad=tile*(.52-.31*t);\n                pulse.circle(Math.cos(angle)*rad,Math.sin(angle)*rad,tile*.032).fill({color:0xffe9a1,alpha:power});\n            }\n        });\n    } finally { dispose(c); }\n}\n/** Short exhaust; the long trail is drawn in world space. */\nfunction flame(g:Graphics,tile:number,phase:number) {\n    g.clear();\n    for(let n=0;n<3;n++){\n        const wide=tile*[.184,.1196,.0506][n], length=tile*[1.24,.98,.69][n];\n        const flicker=Math.sin(phase*12+n*1.6), tip=length*(1+.10*flicker);\n        const start=tile*.20, bend=wide*.22*Math.sin(phase*10+n);\n        g.moveTo(start,-wide*.32)\n         .quadraticCurveTo(tile*.48,-wide,tip*.58,-wide*.50+bend)\n         .quadraticCurveTo(tip*.82,-wide*.24,tip,0)\n         .quadraticCurveTo(tip*.72,wide*.49,tip*.45,wide*.62)\n         .quadraticCurveTo(tile*.48,wide*.90,start,wide*.32).closePath()\n         .fill({color:[0xec7325,0xffb94d,0xfff1c4][n],alpha:[.42,.78,.96][n]});\n    }\n}\n/** Nonblocking split flash, separate from both moving heads. */\nasync function splitFlash(board:Match3Board,origin:Match3Position,vertical:boolean,epoch:number,tile:number) {\n    const c=layer(), a=point(board,origin), g=new Graphics();\n    c.position.set(a.x,a.y);c.rotation=vertical?Math.PI/2:0;c.addChild(g);\n    try{\n        await timeline(board,epoch,160,t=>{\n            const alpha=Math.pow(1-t,2.2), r=tile*(.14+.34*t);\n            g.clear().circle(0,0,r).stroke({color:0xffba48,width:tile*.032*(1-t)+.35,alpha:.62*alpha});\n            g.circle(0,0,tile*(.12+.12*t)).fill({color:0xffedaa,alpha:.38*alpha});\n            for(let n=0;n<8;n++){\n                const angle=n*Math.PI/4, d=tile*(.21+.54*t), length=tile*(.08+.09*(1-t));\n                g.moveTo(Math.cos(angle)*d,Math.sin(angle)*d).lineTo(Math.cos(angle)*(d+length),Math.sin(angle)*(d+length))\n                 .stroke({color:n%2?0xffa73a:0xffe6a0,width:tile*.03,alpha,cap:'round'});\n            }\n        });\n    }finally{dispose(c);}\n}\nasync function impact(board:Match3Board,at:Match3Position,epoch:number,tile:number) {\n    const c=layer(), a=point(board,at);c.position.set(a.x,a.y);\n    const burst=new Graphics();c.addChild(burst);\n    try{\n        await timeline(board,epoch,195,t=>{\n            const flash=Math.max(0,1-t*3.5), fade=Math.pow(1-t,1.8);\n            burst.clear().circle(0,0,tile*(.14+.22*t)).fill({color:0xffefa8,alpha:.80*flash});\n            for(let n=0;n<8;n++){\n                const angle=n*Math.PI/4+.3, r=tile*(.10+.54*t), tail=tile*(.08+.10*(1-t));\n                burst.moveTo(Math.cos(angle)*r,Math.sin(angle)*r)\n                     .lineTo(Math.cos(angle)*(r+tail),Math.sin(angle)*(r+tail))\n                     .stroke({color:n%2?0xff9b37:0xffe6a2,width:tile*.024,alpha:.86*fade,cap:'round'});\n            }\n        });\n    }finally{dispose(c);}\n}\n/** Cold flash is emitted by the obstacle renderer, only for a real ice hit. */\nexport function spearIceFlash(board:Match3Board,at:Match3Position){\n    const epoch=board.getAnimationEpoch(), tile=unit(board,at), p=point(board,at);\n    const c=layer(), g=new Graphics();c.addChild(g);c.position.set(p.x,p.y);\n    void timeline(board,epoch,180,t=>{\n        const fade=(1-t)**2, r=tile*(.15+.27*t);\n        g.clear().circle(0,0,tile*(.13+.12*t)).fill({color:0xd7f7ff,alpha:.46*fade});\n        g.circle(0,0,r).stroke({color:0x91e4ff,width:tile*.022,alpha:.65*fade});\n        for(let i=0;i<5;i++){\n            const angle=i*Math.PI*2/5+.36, d=tile*(.20+.35*t), x=Math.cos(angle)*d,y=Math.sin(angle)*d, q=tile*.035*(1-.35*t);\n            g.moveTo(x,y-q*1.5).lineTo(x+q,y).lineTo(x,y+q*1.5).lineTo(x-q,y).closePath().fill({color:i%2?0xb1edff:0x54caff,alpha:.85*fade});\n        }\n    }).catch(error=>console.warn('Spear ice flash',error)).finally(()=>dispose(c));\n}\n/** The visible nose and each hit share a single coordinate clock. */\nexport async function runSpearWave(board:Match3Board,origin:Match3Position,positions:Match3Position[],epoch:number,hit:(p:Match3Position)=>Promise<void>) {\n    const vertical=positions.some(p=>p.row!==origin.row), tile=unit(board,origin);\n    const a=point(board,origin);\n    if(!(await charge(board,origin,vertical,epoch,tile)))return;\n    const spear=Texture.from('special-row');\n    const screenStart=app.stage.toLocal({x:0,y:0}),screenEnd=app.stage.toLocal({x:app.screen.width,y:app.screen.height});\n    const axis=(p:{x:number;y:number})=>vertical?p.y:p.x;\n    const initial=axis(a), offset=tile*.22, speed=tile/45;\n    const ramp=110, tailLife=220;\n    const distanceAt=(ms:number)=>offset+speed*(ms<ramp?ms*ms/(2*ramp):ms-ramp/2);\n    const tasks:Promise<void>[]=[];\n    const seen=new Set<string>();\n    const safe=(p:Promise<void>)=>p.catch(error=>{console.warn('Spear impact art',error);});\n    void safe(splitFlash(board,origin,vertical,epoch,tile));\n    const fronts=([-1,1] as const).map(sign=>{\n        const tail=layer();tail.position.set(a.x,a.y);tail.rotation=(vertical?Math.PI/2:0)+(sign<0?Math.PI:0);\n        const trace=new Graphics();tail.addChild(trace);\n        const c=layer();c.rotation=(vertical?Math.PI/2:0)+(sign>0?Math.PI:0);\n        const visual=new Container(), mask=new Graphics(),g=new Graphics();\n        const head=new Container(), headMask=new Graphics(), s=make(spear);\n        c.addChild(visual,mask);visual.addChild(g,head,headMask);visual.mask=mask;\n        head.addChild(s);head.mask=headMask;\n        // Reuse the exact approved resting sprite. Both fronts show only its left half;\n        // rotation supplies the opposite direction, never an oversized flight atlas.\n        s.anchor.set(0,.5);\n        s.scale.set(tile*1.274/Math.max(s.texture.width,s.texture.height,1));\n        s.position.set(-tile*.23,0);\n        headMask.rect(-tile*.23,-tile,Math.max(0,s.width*.5),tile*2).fill(0xffffff);\n        const edge=sign<0?axis(screenStart):axis(screenEnd);\n        const limit=Math.max(offset,sign*(edge-initial)+tile*.65);\n        const targets=positions.map(p=>({p,d:sign*(axis(point(board,p))-initial)})).filter(x=>x.d>tile*.1).sort((x,y)=>x.d-y.d);\n        const boardEdge=Math.min(limit,Math.max(tile*.50,...targets.map(x=>x.d+tile*.50)));\n        return {sign,c,mask,g,tail,trace,limit,targets,boardEdge,edgeShown:false,next:0};\n    });\n    const duration=Math.max(180,Math.max(...fronts.map(v=>v.limit-offset))/speed+ramp/2);\n    // Continuous tapered ribbons with a shared age clock; no rectangular strips.\n    const drawTrace=(elapsed:number)=>{\n        for(const front of fronts){\n            const g=front.trace;g.clear();\n            const steps=12;\n            for(let k=steps-1;k>=0;k--){\n                const age0=k*tailLife/steps, age1=(k+1)*tailLife/steps;\n                if(elapsed<age0)continue;\n                const far=Math.min(front.limit,distanceAt(Math.max(0,elapsed-age0)));\n                const near=elapsed>=age1?Math.min(front.limit,distanceAt(elapsed-age1)):0;\n                const length=far-near;if(length<tile*.005)continue;\n                const strength=(age:number)=>Math.pow(Math.max(0,1-age/tailLife),1.8);\n                const f0=strength(age0),f1=strength(age1),alpha=(f0+f1)/2;\n                const shape=(x:number,a:number)=>tile*(.023+.1426*a)*(.86+.14*Math.sin(x/tile*6+elapsed/48));\n                const w0=shape(far,f0),w1=shape(near,f1),mid=(near+far)/2;\n                for(let n=0;n<4;n++){\n                    const scale=[1.25,1,.56,.18][n], a=w0*scale,b=w1*scale;\n                    const wave=tile*.018*Math.sin(mid/tile*9+elapsed/31+n*.6);\n                    g.moveTo(near,-b)\n                     .quadraticCurveTo(mid,-(a+b)*.5+wave,far+tile*.012,-a)\n                     .lineTo(far+tile*.012,a)\n                     .quadraticCurveTo(mid,(a+b)*.5-wave,near,b).closePath()\n                     .fill({color:[0xcd4a1b,0xf88124,0xffca51,0xffefb3][n],alpha:alpha*[.24,.62,.87,.96][n]});\n                }\n            }\n            // Each spark has a fixed emission time, stable seed and ballistic drift.\n            const last=Math.floor(elapsed/24),first=Math.max(0,Math.ceil((elapsed-tailLife)/24));\n            for(let n=first;n<=last;n++){\n                const emitted=n*24, d=distanceAt(emitted);\n                if(d>front.limit)continue;\n                const age=(elapsed-emitted)/tailLife, alpha=Math.pow(1-age,1.4);\n                for(let p=0;p<2;p++){\n                    const seed=.5+.5*Math.sin(n*12.9898+p*78.233+front.sign*2.7);\n                    const side=(n+p)%2===0?1:-1;\n                    const x=Math.max(0,d-tile*(.12+.43*seed)*age);\n                    const y=side*tile*(.10+(.35+.36*seed)*age);\n                    const size=tile*(.012+.018*seed)*(1-age*.45);\n                    g.moveTo(x,y).lineTo(Math.max(0,x-tile*(.055+.08*seed)),y-side*tile*.05)\n                     .stroke({color:0xff9f36,width:size,alpha:.7*alpha,cap:'round'});\n                    g.circle(x,y,size).fill({color:0xffc55f,alpha:.95*alpha});\n                    g.circle(x,y,size*.45).fill({color:0xfff1bf,alpha});\n                }\n            }\n        }\n    };\n    let completed=false;\n    try{\n        completed=await timeline(board,epoch,duration,t=>{\n            const elapsed=t*duration;\n            drawTrace(elapsed);\n            for(const v of fronts){\n                const travel=distanceAt(elapsed), d=Math.min(v.limit,travel);\n                v.c.position.set(a.x+(vertical?0:v.sign*d),a.y+(vertical?v.sign*d:0));\n                v.c.visible=travel<=v.limit;\n                // Fixed outward-facing nose; clip every visual at the launch centre.\n                v.mask.clear().rect(-tile*.5,-tile,d+tile*.5,tile*2).fill(0xffffff);\n                flame(v.g,tile,elapsed/100);\n                if(!v.edgeShown && travel>=v.boardEdge){\n                    v.edgeShown=true;\n                    const e=layer(), ring=new Graphics();e.addChild(ring);\n                    e.position.set(a.x+(vertical?0:v.sign*v.boardEdge),a.y+(vertical?v.sign*v.boardEdge:0));\n                    void safe(timeline(board,epoch,150,t=>{\n                        ring.clear().ellipse(0,0,tile*(.10+.13*t),tile*(.20+.26*t))\n                            .stroke({color:0xffd38b,width:tile*.018,alpha:.48*(1-t)**2});\n                        ring.rotation=vertical?Math.PI/2:0;\n                    }).then(()=>undefined).finally(()=>dispose(e)));\n                }\n                const endFade=Math.max(0,Math.min(1,(v.limit-travel)/(tile*.45)));\n                v.c.alpha=endFade;\n                while(v.next<v.targets.length && d>=Math.max(0,v.targets[v.next].d-tile*.34)){\n                    const p=v.targets[v.next++].p,key=p.row+':'+p.column;\n                    if(seen.has(key))continue;\n                    seen.add(key);\n                    if(board.getPieceByPosition(p))void safe(impact(board,p,epoch,tile));\n                    tasks.push(invokeSpearHit(hit,p));\n                }\n            }\n        });\n    }finally{\n        for(const v of fronts)dispose(v.c);\n        const clearTrace=()=>{for(const v of fronts)dispose(v.tail);};\n        if(completed){\n            void safe(timeline(board,epoch,tailLife,t=>drawTrace(duration+t*tailLife)).then(()=>undefined).finally(clearTrace));\n        }else clearTrace();\n        await Promise.all(tasks);\n    }\n}\n");
    // The extracted archives can contain different charge implementations.
    // Use the stable method declaration, and keep other special charges intact.
    const piecePath=root+'src/match3/Match3Piece.ts';
    let piece=fs.readFileSync(piecePath,'utf8');
    const chargeMethod=/\basync\s+animateCharge\s*\(\s*\)\s*(?::\s*Promise\s*<\s*void\s*>\s*)?\{/g;
    const matches=[...piece.matchAll(chargeMethod)];
    if(matches.length===1 && /\bgsap\b/.test(piece) && /\bresolveAndKillTweens\b/.test(piece)){
        piece=piece.replace(chargeMethod, m=>m+`
        if (this.name === 'special-row' || this.name === 'special-column') {
            this.lock();
            resolveAndKillTweens(this.scale);
            await gsap.to(this.scale, { x: 1.06, y: 1.06, duration: 0.055, ease: 'sine.inOut' });
            return;
        }
`);
        fs.writeFileSync(piecePath,piece);
    }else{
        console.warn('Spear charge override skipped: archive variant; accelerated flight remains enabled.');
    }
    // Ice VFX is emitted only from the actual obstacle renderer, never by guessing cell type.
    const obstacleFxPath=root+'src/ui/ObstacleLayer.ts';
    if(fs.existsSync(obstacleFxPath)){
        let obstacleFx=fs.readFileSync(obstacleFxPath,'utf8');
        const anchor='const fragment=obstacleFragmentTexture(o.kind,index);';
        if(obstacleFx.split(anchor).length===2){
            obstacleFx=obstacleFx.replace(anchor,()=>anchor+"\n            if(index===0 && o.kind==='ice' && isSpearImpactActive()) spearIceFlash(this.board,o);");
            obstacleFx="import { isSpearImpactActive, spearIceFlash } from '../match3/MatteSpearVfx';\n"+obstacleFx;
            fs.writeFileSync(obstacleFxPath,obstacleFx);
        }else console.warn('Spear ice flash skipped: alternate obstacle renderer.');
    }
    fs.writeFileSync(boardPath,board);fs.writeFileSync(fxPath,fx);
    for(const [p,s] of directEdits)fs.writeFileSync(p,s);
    console.log('Spear VFX 3.2: 30% larger flying tips, 15% fuller fire, ring-free impact, screen-edge fade; gameplay clock unchanged.');
} else {
    console.log('Premium Matte spear archive pending; existing bonuses retained.');
}

/* Temporary gameplay shell v1.2 — use the actual atlas-backed GameScreen fields. */
const temporaryGameplayArchive = 'makar-temporary-gameplay-visual-v1.zip';
if (fs.existsSync(temporaryGameplayArchive)) {
    const { execFileSync } = await import('node:child_process');
    execFileSync('unzip', ['-tq', temporaryGameplayArchive], { stdio: 'inherit' });
    execFileSync('unzip', ['-oq', temporaryGameplayArchive], { stdio: 'inherit' });
    const {createHash}=await import('node:crypto');
    const source='puzzling-potions/';
    const art='temporary-gameplay-art/';
    const atlas=source+'raw-assets/game{m}/game-atlas{tps}/';
    const read=p=>fs.readFileSync(source+p,'utf8');
    const hash=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
    const protectedDir=source+'src/match3';
    const protectedFiles=fs.readdirSync(protectedDir,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>(f.parentPath||f.path)+'/'+f.name).sort();
    const before=protectedFiles.map(hash);
    const exact=(value,pattern,replacement,label)=>{
        const matches=[...value.matchAll(new RegExp(pattern.source,pattern.flags.includes('g')?pattern.flags:pattern.flags+'g'))];
        if(matches.length!==1)throw Error('Temporary skin 1.1: '+label+' ('+matches.length+')');
        return value.replace(pattern,replacement);
    };
    let writesStarted=false;
    try {
        const screenPath='src/screens/GameScreen.ts',shelfPath='src/ui/Shelf.ts',layoutPath='src/ui/PremiumGameplayLayout.ts';
        let screen=read(screenPath),shelf=read(shelfPath),layout=read(layoutPath);
        // The packaged GameScreen has its own existing brand, dynamic panels and separate scene sprites.
        if(!screen.includes('this.brand')||!screen.includes('this.hud')||!screen.includes('this.sceneBackground')||!screen.includes('this.scene'))throw Error('Unsupported GameScreen fields: '+screen.split('\n').filter(l=>/readonly.*(Sprite|Container)/.test(l)).slice(0,12).join(' | '));
        screen=exact(screen,/this\.shelf\s*=\s*new Shelf\(\);/,m=>m+'\n        this.shelf.temporarySkin = true;','shelf construction');
        screen=exact(screen,/private readonly brand\s*=\s*Sprite\.from\(['"][^'"]+['"]\);/, "private readonly brand = Sprite.from('temp-game-logo');",'existing logo');
        // Change only the two scene sprites. No global background or shared Home logo overwritten.
        screen=exact(screen,/public\s+resize\(\s*width:\s*number,\s*height:\s*number\s*\)\s*(?::\s*void\s*)?\{/,m=>m+"\n        this.sceneBackground.texture=Texture.from('temp-game-background');\n        this.scene.texture=this.sceneBackground.texture;",'resize');
        screen=exact(screen,/this\.hud\.position\.set\([^;]+\);/,m=>m+'\n        this.hud.y += 39 * this.hud.scale.y;','HUD position');
        // Reuse the live brand sprite and its existing parent. Position it after the original layout.
        screen=exact(screen,/this\.premium\.layout\([^;]+\);/,m=>"this.brand.visible=true;\n        this.brand.alpha=1;\n        this.brand.anchor.set(.5);\n        const temporaryLogoScale=Math.min(118/Math.max(1,this.brand.texture.width),44/Math.max(1,this.brand.texture.height));\n        this.brand.scale.set(temporaryLogoScale);\n        this.brand.position.set(0,-4);\n        this.sceneShade.visible=false;\n        "+m,'logo and scene placement');
        // Keep the current portrait and all live goal labels, settings and ability callbacks.
        screen=exact(screen,/premiumGameplayLayout\(width,\s*height,\s*boardWidth,\s*boardHeight,\s*this\.shelf\.framePadding\)/,m=>m.slice(0,-1)+', true)','game layout opt-in');
        layout=exact(layout,/framePadding\?\s*:\s*(?:\{[^}]+\}|[A-Za-z_$][\w$]*)\s*\)/,m=>m.slice(0,-1)+', temporarySkin = false)','layout parameter');
        layout=exact(layout,/const top = 140 \* hudScale;/,'const top = (temporarySkin ? 179 : 140) * hudScale;','header reserve');
        // Existing default Shelf stays available; only the GameScreen instance opts into this appearance.
        shelf=exact(shelf,/\bclass\s+Shelf\s+extends\s+Container\s*\{/,m=>m+'\n    public temporarySkin = false;','visual opt-in');
        shelf=exact(shelf,/const color = sapphireCellColor\(r, c, rows\);/,'const color = this.temporarySkin ? ((r+c)%2===0 ? 0x383541 : 0x322f3a) : sapphireCellColor(r, c, rows);','charcoal cell base');
        shelf=exact(shelf,/Sprite\.from\('sapphire-cell'\)/,"Sprite.from(this.temporarySkin ? 'temp-game-cell' : 'sapphire-cell')",'cell art');
        shelf=exact(shelf,/cell\.alpha = 0;\s*cell\.visible = false;/,'cell.alpha = this.temporarySkin ? 1 : 0;\n                cell.visible = this.temporarySkin;','cell visibility');
        shelf=exact(shelf,/pixels\.data\.set\(raster\.rgba\);/,"if (this.temporarySkin) {\n                    for (let i=0;i<raster.rgba.length;i+=4) {\n                        const luma=(raster.rgba[i]*.20+raster.rgba[i+1]*.50+raster.rgba[i+2]*.30)/255;\n                        raster.rgba[i]=Math.round(73+182*luma);\n                        raster.rgba[i+1]=Math.round(36+178*luma);\n                        raster.rgba[i+2]=Math.round(20+132*luma);\n                    }\n                }\n                pixels.data.set(raster.rgba);",'warm frame material');
        const replacements={'background.png':'temp-game-background.png','logo.png':'temp-game-logo.png','cell.png':'temp-game-cell.png','moves.png':'beta7-moves.png','goals.png':'beta7-goals.png','settings.png':'beta8292-gear.png'};
        for(const [from,to] of Object.entries(replacements)){
            if(!fs.existsSync(art+from))throw Error('Missing skin art: '+from);
            if(!to.startsWith('temp-game-')&&!fs.existsSync(atlas+to))throw Error('Missing existing atlas target: '+to);
        }
        // All anchors and assets validated before any write.
        writesStarted=true;
        for(const [p,value] of [[screenPath,screen],[shelfPath,shelf],[layoutPath,layout]])fs.writeFileSync(source+p,value);
        for(const [from,to] of Object.entries(replacements))fs.copyFileSync(art+from,atlas+to);
        for(let n=0;n<protectedFiles.length;n++)if(before[n]!==hash(protectedFiles[n]))throw Error('Match3 changed: '+protectedFiles[n]);
        console.log('Temporary gameplay visual 1.2 installed; original Match3 source hashes unchanged.');
    } catch(error) {
        // Preflight is transactional for incompatible variants; no partial skin on mismatch.
        console.warn('Temporary gameplay visual 1.2: '+error.message);
        if(writesStarted) throw error;
        // Incompatible shell: leave the live gameplay source and atlas untouched.
        console.warn('Temporary skin skipped before writes; previous approved interface retained.');
    }
}


/* Campaign lives: charge only on a terminal loss or confirmed abandonment. */
{
    const root='puzzling-potions/';
    const path=root+'src/match3/Economy.ts';
    let code=fs.readFileSync(path,'utf8');
    const exact=(s,a,b,label)=>{
        if(s.split(a).length!==2)throw Error('Life-on-loss patch mismatch: '+label);
        return s.replace(a,()=>b);
    };
    code=exact(code,
        'if(reserved){s.lives--;if(!s.nextLifeAt)s.nextLifeAt=this.clock()+LIFE_INTERVAL;this.state=s;this.save();}',
        '// Admission checks availability; no life or regeneration timer is spent on entry.',
        'start');
    code=exact(code,
        'if(!won){recordOutcome(s.profile,\'loss\');',
        'if(!won){this.chargeLostLife(ticket,s,now);recordOutcome(s.profile,\'loss\');',
        'terminal loss');
    code=exact(code,
        'if(ticket.reserved){s.lives=Math.min(MAX_LIVES,s.lives+1);if(s.lives===MAX_LIVES)s.nextLifeAt=0;}',
        '// Wins leave the current life count and existing regeneration timer untouched.',
        'win');
    code=exact(code,
        "const now=this.clock(),s=this.snapshotAt(now);recordOutcome(s.profile,'abandon');",
        "const now=this.clock(),s=this.snapshotAt(now);this.chargeLostLife(ticket,s,now);recordOutcome(s.profile,'abandon');",
        'abandon');
    code=exact(code,'    abandon(ticket:Attempt)',`    /** A paid campaign attempt costs at most one life, only at terminal failure. */
    private chargeLostLife(ticket:Attempt,s:EconomyState,now:number){
        if(!ticket.reserved||ticket.practice||s.unlimitedUntil>now||s.lives<=0)return;
        s.lives--;
        if(!s.nextLifeAt)s.nextLifeAt=now+LIFE_INTERVAL;
    }
    abandon(ticket:Attempt)`,'charge helper');
    const testPath=root+'scripts/economy-regression.cjs';
    let tests=fs.readFileSync(testPath,'utf8');
    tests=exact(tests,'const a=e.begin(1);eq(e.snapshot().lives,4);','const a=e.begin(1);eq(e.snapshot().lives,5);eq(e.snapshot().nextLifeAt,0);','old admission assertion');
    tests=exact(tests,'const abandoned=e.begin(3);e.abandon(abandoned);','const abandoned=e.begin(3);eq(e.snapshot().lives,3);e.abandon(abandoned);','abandon assertion');
    tests+=`
const lifeStore=new Map(), lifeStorage={getItem:k=>lifeStore.get(k)??null,setItem:(k,v)=>lifeStore.set(k,v)};
let lifeNow=1700000000000, life=new Economy(lifeStorage,()=>lifeNow);
const a1=life.begin(1);eq(life.snapshot().lives,5);eq(life.snapshot().nextLifeAt,0);
life.finish(a1,false);eq(life.snapshot().lives,4);const deadline=life.snapshot().nextLifeAt;eq(deadline,lifeNow+LIFE_INTERVAL);
life.finish(a1,false);life.abandon(a1);eq(life.snapshot().lives,4);
const a2=life.begin(2);eq(life.snapshot().lives,4);life.finish(a2,true,details);eq(life.snapshot().lives,4);eq(life.snapshot().nextLifeAt,deadline);
const a3=life.begin(2);life.abandon(a3);life.abandon(a3);eq(life.snapshot().lives,3);eq(life.snapshot().nextLifeAt,deadline);
const p=life.begin(0);life.finish(p,false);eq(life.snapshot().lives,3);
eq(life.grantUnlimited(15),true);const u=life.begin(2);lifeNow+=16*60_000;life.finish(u,false);eq(life.snapshot().lives,3);
console.log('Life-on-loss regression passed: entry, win, loss, abandon, practice, unlimited, regeneration, duplicate finish.');
`;
    fs.writeFileSync(path,code);fs.writeFileSync(testPath,tests);
    console.log('Campaign life-on-loss policy installed: wins and entry free, loss/abandon once.');
}

/* Bomb VFX 1.0 FINAL — install approved PNG sequence only when the final asset archive is present. */
if(fs.existsSync('makar-bomb-vfx-final.zip')){
    const {execFileSync}=await import('node:child_process');
    const archive='makar-bomb-vfx-final.zip';
    execFileSync('unzip',['-tq',archive],{stdio:'inherit'});
    execFileSync('unzip',['-oq',archive,'bomb-final/*'],{stdio:'inherit'});
    // J.2.3: adapt only the extracted installer's declaration anchor to the
    // current GameEffects API. Keep all 58 approved frames and VFX code intact.
    const bombInstaller='bomb-final/install.mjs';
    const bombFxSource=fs.readFileSync('puzzling-potions/src/ui/GameEffects.ts','utf8');
    const oldBombDecl='    private specialVisual(name: string, origin: Match3Position, targets: Match3Position[], spawning: boolean) {';
    const currentBombDecl='    private specialVisual(name: string, origin: Match3Position, targets: Match3Position[], spawning: boolean, durationMs?: number) {';
    if(bombFxSource.split(currentBombDecl).length===2){
        const installer=fs.readFileSync(bombInstaller,'utf8');
        if(installer.split(oldBombDecl).length!==2)throw Error('Bomb FINAL installer declaration anchor mismatch');
        fs.writeFileSync(bombInstaller,installer.replace(oldBombDecl,currentBombDecl));
        console.log('J.2.3: Bomb FINAL installer adapted to durationMs signature; original archive preserved.');
    }else if(bombFxSource.split(oldBombDecl).length!==2){
        throw Error('Bomb FINAL: unknown GameEffects declaration');
    }
    // Older packaged Match3Piece variants have no TNT flag; adapt the
    // installer anchor without modifying the approved sequence or its timing.
    const bombPieceSource=fs.readFileSync('puzzling-potions/src/match3/Match3Piece.ts','utf8');
    const longChargeLine="        const bomb = this.name === 'special-blast' || this.name === 'special-tnt';";
    const shortChargeLine="        const bomb = this.name === 'special-blast';";
    if(bombPieceSource.split(shortChargeLine).length===2 && !bombPieceSource.includes(longChargeLine)){
        const installer=fs.readFileSync(bombInstaller,'utf8');
        if(installer.split(longChargeLine).length!==2)throw Error('Bomb FINAL installer charge anchor mismatch');
        fs.writeFileSync(bombInstaller,installer.replace(longChargeLine,shortChargeLine));
        console.log('J.2.3: Bomb FINAL installer adapted to single-bomb charge declaration.');
    }else if(bombPieceSource.split(longChargeLine).length!==2){
        throw Error('Bomb FINAL: unknown Match3Piece charge declaration');
    }
    await import('../bomb-final/install.mjs');
}else{
    console.log('Bomb FINAL asset archive pending; previous bomb art and effects retained.');
}

/* Atlantis J: final texture overlay and optimized isolated Home review. */
{
    const {execFileSync}=await import('node:child_process');
    execFileSync(process.execPath,['ci/atlantis-j-integration.mjs','--apply-on-build-checkout'],{stdio:'inherit'});
}

/* Premium Matte gameplay: install the approved modular UI last. */
await import('./premium-matte-gameplay.mjs');

/* Premium Matte launch v3: app icon and startup-only loading UI. */
await import('./premium-matte-launch.mjs');

/* Mobile bonus VFX: apply after all approved overlays. */
await import('./mobile-bonus-vfx.mjs');

/* Protect active cascades and bonus chains across level resets. */
await import('./mobile-cascade-stability.mjs');

/* Gameplay Final: match-search and private resource optimization. */
// Gameplay Final optimization deferred until its patches are validated against the complete Render build.
// The previously live mobile cascade stability and the Visual Harmony launch v4 remain enabled.

/* Visual Harmony Home: approved final character sprite only. */
await import('./visual-harmony-home-v3.mjs');

/* Visual Harmony: Home avatar portrait only. */
await import('./visual-harmony-avatar-v1.mjs');

/* Visual Harmony 1.6: approved Atlantis end-of-level emotions. */
await import('./visual-harmony-emotions-v2.mjs');

/* Visual Harmony 1.7: victory popup over retained board. */
await import('./visual-harmony-victory-window.mjs');

/* Functional audit: bonus pairs and sequential sphere transformations. */
await import('./bonus-audit-v1.mjs');

/* Functional audit: obstacle turn boundaries and level definitions. */
await import('./obstacle-audit-v1.mjs');

/* Atlantis provisional level balance. */
await import('./atlantis-balance-v1.mjs');

/* Home resource lifetime and redundant dock asset loading. */
await import('./mobile-performance-v1.mjs');

/* Mobile performance V2: reduce matching allocations and index overlapping groups. */
await import('./mobile-match-search-v2.mjs');

/* Author UI geometry V1: preserve artwork and align Home components. */
await import('./author-ui-geometry-v1.mjs');

/* Author UI 2.1: splash-harmonized standalone upper HUD art. */
await import('./author-ui-upper-hud-v2.mjs');

/* Author UI 2.6: final Home artwork and validated WebP assets. */
await import('./author-ui-home-final.mjs');

/* Validate final Home resources in the production build output. */
await import('./author-ui-home-audit-fix.mjs');

/* Author UI 2.7: compact shared portrait navigation. */
await import('./author-ui-dock-compact-v1.mjs');

/* Author Map 1.0: interactive Atlantis with read-only campaign state. */
await import('./author-map-v1-install.mjs');

/* Author Rating 1.0: approved Atlantis leaderboard presentation, no ranking-state changes. */
await import('./author-rating-v1-install.mjs');

/* Author Team 1.0: original team presentation, shared Rating artwork, preserve state. */
await import('./author-team-v1-install.mjs');

/* Author Shop 1.0: original shop presentation; existing economy retained. */
await import('./author-shop-v1-install.mjs');

/* Author Popups 1.0: shared approved Atlantis artwork and independent animated layers. */
await import('./author-popups-v1-install.mjs');

/* Author Game Field 2.0: splash harmonized gameplay and unified dock. */
await import('./author-game-field-v2-install.mjs');

/* Author Makar Motion: seven-frame animated portrait, no gameplay changes. */
await import('./author-makar-motion-v1-install.mjs');

/* Author Victory Motion: registered run, jump and celebration, no gameplay changes. */
await import('./author-victory-motion-v1-install.mjs');

/* Author Puzzle Reveal: actual registered mask flight after new Atlantis wins. */
await import('./author-puzzle-motion-v1-install.mjs');

/* Author Picture Complete: one-shot celebration after the final Atlantis puzzle placement. */
await import('./author-picture-complete-v1-install.mjs');

/* Author World Transition: first completed Atlantis chapter, existing collection reward. */
await import('./author-world-transition-v1-install.mjs');

/* Author Collection: six-world native gallery and matching read-only map diary. */
await import('./author-collection-v2-install.mjs');

/* Reward Animation 2.0: actual credited deltas, authored resource flights. */
await import('./author-reward-motion-v2-install.mjs');

/* Game Feel 2.0: cosmetic tile response, cascade clarity and matching textured debris. */
await import('./author-game-feel-v2-install.mjs');

/* Sound & Haptics 2.0: authored cues, device capabilities and non-overlapping legacy fallback. */
await import('./author-sound-haptics-v2-install.mjs');

/* Performance & Stability 3.0: single-flight routing, bounded font work, deferred warmup and canvas cleanup. */
await import('./performance-v3-install.mjs');

/* RC audit: normalize generated Home source before strict formatting/lint/type gates. */
await import('./release-candidate-audit-v1.mjs');

/* AC.19.1: final mandatory approved Adventure Crafted overlay. */
await import("./ac19-adventure-crafted/install.mjs");

/* AC.20.19: verified performance and stability overlay, after AC.20.18. */
await import('./ac19-adventure-crafted/ac219-install.mjs');

/* AC.20.20: first verified iPhone acceptance polish, staged without deployment. */
await import('./ac19-adventure-crafted/ac220-install.mjs');

/* AC.20.21: original bonus depth and Phoenix open-wing hunting flight. */
await import('./ac19-adventure-crafted/ac221-install.mjs');

/* AC.20.22: compact bonus birth, staged entrance, flock separation and lock-slot gravity. */
await import('./ac19-adventure-crafted/ac222-install.mjs');

/* AC.20.23: ice participates in color matches without moving the covered chip. */
await import('./ac19-adventure-crafted/ac223-install.mjs');

/* AC.20.24: dead-board recovery, animated goal counters, contact shadows and obstacle fit. */
await import('./ac19-adventure-crafted/ac224-install.mjs');

/* AC.20.25: vine-covered chip matches and uninterrupted position-linked bonus rotation. */
await import('./ac19-adventure-crafted/ac225-install.mjs');

/* AC.20.26: separate TNT, overlapping staggered Phoenix flights, orbit merges, live fuse and QA bonus setup. */
await import('./ac19-adventure-crafted/ac226-install.mjs');

/* AC.20.27: three fast birth turns and two true horizontal depth combination orbits. */
await import('./ac19-adventure-crafted/ac227-install.mjs');

/* AC.20.28: immediate rocket pairs; heavy accelerating bomb/TNT orbits with upright rockets. */
await import('./ac19-adventure-crafted/ac228-install.mjs');

/* AC.20.29: independent columns settle and reopen input during unrelated bonus effects. */
await import('./ac19-adventure-crafted/ac229-install.mjs');

/* AC.20.30: original bonus presentation, safe teleport, motion and combination regression. */
await import('./ac19-adventure-crafted/ac230-install.mjs');

/* AC.21.01: original single horizontal spear activation; formation review pending. */
await import('./ac19-adventure-crafted/ac2101-install.mjs');

/* AC.21.02: randomize the real spear reward once, not during match prediction. */
await import('./ac19-adventure-crafted/ac2102-install.mjs');

/* AC.21.03: readable original bonus birth, local cell release and contracted tile breaks. */
await import('./ac19-adventure-crafted/ac2103-install.mjs');

/* AC.21.04: original vertical spear launch, local match highlights and guarded orientation. */
await import('./ac19-adventure-crafted/ac2104-install.mjs');

/* AC.21.05: original standalone bomb and TNT shockfront, living fuse, retained combo damage. */
await import('./ac19-adventure-crafted/ac2105-install.mjs');

/* AC.21.06: original Phoenix flight illumination and predictive matching hint. */
await import('./ac19-adventure-crafted/ac2106-install.mjs');

/* AC.21.07: parallel same-swipe Phoenix flight and local bonus settling. */
await import('./ac19-adventure-crafted/ac2107-install.mjs');

/* AC.21.08: original sphere absorption, concurrent local gravity and bonus cascades. */
await import('./ac19-adventure-crafted/ac2108-install.mjs');

/* AC.22.01–05: Core Physics — original field physics, independent columns, lighting and shock response. */
await import('./ac19-adventure-crafted/ac2205-install.mjs');

/* AC.22.06–09: Game Feel 4.0 — continuous formation, original Phoenix flight, contextual hints and combination presentation. */
await import('./ac19-adventure-crafted/ac2209-install.mjs');

/* AC.22.10–12: Game Feel 4.0 — readable portrait reactions, guarded result transitions, coalesced HUD and effect performance. */
await import('./ac19-adventure-crafted/ac2212-install.mjs');

/* AC.23: Game Feel 4.0 integrated audit — failure isolation, sprite lifecycle, current regression contracts. */
await import('./ac19-adventure-crafted/ac23-install.mjs');
await import('./ac19-adventure-crafted/ac23-stabilize.mjs');

/* AC.24.01: first iPhone feedback — layered hot fireballs, delayed smoke and bounded flame-front sprites. */
await import('./ac19-adventure-crafted/ac2401-install.mjs');

/* AC.24.02: common accelerating drop clock, contact suspension and five independently tumbling cuts. */
await import('./ac19-adventure-crafted/ac2402-install.mjs');

/* AC.24.03: continuous angular momentum, tight depth-layered wind and readable bonus birth. */
await import('./ac19-adventure-crafted/ac2403-install.mjs');

/* AC.24.04: coherent combined blasts, radial hit clocks, elastic absorption and focused attacks. */
await import('./ac19-adventure-crafted/ac2404-install.mjs');

/* AC.24.05: material-specific obstacle fractures, registered stage handoff and bounded effect cleanup. */
await import('./ac19-adventure-crafted/ac2405-install.mjs');

/* AC.24.06: confirmed chromatic absorption, complete plasma return and continuous anchored collapse. */
await import('./ac19-adventure-crafted/ac2406-install.mjs');

/* AC.24.07: registered double-sphere charge, synchronized radial destruction and distinct small-field Phoenix carriers. */
await import('./ac19-adventure-crafted/ac2407-install.mjs');

/* AC.24.08: harmonized secondary atmosphere, cross-family visual load, full-strength primary impacts. */
await import('./ac19-adventure-crafted/ac2408-install.mjs');

/* AC.24.09: primary contact priority, bounded reuse and integrated AC.24 stress audit. */
await import('./ac19-adventure-crafted/ac2409-install.mjs');

/* AC.24.10: readable bonus birth, solid authored views, raised depth and continuous landing. */
await import('./ac19-adventure-crafted/ac2410-install.mjs');

/* AC.24.11: raised emergence, readable side view and controlled front-facing settlement. */
await import('./ac19-adventure-crafted/ac2411-install.mjs');

/* AC.24.12: motion-interpolated emergence and consistent current Phoenix flight art. */
await import('./ac19-adventure-crafted/ac2412-install.mjs');

/* AC.24.13: complete forward bonus turn and unfolding full golden Phoenix with colored pendant. */
await import('./ac19-adventure-crafted/ac2413-install.mjs');

/* AC.24.14: continuous 720-degree emergence and Phoenix combination launch cross. */
await import('./ac19-adventure-crafted/ac2414-install.mjs');

/* AC.24.14: align the legacy Phoenix regression boards with launch damage. */
await import('./ac19-adventure-crafted/ac2414-buildfix-install.mjs');

/* AC.24.14: strict TypeScript return type on optional flow lookup. */
await import('./ac19-adventure-crafted/ac2414-typefix-install.mjs');

/* AC.24.14: full-regression fixtures validate launch cross, tiny boards and real wave timing. */
await import('./ac19-adventure-crafted/ac2414-auditfix-install.mjs');

/* AC.25.01: one original rigid 3D bomb model, 96 true angular views and continuous 720-degree landing. */
await import('./ac19-adventure-crafted/ac2501-install.mjs');

/* AC.25.01B: six original rigid bonus turntables; share approved bomb emergence and exact landing. */
await import('./ac19-adventure-crafted/ac2501b-install.mjs');

/* AC.25.02: four original rigid chips, material-specific solid cuts, exact contact. */
await import('./ac19-adventure-crafted/ac2502-install.mjs');
await import('./ac19-adventure-crafted/ac2503-install.mjs');
await import('./ac19-adventure-crafted/ac2504-install.mjs');

/* Balance: double bomb 6x6, shared footprint and safe parallel-action reservation. */
await import('./ac19-adventure-crafted/bomb-bomb-6x6-install.mjs');

/* AC.25.05: four forward rigid revolutions with real gravity handoff. */
await import('./ac19-adventure-crafted/ac2505-install.mjs');

/* AC.25.06: round 3D-derived galaxy core with a stationary two-part golden orbit. */
await import('./ac19-adventure-crafted/ac2506-install.mjs');

/* AC.25.08: shared obstacle layers, legacy compatibility and first-wave V2 field foundation. */
await import('./ac19-adventure-crafted/ac2508-install.mjs');

/* AC.25.09: isolated first-wave obstacle preview with registered original 3D-derived art. */
await import('./ac19-adventure-crafted/ac2509-install.mjs');

/* AC.25.10: color-gated and layered original obstacles; additional isolated QA boards. */
await import('./ac19-adventure-crafted/ac2510-install.mjs');

/* AC.25.11: directional idol rays, settled turtle advances, eggs and coconuts. */
await import('./ac19-adventure-crafted/ac2511-install.mjs');

/* AC.25.12: bonus traps, frost warnings, sand absorption and pearl shells. */
await import('./ac19-adventure-crafted/ac2512-install.mjs');

/* AC.25.13: color-fed parrots, growing seeds, segmented statues and three independent Atlantis runes. */
await import('./ac19-adventure-crafted/ac2513-install.mjs');

/* AC.25.14: quarter-turn discs, glowing ground mushrooms, dinosaur cages and real wind shifts. */
await import('./ac19-adventure-crafted/ac2514-install.mjs');

/* AC.25.15: seeker birds, confirmed storm strikes, local shock waves and linked treasury keys. */
await import('./ac19-adventure-crafted/ac2515-install.mjs');

/* AC.25.16: fruit vines, sealed sarcophagi, armored golems and warned ice guardians. */
await import('./ac19-adventure-crafted/ac2516-install.mjs');

/* AC.25.17: paired rune goals, reinforced chains, real sand-worm patrols and marked lightning. */
await import('./ac19-adventure-crafted/ac2517-install.mjs');

/* AC.25.18: ground magma, regeneration by settled turn, shell-to-sand amphora and colored barriers. */
await import('./ac19-adventure-crafted/ac2518-install.mjs');

/* AC.25.19: moving ground platforms, flooding altars, color-cycling prisms and shielded patrols. */
await import('./ac19-adventure-crafted/ac2519-install.mjs');

/* AC.25.20: settled-turn chameleons and real warned ordinary-chip vortex suction; catalog complete. */
await import('./ac19-adventure-crafted/ac2520-install.mjs');

/* AC.25.21: combined field audit and prevent same-wave duplicate carrier consumption. */
await import('./ac19-adventure-crafted/ac2521-install.mjs');

/* AC.26: remaining-move countdown, real bonus finale and no post-win matches. */
await import('./ac19-adventure-crafted/ac26-install.mjs');

/* Home UI V3: approved chapter art, profile appearance and independent flat dock. */
await import('./home-v3/install.mjs');

/* Original optional Atlantis treasure rooms and atomic one-time coin rewards. */
await import('./mini-treasure/install.mjs');

/* Final Sapphire Popups: shared gameplay tutorial and victory visual material. */
await import('./sapphire-popups/install.mjs');

/* Production obstacle progression: independent level introductions, mixed fields, first-time tutorials. */
await import('./obstacle-campaign/install.mjs');

/* Phoenix V80: two original 96-view game atlases, preserve existing mechanics. */
await import('./phoenix-v80/install.mjs');

/* Reference Chips 1: approved original four-chip art, applied after all gameplay and Phoenix overlays. */
await import('./ac19-adventure-crafted/reference-chip-v1-install.mjs');

/* Model Preview 1: original V8 bomb, V6 spear/TNT/sphere and V81 Phoenix models, after all board-art overlays. */
await import('./models-preview-1/install.mjs');

/* Flight-only Phoenix Hunter V24, original authored fully articulated bird. */
await import('./phoenix-hunter-v24/install.mjs');

/* Test chamber picker: apply only after all historical overlays. */
await import('./mini-treasure/qa-install.mjs');

/* Economy 1.0: shared escalating continue prices, balanced rewards, preserve existing saves. */
await import('./economy-v1/install.mjs');

/* Level Balance 1.0: fixed live budgets and goals for 200 levels, after Economy and obstacle progression. */
await import('./level-balance-v1/install.mjs');

/* Difficulty Curve 1.0: fixed challenge cadence, after Level Balance; existing reward tiers unchanged. */
await import('./difficulty-curve-v1/install.mjs');

/* Progression 1.0: reconcile campaign, diary, painting, island and existing reward receipts. */
await import('./progression-v1/install.mjs');

/* Economy & Progression Stress 1.0: resample verified trials and assert exact live wallet/progression settlement. */
await import('./economy-stress-v1/install.mjs');

/* Economy Balance 1.1: fixed display-tier campaign payouts; preserve prices, events and prior wallet receipts. */
await import('./economy-balance-v11/install.mjs');

/* Economy Balance 1.2: optional single-life and 30-minute coin offers, existing shop confirmation and prices retained. */
await import('./economy-balance-v12/install.mjs');

/* Economy Balance 1.3: original permanent cosmetic frames, atomic ownership and free equip. */
await import('./economy-balance-v13/install.mjs');

/* Final economy/progression audit: integrated receipts and preservation of authentic treasure eligibility. */
await import('./economy-final-audit-v1/install.mjs');

/* Economy Reliability 1.0: durable campaign victory and visible event difficulty. */
await import('./economy-reliability-v1/install.mjs');

/* Release Regression Cleanup 1.0: approved current fixture contracts, all checks remain enabled. */
await import('./release-regression-cleanup-v1/install.mjs');

/* Obstacle 3D Production 2.0: original crate model renders; stage mechanics unchanged. */
await import('./obstacle-3d-production-v2/install.mjs');

/* Crate Destruction 2.0: original model-derived debris, individual hit poses and bounded cleanup. */
await import('./crate-destruction-v2/install.mjs');

/* Ice Production 2.0: shared thin transparent cover for legacy and V2 ice; original gameplay unchanged. */
await import('./ice-production-v2/install.mjs');

/* Vine Wrap 2.1: approved thick coils, 13-frame material retraction, original live carrier/rules. */
await import('./vine-production-v2/install.mjs');

/* Shell & Honey 2D Production 1.0: approved original frames and seam-free dynamic material. */
await import('./shell-honey-production-v1/install.mjs');

/* Obstacle Harmony 4.0: approved original 2D sprites, live crate reveal and fitted chip wraps. */
await import('./obstacle-harmony-v4/install.mjs');

/* Obstacle Harmony 5.3: approved full-cell plants, stone stages and downward whole-organic debris. */
await import('./obstacle-harmony-v5/install.mjs');

/* Phoenix Eater 1.2: approved 2D matte replacement for live generators. */
await import("./phoenix-eater-v12/install.mjs");

/* Obstacle Harmony 6.1: approved layered water and moss, square altar. */
await import("./obstacle-harmony-v61/install.mjs");

/* Treasure Chest 2.0: color collection opens real temporary board regions. */
await import("./treasure-region-v2/install.mjs");

/* Amphora Water 2.1: registered ceramic stages, liquid drain and falling fragments. */
await import("./amphora-water-v21/install.mjs");

/* Crystal Growth 1.0: approved four-color staged crystal with match energy and HUD flight. */
await import("./crystal-growth-v1/install.mjs");

/* Sand Production 1.0: fixed two-stage dry sand, gravity-driven grains, registered cell layers. */
await import("./sand-production-v1/install.mjs");

/* Frontier 2.0: permanent idol rays, turn-phased dinosaur egg, bottom-exit turtle and coconut art. */
await import("./frontier-obstacles-v2/install.mjs");

/* Hazards 2D 1.0: approved trap, frost totem, sand vortex, pearl shell and goal flight. */
await import("./hazards-2d-v1/install.mjs");

/* Reward Obstacles 1.0: approved 2D parrot, seeds, statue, heart, and staggered disc charges. */
await import("./reward-obstacles-v1/install.mjs");

/* Devices 2D 1.0: five approved obstacles and seeker return. */
await import("./devices-2d-v1/install.mjs");

/* Ruins 2D 1.0: approved shock totem, treasury, fruit vine, sarcophagus and golem. */
await import("./ruins-2d-v1/install.mjs");

/* Guardians 2D 1.0: approved ice guardian, paired runes, fitted reinforced chains, sand worm and lightning orb. */
await import("./guardians-2d-v1/install.mjs");

/* Elemental 2D 1.0: approved magma, regenerating crystal, sand amphora, colored barrier and moving platform. */
await import("./elemental-2d-v1/install.mjs");

/* Finale 2D 1.0: approved water altar, prism, moving guardian, chameleon and magic vortex. */
await import("./finale-2d-v1/install.mjs");

/* Obstacle Polish 1.0: bounded indicator geometry, direct cell queries, safe impact lifecycle. */
await import("./obstacle-polish-v1/install.mjs");

/* Obstacle Interaction 1.0: explicit device/native impacts and ordered chain reactions. */
await import("./obstacle-interaction-v1/install.mjs");

/* Obstacle Balance 1.0: validated post-curve move deltas, isolated from QA. */
await import("./obstacle-balance-v1/install.mjs");

/* Obstacle Final QA 1.0: cold approved art, missing-only retry and lifecycle release gates. */
await import("./obstacle-final-qa-v1/install.mjs");

/* Vine Direct 1.0: matched carrier or direct bonus only, repeat final QA. */
await import("./obstacle-vine-direct-v1/install.mjs");

/* Level Design 1.0: fixed, validated campaign adjustments for the revised ordinary vine. */
await import("./level-design-v1/install.mjs");

/* Level Variety 1.0: original silhouette and repeat encounter formation design. */
await import("./level-variety-v1/install.mjs");

/* Level Playtest 1.0: independent audit and final guarded move allowances. */
await import("./level-playtest-v1/install.mjs");

/* Level Onboarding 1.0: actual campaign introduction and optional recipe guidance. */
await import("./level-onboarding-v1/install.mjs");

/* Level Final QA 1.0: settled last move and end-to-end campaign verification. */
await import("./level-final-qa-v1/install.mjs");

/* Gameplay Integration 1.0: actual hand-tool routing and attempt lifecycle. */
await import("./gameplay-integration-v1/install.mjs");

/* Gameplay Performance 1.0: remove redundant per-frame and cascade work. */
await import("./gameplay-performance-v1/install.mjs");

/* Gameplay Stress 1.0: stress coverage and containment of speculative gravity failure. */
await import("./gameplay-stress-v1/install.mjs");

/* Gameplay Device Profiling 1.0: opt-in local device diagnostics and report. */
await import("./gameplay-device-profiling-v1/install.mjs");

/* UI Motion & Visual Polish 1.0: original sapphire transitions, compact tips and safe puzzle reveal. */
await import('./ui-motion-polish-v1/install.mjs');

/* Home Screen Life 1.0: lightweight original atmospheric motion on a separate layer. */
await import('./home-screen-life-v1/install.mjs');

/* Navigation & Popup Motion 1.0: bounded transitions, original Sapphire interfaces. */
await import('./navigation-popup-motion-v1/install.mjs');

/* Reward & Progression Polish 1.0: bounded original reward flights, real activity feedback and previous fixture compatibility. */
await import('./reward-progression-polish-v1/install.mjs');

/* Premium UI Refinement 1.0: shared sapphire materials, contrast and compact labels. */
await import('./premium-ui-refinement-v1/install.mjs');

/* Interface Integration QA 1.0: category intent, modal lifetime, map history. */
await import('./interface-integration-qa-v1/install.mjs');

/* Phoenix B17 Final Flight Polish: final flight-only overlay and verified local fallback. */
await import('./phoenix-b17-final/install.mjs');

await import('./interface-performance-v2/install.mjs');

/* Phoenix B18.5: approved hunting flight, visual-only gusts and compact contact atlases. */
await import('./phoenix-b185-final/install.mjs');

/* UI Experience 3.1N: approved five-tab visual integration on live game state. */
await import('./ui-experience-31n-live/install.mjs');

/* Scarab V7: replace the native Phoenix presentation, preserve all game mechanics. */
await import('./scarab-v7/install.mjs');

/* UI Experience 3.2: approved expanding dock and compact two-row profile panel. */
await import('./ui-dock-32/build.mjs');

/* Sapphire Home V1: independent home, puzzle and island pages; original art, unified blue satin material. */
await import('./sapphire-home-v1/install.mjs');

/* Approved independent A V4 HUD sprites and transparent responsive composition. */
await import('./hud-v4/install.mjs');

await import('./dock-b10/install.mjs');


/* Home C03: locked reference scene and existing activity routes. */
await import('./home-c03/install.mjs');

/* C04.01: matte dock volume and safe-area refinement, no new artwork. */
await import('./dock-c0401/install.mjs');

/* C04.01 reference glyph correction: compact map, podium, tent, group and red-white shop. */
await import('./dock-c0401-icons/install.mjs');

/* C04.01 finishing touches and C04.02 home typography: no art or route changes. */
await import('./home-c0402/install.mjs');

/* C04.03: original stone contour glow, lightweight cached overlay. */
await import('./home-c0403/install.mjs');

/* C04.03 Motion: finite responsive control feedback without changing the locked art. */
await import('./home-c0403-motion/install.mjs');


/* Game Field UI 2.0 — approved V3: live HUD, board cells and atmospheric backdrop. */
await import('./game-field-ui-v3/install.mjs');

// Bonus Atlas V8: final visual-only overlay after the approved field V3.
await import('./bonus-atlas-v8/install.mjs');

// Special Effects 1.0: visual-only animated effects after V8 bonus models.
await import('./special-effects-v1/install.mjs');

// Scarab Formation V1: independent simultaneous native 3D flight lanes.
await import('./scarab-formation-v1/install.mjs');

// Scarab Choreography V2: lateral departure before camera-facing scan, smaller models.
await import('./scarab-choreography-v2/install.mjs');

// Scarab Departure V3: left-first staggered spatial launch.
await import('./scarab-departure-v3/install.mjs');

// Parallel Gameplay 2.0: static V2 capabilities, independent match batches and scarab column settlement.
await import('./parallel-gameplay-v2/install.mjs');

// Parallel Gameplay 2.1: guarded local device turns, no early gravity.
await import('./parallel-gameplay-v21/install.mjs');

// Game Field V4: native 9-column × 11-row gameplay and campaign migration.
await import('./game-field-ui-v4/install.mjs');

// Game Feel 2.0 — original V4 gravity travel, formation followers and landed-column cascade flow.
await import('./game-feel-v2/install.mjs');

// Parallel Gameplay 3.0: independent prepared scarab taps with exact ownership.
await import('./parallel-gameplay-v3/install.mjs');

// Destruction FX 2.0 — compact original V4 material fracture and bounded local contact.
await import('./destruction-fx-v2/install.mjs');

// Bonus FX 2.0 / spear — V4 golden split, narrow wake and synchronized contact.
await import('./bonus-fx-v2-spear/install.mjs');

// Bonus FX 2.0 / blast — compact V4 explosive core and exact pressure footprint.
await import('./bonus-fx-v2-blast/install.mjs');

// Bonus FX 2.0 / scarab — smaller native flight, readable aim and precise impact.
await import('./bonus-fx-v2-scarab/install.mjs');

// Bonus FX 2.0 / sphere — progressive plasma, true absorption and precise radial front.
await import('./bonus-fx-v2-sphere/install.mjs');

// Bonus Combinations 2.0 — pair-specific focal cues and native impact ownership.
await import('./bonus-combinations-v2/install.mjs');

// Obstacle FX 2.0 — material-specific confirmation and compact fallback fragments.
await import('./obstacle-fx-v2/install.mjs');

// Gameplay Integration QA 2.0 — drain sibling falls and recover failed visual landings.
await import('./gameplay-integration-v2/install.mjs');

// Gameplay Visual Polish 2.0 — structural depth, secondary-only visual priority and stable live board.
await import('./gameplay-visual-polish-v2/install.mjs');

// Bonus Creation FX 2.0 — compact local model emergence on the real gravity clock.
await import('./bonus-creation-fx-v2/install.mjs');
