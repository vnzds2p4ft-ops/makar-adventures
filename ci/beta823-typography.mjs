// BETA 8.2.3: stage 2, typography only. Stage 1 HUD remains byte-for-byte unchanged.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
function one(s,a,b){assert.equal(s.split(a).length,2,'Typography source mismatch: '+a);return s.replace(a,b);}
function edit(rel,fn){const file=root+rel,s=fs.readFileSync(file,'utf8'),n=fn(s);assert.notEqual(n,s);fs.writeFileSync(file,n);}
const frozen=['src/screens/GameScreen.ts','src/ui/PremiumHudComposition.ts','src/ui/PremiumGameplayLayout.ts','src/ui/Shelf.ts'];
const before=frozen.map(p=>fs.readFileSync(root+p));
edit('src/ui/GameTypography.ts',s=>s+'\n'+[
    'export type PremiumTextRole = "heading" | "button" | "number" | "badge" | "hint" | "body";',
    'export const premiumFont = "M PLUS Rounded 1c, Arial Rounded MT Bold, Arial Black, system-ui, sans-serif";',
    '',
    '/** Stage 2 role styles; the original stage 1 gameTypography function is deliberately unchanged. */',
    'export function premiumText(role: PremiumTextRole, size: number, fill = 0xffffff, ink = 0x102452): Partial<TextStyleOptions> {',
    '    const base = gameTypography(size, fill, ink);',
    '    if (role === "body") {',
    '        return { fontFamily: premiumFont, fontSize: size, fontWeight: "900", fill, align: "center", lineHeight: Math.ceil(size * 1.3) };',
    '    }',
    '    const width = role === "badge" ? 1.6 : role === "hint" ? 1.5 : Math.max(2, Math.min(3.6, size * .09));',
    '    return { ...base, fontFamily: premiumFont, fontWeight: "900", align: "center", stroke: { color: ink, width, join: "round" },',
    '        dropShadow: { color: ink, alpha: role === "hint" ? .5 : .7, angle: Math.PI / 2, distance: role === "badge" ? .8 : Math.max(1, size * .045), blur: .35 } };',
    '}',
    '',
    '/** Keep inventory numerals within the existing 25-unit red badge. */',
    'export function badgeTextScale(value: number): number {',
    '    const digits = String(Math.max(0, Math.floor(value))).length;',
    '    return Math.min(1, 1.7 / digits);',
    '}',
    ''
].join('\n'));
edit('src/ui/MakarWindow.ts',s=>{
    s=one(s,"import { gameTypography } from './GameTypography';","import { premiumText } from './GameTypography';");
    const start=s.indexOf('    return emphasis ? gameTypography('),end=s.indexOf('\n}',start);
    assert.ok(start>=0&&end>start);
    s=s.slice(0,start)+'    return emphasis ? premiumText("heading", size, 0xffffff) : premiumText("body", size, windowInk);'+s.slice(end);
    s=one(s,'gameTypography(24, 0xffffff, 0x321c37)','premiumText("heading", 24)');
    s=one(s,'gameTypography(19, 0xffffff, 0x23312b)','premiumText("button", 19)');
    return s;
});
edit('src/ui/PremiumHud.ts',s=>{
    s=one(s,"import { gameTypography } from './GameTypography';","import { gameTypography, premiumText, badgeTextScale } from './GameTypography';");
    s=one(s,"new Label('', gameTypography(11, 0xfff2cb))","new Label('', premiumText('hint', 11, 0xffffff))");
    s=one(s,'const count=new Label(this.inventory[kind],gameTypography(15,0xffffff,0x631126));','const count=new Label(this.inventory[kind],premiumText("badge",15,0xffffff,0x631126));\n            count.scale.set(badgeTextScale(this.inventory[kind]));');
    s=one(s,'this.quickCounts[i].text = this.inventory[kind];','this.quickCounts[i].text = this.inventory[kind];\n            this.quickCounts[i].scale.set(badgeTextScale(this.inventory[kind]));');
    s=one(s,'this.quickCounts[slot].text = this.inventory[index];','this.quickCounts[slot].text = this.inventory[index];\n            this.quickCounts[slot].scale.set(badgeTextScale(this.inventory[index]));');
    return s;
});
edit('src/screens/HomeScreen.ts',s=>{
    s=one(s,"import { gameTypography", "import { premiumText, gameTypography");
    s=one(s,'return new Label(value,gameTypography(size,fill,stroke));','return new Label(value,premiumText("heading",size,fill,stroke));');
    s=one(s,"new Label('',gameTypography(30,0xffffff,0x16352b))","new Label('',premiumText('button',30,0xffffff,0x16352b))");
    // Remove the old helper import only if there are no remaining uses.
    if(!/gameTypography\s*\(/.test(s))s=s.replace('premiumText, gameTypography','premiumText');
    return s;
});
for(let i=0;i<frozen.length;i++)assert.ok(before[i].equals(fs.readFileSync(root+frozen[i])),'Approved geometry changed: '+frozen[i]);
fs.copyFileSync(new URL('./beta823-typography-regression.cjs',import.meta.url),root+'scripts/sapphire823-typography-regression.cjs');
console.log('BETA 8.2.3 typography roles installed; approved HUD and board unchanged');
