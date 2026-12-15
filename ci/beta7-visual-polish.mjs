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
    execFileSync('unzip', ['-tq', archive], { stdio: 'inherit' });
    execFileSync('unzip', ['-oq', archive], { stdio: 'inherit' });
    // The archive's original installer expected an older, byte-identical wave body.
    // Keep the actual post-overlay game rules intact and attach visual-only hooks.
    const boardPath = 'puzzling-potions/src/match3/Match3Board.ts';
    const importLine = "import { spearCharge, spearFlight, spearImpact } from './MatteSpearVfx';";
    let boardSource = fs.readFileSync(boardPath, 'utf8');
    if (!boardSource.includes('matteOriginalPopRocketWave')) {
        const declaration = /^([ \t]*)public\s+async\s+popRocketWave\s*\(\s*origin\s*:\s*Match3Position\s*,\s*positions\s*:\s*Match3Position\s*\[\s*\]\s*,?\s*\)\s*(?::\s*Promise\s*<\s*void\s*>\s*)?\{/m;
        const found = declaration.exec(boardSource);
        if (!found) throw new Error('Spear compatibility: wave declaration not found; existing rules left intact');
        const indent = found[1];
        const begin = found.index + found[0].length;
        const tail = boardSource.slice(begin);
        const close = new RegExp('^' + indent + '\\}[ \\t]*\\r?
} else {
    console.log('Premium Matte spear archive pending; existing bonuses retained.');
}
, 'm').exec(tail);
        let hitHooks = 0;
        if (close) {
            const body = tail.slice(0, close.index);
            // Trigger the impact on the original damage call, not on a guessed target list.
            const changedBody = body.replace(/^([ \t]*)(await\s+this\.popPiece\(\s*([A-Za-z_$][\w$]*)\s*,\s*true\b)/gm, (_match, ws, call, position) => {
                hitHooks++;
                return ws + 'void spearImpact(this, ' + position + ', this.getAnimationEpoch()).catch(error => console.warn("Spear impact VFX", error));\n' + ws + call;
            });
            boardSource = boardSource.slice(0, begin) + changedBody + tail.slice(close.index);
        }
        const wrapper = [
            indent + 'public async popRocketWave(origin: Match3Position, positions: Match3Position[]) {',
            indent + '    const epoch = this.getAnimationEpoch();',
            indent + '    const vertical = positions.some(p => p.row !== origin.row);',
            indent + '    const horizontal = positions.some(p => p.column !== origin.column);',
            indent + '    if (vertical && horizontal) { await this.matteOriginalPopRocketWave(origin, positions); return; }',
            indent + '    const along = (p: Match3Position) => vertical ? p.row - origin.row : p.column - origin.column;',
            indent + '    const negative = Math.max(0, ...positions.map(p => -along(p)));',
            indent + '    const positive = Math.max(0, ...positions.map(along));',
            indent + '    try { if (!(await spearCharge(this, origin, vertical, epoch))) return; } catch (error) { console.warn("Spear charge VFX", error); }',
            indent + '    if (epoch !== this.getAnimationEpoch()) return;',
            indent + '    const safe = (promise: Promise<void>) => promise.catch(error => { console.warn("Spear flight VFX", error); });',
            ...(hitHooks ? [] : [
                indent + '    // Compatibility fallback: original damage rules remain authoritative.',
                indent + '    for (const p of positions) {',
                indent + '        const distance = Math.abs(along(p));',
                indent + '        if (distance > 0) void safe((async () => { if (await this.waitForSpecial(distance * this.rocketCellMs, epoch)) await spearImpact(this, p, epoch); })());',
                indent + '    }',
            ]),
            indent + '    await Promise.all([this.matteOriginalPopRocketWave(origin, positions), safe(spearFlight(this, origin, vertical, -1, negative, epoch)), safe(spearFlight(this, origin, vertical, 1, positive, epoch))]);',
            indent + '}',
            '',
        ].join('\n');
        boardSource = boardSource.replace(declaration, match => wrapper + '\n' + match.replace('public', 'private').replace('popRocketWave', 'matteOriginalPopRocketWave'));
        if (!boardSource.includes(importLine)) boardSource = importLine + '\n' + boardSource;
        fs.writeFileSync(boardPath, boardSource);
        // Remove only the direct old row/column activation effect. Keep spawn and combo effects.
        for (const [file, name] of [['Match3SpecialRow.ts', 'special-row'], ['Match3SpecialColumn.ts', 'special-column']]) {
            const p = 'puzzling-potions/src/match3/specials/' + file;
            const s = fs.readFileSync(p, 'utf8');
            const direct = new RegExp('^[ \\t]*this\\.match3\\.board\\.specialVisual\\(\\s*[\\x27\\x22]' + name + '[\\x27\\x22]\\s*,\\s*position\\s*,\\s*list\\s*\\);[ \\t]*\\r?\\n', 'gm');
            const matches = [...s.matchAll(direct)];
            if (matches.length === 1) fs.writeFileSync(p, s.replace(direct, ''));
            else console.log('Spear compatibility: direct legacy hook count', name, matches.length);
        }
        console.log('Spear compatibility: preserved existing wave rules; exact impact hooks:', hitHooks);
    }
    const spearAtlas = 'puzzling-potions/raw-assets/game{m}/game-atlas{tps}/';
    for (const [name, count] of Object.entries({charge:7,split:6,flight:6,wave:7,sparks:4,smoke:4})) {
        for (let i = 0; i < count; i++) {
            const p = spearAtlas + 'spear-' + name + '-' + String(i).padStart(2, '0') + '.png';
            if (!fs.existsSync(p)) throw new Error('Missing approved spear texture: ' + p);
        }
    }
    console.log('Premium Matte Spear VFX compatibility installer complete.');
} else {
    console.log('Premium Matte spear archive pending; existing bonuses retained.');
}
