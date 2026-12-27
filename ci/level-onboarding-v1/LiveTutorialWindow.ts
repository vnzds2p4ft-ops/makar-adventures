// Sapphire Popups V1
// AC.20.8: the live board uses the same approved popup skin and actual game art.
import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { MakarWindow, fitWindowText, makarButton, windowText } from './MakarWindow';
import { Label } from './Label';
import { surfaceTile44 } from './SurfaceLighting44';
import { obstacleGoalTexture } from './PremiumObstacleArt';
import { gameplay40ObstacleAlias } from './GameplayVisual40';
import type { OnboardingLesson, LessonArt } from '../match3/LevelOnboardingV1';
import { altarCenterColor, fieldChipForColor, type FieldObstacle } from '../match3/ObstacleField2508';
import { coloredAltarBase, v2GoalTexture, v2Texture } from './ObstaclePreviewArt2509';
import { eaterTexture } from './PhoenixEaterArt';
import { treasureRegionTexture } from './TreasureRegionArt';

export class LiveTutorialWindow extends MakarWindow {
    private readonly illustration = new Container();
    private readonly message = new Label('', {
        ...windowText(19),
        wordWrap: true,
        wordWrapWidth: 255,
        breakWords: false,
    });
    private readonly play = makarButton('Понятно', () => this.dismiss(false), false, true);
    private readonly skip = makarButton('Пропустить', () => this.dismiss(true), true, true);

    constructor(private readonly dismiss: (skip: boolean) => void) {
        super('Подсказка', 380, true);
        this.illustration.eventMode = 'none';
        this.message.eventMode = 'none';
        this.play.position.set(0, 88);
        this.play.setSize(246, 48);
        this.skip.position.set(0, 143);
        this.skip.setSize(225, 43);
        this.panel.addChild(this.illustration, this.message, this.play, this.skip);
        this.visible = false;
        this.interactiveChildren = false;
    }

    setLesson(lesson: OnboardingLesson, goalArt: (art: LessonArt) => Texture | undefined = () => undefined, items: readonly FieldObstacle[] = []) {
        this.heading.text = lesson.title;
        fitWindowText(this.heading, 230, 37);
        this.message.text = lesson.text;
        const illustrated = !!(lesson.recipe || lesson.obstacle || lesson.combo || lesson.art?.length);
        this.message.position.set(0, illustrated ? 3 : -45);
        fitWindowText(this.message, 255, illustrated ? 100 : 170);
        for (const child of this.illustration.removeChildren()) child.destroy({ children: true });
        this.illustration.position.set(0, -91);
        if (lesson.art?.length) this.drawOnboardingArt(lesson.art, goalArt, items);
        else if (lesson.id === 'match') this.drawFirstSwap();
        else if (lesson.id === 'phoenix') {
            this.drawRecipe(['11', '11'], 'special-snitch-green', -72, 23);
            this.drawRecipe(['111', '111'], 'special-snitch-gold', 68, 23);
        } else if (lesson.combo) {
            this.addIcon(surfaceTile44(lesson.combo[0]), -65, 0, 66);
            this.addIcon(surfaceTile44(lesson.combo[1]), 65, 0, 66);
            const plus = new Label('+', windowText(32, true));
            this.illustration.addChild(plus);
        } else if (lesson.recipe) this.drawRecipe(lesson.recipe, lesson.bonus, 0, 28);
        else if (lesson.obstacle) {
            const name = gameplay40ObstacleAlias(obstacleGoalTexture(lesson.obstacle), lesson.obstacle, 3);
            this.addIcon(name, 0, 0, 72);
        }
    }

    private addIcon(name: string, x: number, y: number, size: number) {
        this.addTexture(Texture.from(name), x, y, size);
    }

    private addTexture(texture: Texture, x: number, y: number, size: number) {
        if (texture === Texture.EMPTY) return;
        const sprite = new Sprite(texture);
        sprite.anchor.set(0.5);
        sprite.scale.set(Math.min(size / Math.max(1, texture.width), size / Math.max(1, texture.height)));
        sprite.position.set(x, y);
        this.illustration.addChild(sprite);
    }

    /** Real authored tile textures, exactly one valid adjacent swap in the diagram. */
    private drawFirstSwap() {
        const tile = 29, board = new Graphics();
        const names = [['piece-dragon', 'piece-frog', 'piece-dragon'], ['piece-snake', 'piece-dragon', 'piece-newt']];
        this.illustration.addChild(board);
        names.forEach((row, r) => row.forEach((name, c) => {
            const x = (c - 1) * tile, y = (r - 0.5) * tile;
            board.roundRect(x - 14, y - 14, 28, 28, 4).fill(0x28576e).stroke({color:0x739aaf,width:1.2});
            this.addIcon(surfaceTile44(name), x, y, 25);
        }));
        const arrow = new Graphics();
        arrow.moveTo(0, 11).lineTo(0,-10).moveTo(-6,-3).lineTo(0,-10).lineTo(6,-3)
             .stroke({color:0xffde89,width:3.5,cap:'round',join:'round'});
        this.illustration.addChild(arrow);
    }

