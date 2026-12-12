// BETA 9.5 — Sapphire shop, existing prices and wallet retained.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/screens/GameScreen.ts','src/ui/PremiumHud.ts','src/ui/Shelf.ts','src/match3/Campaign.ts','src/match3/Economy.ts'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex');
const before=frozen.map(hash);
const file=root+'src/popups/RewardsPopup.ts';
let s=fs.readFileSync(file,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Shop patch mismatch: '+a);s=s.replace(a,b);}
fs.copyFileSync(new URL('./beta95-confirmation.ts.txt',import.meta.url),root+'src/match3/ShopConfirmation.ts');
edit("import { Container } from 'pixi.js';","import { Container, Graphics } from 'pixi.js';\nimport { ShopConfirmation } from '../match3/ShopConfirmation';\nimport { feedback } from '../utils/gameFeedback';");
edit("    private lastShopKey='';","    private readonly confirmation=new ShopConfirmation();\n    private shopEpoch=0;\n    private lastShopKey='';");
edit("this.tab=id;this.notice.text='';this.refresh();","this.confirmation.clear();this.tab=id;this.notice.text='';this.refresh();");
edit("        this.body.removeChildren().forEach(c=>c.destroy({children:true}));","        this.shopEpoch++;\n        this.window.heading.text=this.tab==='shop'?'Магазин':'Награды и магазин';\n        fitWindowText(this.window.heading,194,37);\n        this.body.removeChildren().forEach(c=>c.destroy({children:true}));");
const start=s.indexOf("            const labels={refill:");
const end=s.indexOf("\n        }\n    }\n    private updateShopBalance()",start);
assert.ok(start>=0&&end>start,'Original shop block');
s=s.slice(0,start)+"            this.shopCards();"+s.slice(end);
edit("    private updateShopBalance(){",fs.readFileSync(new URL('./beta95-cards.ts.txt',import.meta.url),'utf8')+"    private updateShopBalance(){");
edit("if(key!==this.lastShopKey)this.refresh();else this.updateShopBalance();","if(key!==this.lastShopKey){this.confirmation.clear();this.notice.text='';this.refresh();}else this.updateShopBalance();");
edit("public prepare(){this.notice.text='';","public prepare(){this.confirmation.clear();this.notice.text='';");
edit("public async hide(){await this.window.hide();}","public async hide(){this.confirmation.clear();this.shopEpoch++;await this.window.hide();}");
fs.writeFileSync(file,s);
fs.copyFileSync(new URL('./beta95-regression.cjs.txt',import.meta.url),root+'scripts/shop95-regression.cjs');
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i],'Frozen source changed: '+frozen[i]);
console.log('BETA 9.5: Sapphire shop cards, purchase confirmation and stale tap guard installed; original economy and gameplay unchanged');
