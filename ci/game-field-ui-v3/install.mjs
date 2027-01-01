/* Game Field UI 2.0 — approved V3. Runs as final presentation-only layer. */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const marker='GAME_FIELD_UI_V3';
const hash=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const check=(s,from,to,label)=>{
    const count=typeof from==='string'?s.split(from).length-1:[...s.matchAll(new RegExp(from.source,from.flags.includes('g')?from.flags:from.flags+'g'))].length;
    assert.equal(count,1,marker+' '+label);
    return s.replace(from,()=>to);
};
export function patchArt(source){
    if(source.includes(marker))return source;
    let s=source;
    const edit=(a,b,l)=>{s=check(s,a,b,l);};
    edit(/backing:\s*0x173e56,\s*face:\s*0x285970,\s*alternate:\s*0x245268,\s*edge:\s*0x122f45,\s*edgeAlpha:\s*0.23,/,
        'backing: 0x466a79, face: 0x769eac, alternate: 0x638a9b,\n    edge: 0x335769, edgeAlpha: 0.44,','V3 muted lighter checker cells');
    edit(/function rr\([\s\S]*?(?=function circle)/, '', 'remove superseded rounded well helper');
    edit(/const bevel = \[\[[\s\S]*?\]\] as const;\s*const panel = \[\[[\s\S]*?\]\] as const;\s*const inset = \[\[[\s\S]*?\]\] as const;/,
        `const bevel = [[0,'#cdb7e9'],[0.12,'#b09bd7'],[0.52,'#9172bf'],[0.86,'#654591'],[1,'#472e70']] as const;
const panel = [[0,'#a78bc9'],[0.22,'#987cbb'],[0.64,'#8567a8'],[1,'#765699']] as const;
const inset = [[0,'#8062aa'],[0.18,'#71569d'],[0.75,'#614783'],[1,'#533b77']] as const;
function facet(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number,fill:string|CanvasGradient,stroke?:string,line=1){
    r=Math.max(0,Math.min(r,w/2,h/2));
    c.beginPath();
    c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.lineTo(x+w,y+r);
    c.lineTo(x+w,y+h-r);c.lineTo(x+w-r,y+h);c.lineTo(x+r,y+h);
    c.lineTo(x,y+h-r);c.lineTo(x,y+r);c.closePath();
    c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke();}
}`,'matte violet faceted material');
    edit(/function shell\([\s\S]*?(?=export function sapphireHudCanvas)/,`function shell(c: CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number){
    const corner=Math.min(r*.68,15);
    facet(c,x,y+2,w,h,corner,'#39264caa');
    facet(c,x,y,w,h,corner,grad(c,y,h,bevel),'#694994',.85);
    facet(c,x+2.4,y+2.5,w-4.8,h-5.8,Math.max(1,corner-2),grad(c,y+2,h-5,panel),'#ded0ed99',.8);
    facet(c,x+5,y+5,w-10,h-10.5,Math.max(1,corner-4),grad(c,y+5,h-10,panel),'#5c417f',1.0);
}
function well(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number){
    const corner=Math.min(r*.7,10);
    facet(c,x,y,w,h,corner,'#4d366c','#b7a0d5',.9);
    facet(c,x+1.4,y+1.4,w-2.8,h-3,Math.max(1,corner-1),grad(c,y,h,inset),'#51386f',.7);
}
function titlePlaque(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number){
    facet(c,x,y+1.4,w,h,5,'#43266688');
    facet(c,x,y,w,h,5,grad(c,y,h,[[0,'#e1d1f4'],[.5,'#cbb5e8'],[1,'#a88acc']]),'#695093',1);
    facet(c,x+1.3,y+1.1,w-2.6,h-3,4,'#ffffff09','#e2d2f18c',.65);
}
`,'faceted rail and wells');
    edit(/export function sapphireHudCanvas\(make:CanvasFactory\)\{[\s\S]*?(?=export function sapphireTrayCanvas)/,`export function sapphireHudCanvas(make:CanvasFactory){
    const W=sapphireGameplay.panelWidth,H=sapphireGameplay.panelHeight;
    const canvas=make(W*3,H*3),c=canvas.getContext('2d')!;
    c.scale(3,3);
    shell(c,2,9,W-4,H-18,22);
    // One cohesive surface, title tabs and a raised faceted portrait frame.
    titlePlaque(c,W/2+sapphireGameplay.goalsX-40,24,80,19);
    titlePlaque(c,W/2+sapphireGameplay.movesX-40,24,80,19);
    const cx=W/2,cy=54;
    facet(c,cx-51,cy-51+2,102,104,22,'#3c295eaa');
    facet(c,cx-52,cy-52,104,106,23,grad(c,cy-52,106,bevel),'#74549d',1);
    facet(c,cx-47,cy-47,94,96,20,grad(c,cy-47,96,[[0,'#524071'],[.48,'#70528f'],[1,'#4f396f']]),'#d4bfea',1.0);
    facet(c,cx-44,cy-44,88,90,18,grad(c,cy-44,90,inset),'#4f386e',.8);
    return canvas;
}
`,'faceted HUD');
    edit(/export function sapphireTrayCanvas\(make:CanvasFactory\)\{[\s\S]*?(?=\/\*\* Extract only the icon)/,`export function sapphireTrayCanvas(make:CanvasFactory){
    const W=sapphireGameplay.footerWidth,H=sapphireGameplay.footerHeight;
    const canvas=make(W*3,H*3),c=canvas.getContext('2d')!;
    c.scale(3,3);shell(c,3,3,W-6,H-8,22);
    well(c,8,8,W-16,H-17,17);return canvas;
}
export function fieldV3LevelCanvas(make:CanvasFactory){
    const canvas=make(450,75),c=canvas.getContext('2d')!;
    c.scale(3,3);shell(c,2,1,146,22,12);
    for(const x of [10,140])facet(c,x-3,9,6,6,2,'#c6afe0','#624289',.7);
    return canvas;
}
export function fieldV3BadgeCanvas(make:CanvasFactory){
    const canvas=make(90,90),c=canvas.getContext('2d')!;
    c.scale(3,3);
    facet(c,1,2,28,27,8,'#422b67aa');
    facet(c,1,1,28,28,8,grad(c,1,28,bevel),'#c8b0e7',.8);
    facet(c,4,4,22,22,6,'#563c80','#7756a1',.7);
    return canvas;
}
/** Reduced-detail scene bitmap, once per source: no frame-time filter, no impact on board art. */
export function fieldV3BackdropCanvas(make:CanvasFactory,source:CanvasImageSource,w:number,h:number){
    if(!(w>0&&h>0&&Number.isFinite(w)&&Number.isFinite(h)))return undefined;
    const size=Math.min(1,320/Math.min(w,h),900/Math.max(w,h));
    const small=make(Math.max(1,Math.round(w*size)),Math.max(1,Math.round(h*size)));
    const sc=small.getContext('2d')!;
    sc.imageSmoothingEnabled=true;sc.imageSmoothingQuality='high';sc.drawImage(source,0,0,small.width,small.height);
    const im=sc.getImageData(0,0,small.width,small.height),d=im.data;
    for(let i=0;i<d.length;i+=4){
        const y=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];
        const base=0.76*y+0.24*113;
        d[i]=(base+.51*(d[i]-y))*.91+8;
        d[i+1]=(base+.51*(d[i+1]-y))*.91+15;
        d[i+2]=(base+.51*(d[i+2]-y))*.91+22;
    }
    sc.putImageData(im,0,0);
    // Bilinear upsampling the reduced source absorbs busy detail without a GPU filter.
    const canvas=make(small.width*2,small.height*2),c=canvas.getContext('2d')!;
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(small,0,0,canvas.width,canvas.height);
    return canvas;
}
`,'tray, level plaque, badge and atmospheric grade');
    edit(/for\(let i=0;i<alpha.length;i\+\+\)pixels.data\[i\*4\+3\]=alpha\[i\];/,
        `for(let i=0;i<alpha.length;i++){
        const k=i*4;pixels.data[k+3]=alpha[i];
        // Only the settings glyph changes material; all four tool RGBs are retained.
        if(gear&&alpha[i]){const value=.2126*pixels.data[k]+.7152*pixels.data[k+1]+.0722*pixels.data[k+2];
            pixels.data[k]=Math.min(255,value*.45+130);pixels.data[k+1]=Math.min(255,value*.43+116);pixels.data[k+2]=Math.min(255,value*.30+177);}
    }`,'lavender settings glyph only');
    edit(/const R=Math.min\(33,H\/2-1.5\),cy=H\/2;\s*circle\(c,34,cy\+1,R,[\s\S]*?\n    \}else\{/,
        `const R=Math.min(33,H/2-1.5),cy=H/2;
        facet(c,34-R,cy-R+1,2*R,2*R,14,'#3a2857aa');
        facet(c,34-R,cy-R,2*R,2*R,14,grad(c,cy-R,2*R,bevel),'#d2bfe7',.8);
        facet(c,37-R,cy-R+3,2*R-6,2*R-6,11,grad(c,cy-R,2*R,inset),'#50356e',1);
    }else{`,'faceted gear');
    return '// '+marker+'\n'+s;
}

export function patchSkin(source){
    if(source.includes(marker))return source;
    let s=check(source,'type SapphireSettingKind }','fieldV3LevelCanvas, fieldV3BadgeCanvas, fieldV3BackdropCanvas, type SapphireSettingKind }','art imports');
    s+=`\n// ${marker} — cached independent render layers.
export function fieldV3LevelTexture(){return memo('field-v3-level',Texture.EMPTY,()=>fieldV3LevelCanvas(make));}
export function fieldV3BadgeTexture(fallback:Texture){return memo('field-v3-counter',fallback,()=>fieldV3BadgeCanvas(make));}
// Weak source keys and a fixed-size cache: no new textures on resize or every frame.
const fieldBackdrops = new WeakMap<Texture, Texture>();
export function fieldV3BackdropTexture(original:Texture){
    const cached=fieldBackdrops.get(original);if(cached)return cached;
    if(typeof document==='undefined')return original;
    try{
        const canvas=fieldV3BackdropCanvas(make,original.source.resource as CanvasImageSource,original.width,original.height);
        if(!canvas)return original;
        const graded=Texture.from(canvas);fieldBackdrops.set(original,graded);fieldBackdrops.set(graded,graded);return graded;
    }catch{return original;}
}
`;
    return s;
}
export function patchMatte(source){
    if(source.includes(marker))return source;
    let s=check(source,/import \{ sapphireToolTexture \} from '\.\/SapphireGameplaySkin';/,
        "import { sapphireToolTexture, fieldV3BadgeTexture } from './SapphireGameplaySkin';",'badge import');
    for(const [a,b] of [['0x15364e','0x49346b'],['0x467f99','0x9477be'],['0xabcbd7','0xd6c1ed'],['0x4a7d97','0x8062a8']]){
        // Restrict to the existing mask-aware rail, not elsewhere in the game.
        const start=s.indexOf('const layers = [',s.indexOf('Layered thin sapphire rails'));
        const end=s.indexOf('];',start)+2;
        assert(start>=0&&end>start,'V3 board rail');
        s=s.slice(0,start)+check(s.slice(start,end),a,b,'rail '+a)+s.slice(end);
    }
    s=check(s,"rim.closePath().stroke({ color: layer.color, width: layer.width * s, alpha: layer.alpha, join: 'round' });","rim.closePath().stroke({ color: layer.color, width: layer.width * s, alpha: layer.alpha, join: 'bevel' });",'faceted rim join');
    s=check(s,'const badge = matteSprite(20);','const badge = matteSprite(20);\n        if (this.crafted) badge.texture = fieldV3BadgeTexture(badge.texture);','counter material');
    return '// '+marker+'\n'+s;
}
export function patchScreen(source){
    if(source.includes(marker))return source;
    let s='// '+marker+"\nimport { fieldV3LevelTexture, fieldV3BackdropTexture } from '../ui/SapphireGameplaySkin';\n"+source;
    s=check(s,'private craftedHud?: Sprite;','private craftedHud?: Sprite;\n    private fieldV3LevelPlaque?: Sprite;','level plaque field');
    s=check(s,'const texture = this.sceneBackground.texture;',`if (craftedFieldEnabled()) {
            this.sceneBackground.texture = fieldV3BackdropTexture(this.sceneBackground.texture);
            this.scene.texture = this.sceneBackground.texture;
        }
        const texture = this.sceneBackground.texture;`,'only live backdrop textures');
    const start=s.indexOf('private layoutCraftedHud()'),end=s.indexOf('public async show()',start);
    assert(start>=0&&end>start,'live crafted HUD method');
    let hud=s.slice(start,end);
    hud=check(hud,'this.sceneBackground.tint = this.scene.tint = 0xffffff;',`// Preserve original in-level texts, quantities, goal slots and live callbacks.
        for (const title of [this.movesTitle, this.goalsTitle]) {
            title.style.fill = 0x422470;
            title.style.stroke = { color: 0xd9c5ef, width: 0.4, join: 'round' };
            title.style.dropShadow = { color: 0x513772, alpha: 0.1, angle: Math.PI / 2, distance: 0.5, blur: 0.3 };
        }
        if (!this.fieldV3LevelPlaque) {
            const texture = fieldV3LevelTexture();
            if (texture !== Texture.EMPTY) {
                const plaque = new Sprite(texture);
                plaque.anchor.set(0.5);
                plaque.eventMode = 'none';
                this.hud.addChildAt(plaque, this.hud.getChildIndex(this.levelTitle));
                this.fieldV3LevelPlaque = plaque;
            }
        }
        if (this.fieldV3LevelPlaque) {
            this.fieldV3LevelPlaque.position.set(0, 13);
            this.fieldV3LevelPlaque.width = 150;
            this.fieldV3LevelPlaque.height = 25;
        }
        this.levelTitle.visible = true;
        this.levelTitle.anchor.set(0.5);
        this.levelTitle.position.set(0, 12);
        this.levelTitle.style.fontFamily = 'Makar Sapphire Soft, Makar Adventure Ultra Puffy, Georgia, serif';
        this.levelTitle.style.fontSize = 13;
        this.levelTitle.style.fill = 0xfff0d1;
        this.levelTitle.style.stroke = {color: 0x492c71, width: 1, join: 'round'};
        this.levelTitle.scale.set(1);
        this.levelTitle.scale.set(Math.min(1, 120 / Math.max(1, this.levelTitle.width)));
        this.sceneBackground.tint = this.scene.tint = 0xffffff;`,'live level plaque + title tab ink');
    return s.slice(0,start)+hud+s.slice(end);
}

export function install(root){
    const frozen=['src/match3/Match3Board.ts','src/match3/Match3Piece.ts','src/match3/Match3Actions.ts','src/match3/Match3Process.ts','src/match3/Campaign.ts','src/match3/Economy.ts','src/ui/GameEffects.ts','src/ui/ObstacleLayer.ts','src/screens/HomeScreen.ts'].map(p=>path.join(root,p)).filter(p=>fs.existsSync(p));
    const before=frozen.map(hash);
    const files=[['src/ui/SapphireGameplayArt.ts',patchArt],['src/ui/SapphireGameplaySkin.ts',patchSkin],['src/ui/PremiumMatteGameplay.ts',patchMatte],['src/screens/GameScreen.ts',patchScreen]];
    const writes=files.map(([rel,fn])=>{const p=path.join(root,rel),old=fs.readFileSync(p,'utf8'),next=fn(old);assert.equal(fn(next),next,rel+' idempotence');return[p,next]});
    // Validate every anchor before writing any runtime source.
    for(const [p,v] of writes)fs.writeFileSync(p,v);
    const script='scripts/game-field-ui-v3-regression.cjs';
    fs.copyFileSync(path.join(here,'regression.cjs'),path.join(root,script));
    const pkg=path.join(root,'package.json'),p=JSON.parse(fs.readFileSync(pkg,'utf8')),hook='node '+script;
    if(!p.scripts.prebuild.includes(hook)){p.scripts.prebuild=hook+' && '+p.scripts.prebuild;fs.writeFileSync(pkg,JSON.stringify(p,null,2)+'\n');}
    assert.deepEqual(frozen.map(hash),before,'tiles, rules, effects, obstacles and Home remain unchanged');
    console.log('Game Field UI V3: matte violet HUD and footer, real level plaque, light checker cells, exact mask contours, cached atmospheric scene; unchanged gameplay assets.');
}
if(!process.env.FIELD_V3_TEST_ONLY)install(path.resolve(here,'../../puzzling-potions'));
