import fs from 'node:fs';
import path from 'node:path';

const base = 'puzzling-potions/src';
const gamePath = path.join(base, 'screens/GameScreen.ts');
const replace = (s, a, b) => {
    if (s.split(a).length !== 2) throw Error('Victory popup anchor mismatch: ' + a.slice(0, 120));
    return s.replace(a, b);
};
let game = fs.readFileSync(gamePath, 'utf8');
if (game.includes('private readonly victoryContinue =')) { console.log('Victory popup already installed'); process.exit(0); }
game = replace(game, 'goalPulse, victoryPalette, victorySparkles, reducedEffects', 'goalPulse, victorySparkles, reducedEffects');
game = replace(game, "import { VICTORY_SCENE_MS, victoryPose } from '../match3/GrandFinale';\n", '');
game = replace(game, '    private lastVictoryName = \'\';\n', '');
game = replace(game, "this.lastPortraitName = this.lastVictoryName = '';", "this.lastPortraitName = '';");
game = replace(game, 'private readonly victoryScene = new Container();\n    private readonly victoryBackground = new Graphics();', "private readonly victoryScene = new MakarWindow('Победа!', 410);\n    private readonly victoryFrame = Sprite.from('vh17-result-frame');\n    private readonly victoryCoin = Sprite.from('vh17-result-coin');\n    private readonly victoryReward = new Label('', windowText(19));\n    private readonly victoryContinue = makarButton('Продолжить', () => this.returnFromVictory());");
game = replace(game, "    private readonly victoryTitle = new Label('Победа!', gameTypography(40, 0xffdf83, 0x42234f));\n", '');
game = replace(game, "private readonly victoryDetails = new Label('', gameTypography(23));", "private readonly victoryDetails = new Label('', windowText(19));");
const constructorStart = '        this.victoryFace.anchor.set(.5);';
const constructorEnd = '        this.addChild(this.victoryScene);';
const start = game.indexOf(constructorStart), end = game.indexOf(constructorEnd, start);
if (start < 0 || end < 0) throw Error('Victory setup missing');
game = game.slice(0,start) + `        this.victoryFace.anchor.set(.5);
        this.victoryScene.getChildAt(0).alpha = .48;
        // Use the approved original art only in this victory window.
        const panel = this.victoryScene.panel;
        panel.getChildAt(0).visible = false;
        panel.getChildAt(1).visible = false;
        this.victoryFrame.anchor.set(.5);
        this.victoryFrame.width = 318;
        this.victoryFrame.height = 402;
        this.victoryFrame.eventMode = 'none';
        panel.addChildAt(this.victoryFrame,0);
        this.victoryScene.heading.y = -171;
        this.victoryCoin.anchor.set(.5);
        this.victoryCoin.width = this.victoryCoin.height = 25;
        this.victoryCoin.y = 126;
        this.victoryCoin.eventMode = 'none';
        this.victoryReward.y = 126;
        this.victoryReward.eventMode = 'none';
        this.victoryFace.eventMode = 'none';
        this.victorySparks.eventMode = 'none';
        this.victoryDetails.position.set(0, 101);
        this.victoryContinue.y = 164;
        this.victoryContinue.setSize(218,52);
        const buttonPlate = this.victoryContinue.getChildAt(0) as Sprite;
        buttonPlate.texture = Texture.from('vh17-result-button');
        buttonPlate.width = 218; buttonPlate.height = 52;
        this.victoryScene.panel.addChild(this.victorySparks, this.victoryFace, this.victoryDetails, this.victoryCoin, this.victoryReward, this.victoryContinue);
        for (let i=0;i<3;i++) {
            const star=Sprite.from('premium64-star-empty'); star.anchor.set(.5);
            star.position.set((i-1)*43,-118);
            star.width=star.height=35;
            this.victoryStars.push(star); this.victoryScene.panel.addChild(star);
        }
        this.victoryScene.visible = false;
        this.victoryScene.interactiveChildren = false;
` + game.slice(end);
game = replace(game, 'this.victoryScene.visible = false;\n        this.victoryElapsed = 0;', 'this.victoryScene.visible = false;\n        this.victoryScene.interactiveChildren = false;\n        this.victorySparks.clear();\n        this.victoryElapsed = 0;');
const layoutStart = game.indexOf('    private layoutVictory(');
const layoutEnd = game.indexOf('    private returnFromVictory()', layoutStart);
if (layoutStart < 0 || layoutEnd < 0) throw Error('Victory layout missing');
game = game.slice(0,layoutStart) + `    private layoutVictory(width:number,height:number) {
        this.victoryScene.resize(width,height);
        fitWindowText(this.victoryDetails,260,24);
        fitWindowText(this.victoryReward,190,24);
        this.victoryCoin.x = -(this.victoryReward.width + 8)/2;
        this.victoryReward.x = (25 + 8)/2;
    }

    private updateVictoryPose() {
        const t = this.victoryElapsed;
        const reduce = reducedEffects();
        const texture = this.victoryFace.texture;
        const base = Math.min(170/texture.width,200/texture.height);
        const pop = reduce ? 1 : 1 + .035*Math.sin(Math.min(1,t/380)*Math.PI);
        this.victoryFace.scale.set(base*pop);
        this.victoryFace.position.set(0,-9);
        this.victoryStars.forEach((star,i)=>{
            const progress = reduce ? 1 : Math.max(0,Math.min(1,(t-180-i*130)/230));
            star.alpha=progress; star.width=star.height=35*(.75+.25*progress);
        });
        this.victoryDetails.alpha = this.victoryReward.alpha = this.victoryCoin.alpha = reduce ? 1 : Math.min(1,t/420);
        this.victorySparks.clear();
        if (!reduce && t < 1800) for (const p of victorySparkles(t,false)) {
            this.victorySparks.circle((p.x-.5)*268,(p.y-.5)*245,p.size*.65).fill({color:p.colour,alpha:p.alpha});
        }
    }

` + game.slice(layoutEnd);
game = replace(game, 'if (!this.victoryScene.visible || this.victoryReturning) return;', 'if (!this.victoryScene.visible || !this.victoryScene.interactiveChildren || this.victoryReturning) return;');
game = replace(game, 'this.victoryReturning = true;\n        void navigation.showScreen(HomeScreen);', 'this.victoryReturning = true;\n        this.victoryScene.interactiveChildren = false;\n        void navigation.showScreen(HomeScreen);');
game = replace(game, "(level ? 'Уровень '+level : 'Тестовый уровень')+(coins === undefined ? '' : '\\n+'+coins+' монет')", "(level ? 'Уровень '+level : 'Тестовый уровень')");
game = replace(game, 'this.victoryElapsed = 0;\n        this.victoryScene.visible = true;', 'this.victoryReward.text = coins === undefined ? \'\' : \' +\'+coins;\n        this.victoryCoin.visible = this.victoryReward.visible = coins !== undefined;\n        this.victoryElapsed = 0;\n        this.victoryScene.visible = true;');
game = replace(game, 'this.victoryScene.visible = true;\n        this.layoutVictory(navigation.width,navigation.height);', `this.victoryFace.texture = Texture.from(this.world === 'atlantis' ? 'visual-harmony-result-win' : 'premium64-portrait-'+this.world);
        // Future running Makar sequence can run here, before the modal opens.
        this.victoryScene.visible = true;
        this.victoryScene.interactiveChildren = false;
        this.layoutVictory(navigation.width,navigation.height);
        this.updateVictoryPose();
        await this.victoryScene.show();
        if (active() && this.victoryScene.visible) this.victoryScene.interactiveChildren = true;`);
game = replace(game, 'this.updateVictoryPose(navigation.width,navigation.height);\n            if(this.victoryElapsed >= VICTORY_SCENE_MS) this.returnFromVictory();', 'this.updateVictoryPose();');
fs.writeFileSync(gamePath,game);
console.log('Victory popup installed: retained board, explicit continue, existing rewards.');