    private targetTexture(art: LessonArt, goalArt: (art: LessonArt) => Texture | undefined, items: readonly FieldObstacle[]) {
        const live = items.find(o=>o.kind===art.v2);
        const hud=goalArt(art),loaded=hud&&hud!==Texture.EMPTY?hud:undefined;
        if (art.v2) {
            const exact = live?.kind==='ancientAltar' ? coloredAltarBase(altarCenterColor(live.altarOrder)) :
                live?.kind==='gemChest' && live.color ? treasureRegionTexture(live.color) :
                live ? v2Texture(live.kind,live.value,live.color,live.direction,live.phase) : undefined;
            return (exact && exact!==Texture.EMPTY ? exact : undefined) ?? loaded ?? v2GoalTexture(art.v2);
        }
        if (art.legacy==='generator') return eaterTexture(3) ?? loaded ?? Texture.from(obstacleGoalTexture('generator'));
        if (art.legacy) return loaded ?? Texture.from(gameplay40ObstacleAlias(obstacleGoalTexture(art.legacy),art.legacy,3));
        return Texture.EMPTY;
    }

    private drawOnboardingArt(arts: readonly LessonArt[], goalArt: (art: LessonArt) => Texture | undefined, items: readonly FieldObstacle[]) {
        const art=arts[0], texture=this.targetTexture(art,goalArt,items);
        const addCaption=(text:string,x:number,y:number)=>{
            const label=new Label(text,windowText(14,true));
            fitWindowText(label,126,25);label.position.set(x,y);this.illustration.addChild(label);
        };
        if(arts.length>1){
            arts.slice(0,2).forEach((a,i)=>{
                const x=i===0?-67:67;
                this.addTexture(this.targetTexture(a,goalArt,items),x,-4,60);
                addCaption(a.legacy==='generator'?'Пожиратель':'Кусты',x,34);
            });
            return;
        }
        // The left illustration always shares the target art already loaded for the real board.
        const layer=art.legacy==='ice'||art.legacy==='vine'||art.legacy==='chain'||art.v2==='iceV2';
        if(layer)this.addIcon(surfaceTile44('piece-dragon'),-67,-4,48);
        this.addTexture(texture,-67,-4,62);
        const sample=items.find(o=>o.kind===art.v2),chip=sample?.color ? fieldChipForColor(sample.color) : 'piece-dragon';
        const chips=(names:readonly string[])=>names.forEach((name,i)=>this.addIcon(surfaceTile44(name),67+(i-(names.length-1)/2)*25,-4,25));
        const cue=art.cue;
        if(cue==='bonus'){this.addIcon(surfaceTile44('special-blast'),67,-4,52);addCaption('Бонусом',67,34);}
        else if(cue==='key'){
            this.addTexture(art.v2?v2GoalTexture('treasuryKey'):Texture.from(obstacleGoalTexture('key')),67,-4,48);
            addCaption('Собери ключ',67,34);
        }else if(cue==='pair'){
            this.addTexture(texture,67,-4,56);addCaption('Та же руна',67,34);
        }else if(cue==='condition'){
            if(art.v2==='dinoEgg')this.addTexture(v2Texture('dinoEgg',2)??texture,67,-4,56);
            else if(art.v2==='turtle'){
                const arrow=new Graphics();arrow.moveTo(67,-24).lineTo(67,15).moveTo(54,2).lineTo(67,15).lineTo(80,2).stroke({color:0xffde89,width:5,cap:'round',join:'round'});this.illustration.addChild(arrow);
            }else chips([chip,chip,chip]);
            addCaption(art.v2==='dinoEgg'?'Когда открыто':art.v2==='turtle'?'Вниз':'Сбоку / сзади',67,34);
        }else{
            const names=sample?.kind==='ancientAltar'&&sample.altarOrder?.length===3 ? sample.altarOrder.map(fieldChipForColor) : [chip,chip,chip];
            chips(names);
            addCaption(cue==='on'?'На клетке':cue==='color'?'Нужный цвет':cue==='field'?'По всему полю':cue==='charge'?'3 заряда':'Рядом',67,34);
        }
    }

    private drawRecipe(rows: readonly string[], bonus: string | undefined, center: number, tile: number) {
        const cols = Math.max(...rows.map((r) => r.length));
        const width = cols * tile;
        const total = width + (bonus ? tile * 2.25 : 0);
        const left = center - total / 2;
        const cells = new Graphics();
        this.illustration.addChild(cells);
        rows.forEach((row, r) =>
            [...row].forEach((value, c) => {
                if (value !== '1') return;
                const x = left + (c + 0.5) * tile,
                    y = (r - (rows.length - 1) / 2) * tile;
                cells
                    .roundRect(x - tile * 0.48, y - tile * 0.48, tile * 0.96, tile * 0.96, tile * 0.15)
                    .fill({ color: 0x28576e, alpha: 0.9 })
                    .stroke({ color: 0x739aaf, width: 1.3 });
                this.addIcon(surfaceTile44('piece-dragon'), x, y, tile * 0.86);
            }),
        );
        if (bonus) {
            const x = left + width + tile * 0.45;
            cells
                .moveTo(x, 0)
                .lineTo(x + tile * 0.4, 0)
                .stroke({ color: 0xd6e8ed, width: 2.8 });
            cells
                .moveTo(x + tile * 0.24, -tile * 0.18)
                .lineTo(x + tile * 0.45, 0)
                .lineTo(x + tile * 0.24, tile * 0.18)
                .stroke({ color: 0xd6e8ed, width: 2.8 });
            this.addIcon(surfaceTile44(bonus), left + width + tile * 1.55, 0, tile * 1.3);
        }
    }
}
