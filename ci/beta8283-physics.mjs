// BETA 8.2.8.3: outward shatter, independent spin and ballistic gravity.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
function edit(file,a,b){const p=root+file,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Patch mismatch '+file+' / '+a);fs.writeFileSync(p,s.replace(a,b));}
const tile='src/ui/TileBreak.ts';
edit(tile,'TILE_FRAGMENT_LIFE = 480','TILE_FRAGMENT_LIFE = 620');
edit(tile,`export function tileFragmentPose(index: number, age: number, tile: number) {
    const t = Math.min(1, Math.max(0, age / TILE_FRAGMENT_LIFE));
    const lane=(index+.5)/TILE_FRAGMENT_COUNT*2-1;
    return { x: tile*lane*.26*t, y: tile*((.24+.09*(index%3))*t+1.35*t*t),
        rotation: (index % 2 ? 1 : -1) * t * 0.42, scale: 1 - 0.44 * t, alpha: (1 - t) ** 1.25 };
}`,`function fragmentAngle(index: number) { return (index * 60 - 60) * Math.PI / 180; }
export function tileFragmentAnchor(index: number) {
    const angle = fragmentAngle(index);
    return { x: .5 + .23 * Math.cos(angle), y: .5 + .23 * Math.sin(angle) };
}
export function tileFragmentPose(index: number, age: number, tile: number) {
    const seconds = Math.min(TILE_FRAGMENT_LIFE, Math.max(0, age)) / 1000;
    const progress = seconds * 1000 / TILE_FRAGMENT_LIFE;
    const angle = fragmentAngle(index);
    const speed = 2.0 + .18 * (index % 3);
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed * .62 - .25;
    return { x: tile * vx * seconds, y: tile * (vy * seconds + 5.2 * seconds * seconds),
        rotation: (index % 2 ? 1 : -1) * seconds * (2.4 + .45 * (index % 3)),
        scale: 1, alpha: Math.min(1, (1 - progress) / .38) };
}`);
const fx='src/ui/GameEffects.ts';
edit(fx,"import { TILE_FRAGMENT_COUNT, TILE_FRAGMENT_LIFE, GOAL_FLIGHT_START_SCALE, GOAL_FLIGHT_END_SCALE, tileFragmentPose } from './TileBreak';","import { TILE_FRAGMENT_COUNT, TILE_FRAGMENT_LIFE, GOAL_FLIGHT_START_SCALE, GOAL_FLIGHT_END_SCALE, tileFragmentAnchor, tileFragmentPose } from './TileBreak';\nimport { pieceArtScale } from './BoardVisualStyle';");
edit(fx,`            sprite.position.set(point.x, point.y);
            sprite.width = sprite.height = tile;
            this.fragmentLayer.addChild(sprite);
            this.fragments.push({ sprite, point, tile, index, age: 0 });`,`            const anchor = tileFragmentAnchor(index);
            const size = tile * pieceArtScale(name);
            const origin = {x: point.x + (anchor.x - .5) * size, y: point.y + (anchor.y - .5) * size};
            sprite.anchor.set(anchor.x, anchor.y);
            sprite.position.set(origin.x, origin.y);
            sprite.width = sprite.height = size;
            this.fragmentLayer.addChild(sprite);
            this.fragments.push({ sprite, point: origin, tile: size, index, age: 0 });`);
edit('src/match3/Match3Piece.ts','public async animatePop() {','public async animatePop(shatter = false) {');
edit('src/match3/Match3Piece.ts',`        const duration = 0.1;
        await Promise.all([`,`        const duration = 0.1;
        if (shatter) {
            // Fragments replace the whole tile immediately. Retain the existing board cadence.
            this.visible = false;
            this.image.alpha = 0;
            await gsap.to(this.image, { alpha: 0, duration });
            return;
        }
        await Promise.all([`);
edit('src/match3/Match3Board.ts',`            await piece.animatePop();
        }
        if (epoch !== this.animationEpoch) return;`,`            await piece.animatePop(!isSpecial);
        }
        if (epoch !== this.animationEpoch) return;`);
const art='src/ui/PremiumObstacleArt.ts';
edit(art,`        const speed = size * (.75 + .65 * ((Math.sin(seed + i * 7.31) + 1) / 2));
        return { shape, family, radius: size * (.035 + .025 * (i % 3) / 2),
            vx: Math.cos(angle) * speed * .30, vy: size * .40 + Math.abs(Math.sin(angle)) * speed * .55,
            gravity: size * 4.2, life: destroyed ? 530 : 350, spin: (i % 2 ? 1 : -1) * 4 };`,`        const speed = size * (1.65 + .70 * ((Math.sin(seed + i * 7.31) + 1) / 2)) * (destroyed ? 1 : .65);
        return { shape, family, radius: size * (.035 + .025 * (i % 3) / 2),
            vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed * .65 - size * .25,
            gravity: size * 10.4, life: destroyed ? 620 : 400, spin: (i % 2 ? 1 : -1) * (3 + .45 * (i % 3)) };`);
const layer='src/ui/ObstacleLayer.ts';
edit(layer,`                if(o.hp===0 && !isSolidObstacle(o.kind) && !reducedEffects() && this.transitions.length<obstacleEffectLimits.transitions){
                    mark.scale.set(1);
                    this.transitions.push({art:mark,elapsed:0,destroyed:true});
                } else mark.destroy({children:true});`,`                mark.destroy({children:true});`);
edit(layer,`            const t=dt/1000;p.art.x+=p.vx*t;p.art.y+=p.vy*t;p.vy+=p.gravity*t;p.art.rotation+=p.spin*t;
            p.art.alpha=1-p.elapsed/p.life;`,`            const t=dt/1000;p.art.x+=p.vx*t;p.art.y+=p.vy*t+.5*p.gravity*t*t;p.vy+=p.gravity*t;p.art.rotation+=p.spin*t;
            p.art.alpha=Math.min(1,(1-p.elapsed/p.life)/.38);`);
edit(layer,`            const fragment=obstacleFragmentTexture(o.kind,index);`,`            const fragment=obstacleFragmentTexture(o.kind,index);
            const speed=Math.hypot(f.vx,f.vy)||1;
            const start={x:pos.x+f.vx/speed*this.board.tileSize*.13,y:pos.y+f.vy/speed*this.board.tileSize*.13};`);
edit(layer,'sprite.position.set(pos.x,pos.y);sprite.eventMode=', 'sprite.position.set(start.x,start.y);sprite.eventMode=');
edit(layer,'g.position.set(pos.x,pos.y);this.obstacleEffects.addChild(g);','g.position.set(start.x,start.y);this.obstacleEffects.addChild(g);');
// Replace only obsolete animation expectations; keep solid-cell and gameplay checks.
edit('scripts/tile-volley-regression.cjs',"check(a.scale>b.scale&&b.scale>c.scale,'shrinks');","check(a.scale===1&&b.scale===1&&c.scale===1,'debris does not shrink');");
edit('scripts/beta8282-solid-regression.cjs',"for(const f of obstacleBurstPlan(kind,true,50,17,false))check(f.vy>0&&f.gravity>0&&Math.abs(f.vx)<f.vy,'downward debris');",`const debris=obstacleBurstPlan(kind,true,50,17,false);
 check(debris.some(f=>f.vx<0)&&debris.some(f=>f.vx>0)&&debris.some(f=>f.vy<0),'outward launch');
 for(const f of debris){const seconds=f.life/1000;check(f.gravity>0&&f.vy*seconds+.5*f.gravity*seconds*seconds>0,'gravity brings every fragment down');}`);
edit('scripts/beta8282-solid-regression.cjs',"for(let i=0;i<TILE_FRAGMENT_COUNT;i++){let last=tileFragmentPose(i,0,50);for(let t=20;t<=TILE_FRAGMENT_LIFE;t+=20){const q=tileFragmentPose(i,t,50);check(q.y>last.y&&Math.abs(q.x)<q.y,'fragments always fall down');last=q;}}",`for(let i=0;i<TILE_FRAGMENT_COUNT;i++){
 const a=tileFragmentPose(i,0,50),b=tileFragmentPose(i,100,50),c=tileFragmentPose(i,200,50),d=tileFragmentPose(i,TILE_FRAGMENT_LIFE,50);
 check(Math.abs(b.x)>0&&Math.abs(c.x)>Math.abs(b.x),'outward travel');
 check(c.y-2*b.y+a.y>0,'positive gravity');
 check(d.y>0&&d.alpha===0&&b.scale===1,'fall and fade without shrinking');
}`);
console.log('BETA 8.2.8.3: outward shatter and ballistic gravity installed');
