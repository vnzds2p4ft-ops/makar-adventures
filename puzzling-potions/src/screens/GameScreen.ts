import { Container, Graphics, Sprite, Ticker } from 'pixi.js';
import gsap from 'gsap';
import { Match3, Match3OnMatchData, Match3OnMoveData, Match3OnPopData } from '../match3/Match3';
import { match3GetConfig } from '../match3/Match3Config';
import { firstLevel, MakarLevel } from '../match3/MakarLevel';
import { Shelf } from '../ui/Shelf';
import { Label } from '../ui/Label';
import { RippleButton } from '../ui/RippleButton';
import { SettingsPopup } from '../popups/SettingsPopup';
import { PausePopup } from '../popups/PausePopup';
import { GameEffects } from '../ui/GameEffects';
import { navigation } from '../utils/navigation';
import { bgm } from '../utils/audio';
import { HomeScreen } from './HomeScreen';
import { PremiumHud } from '../ui/PremiumHud';
import { Match3Position } from '../match3/Match3Utility';

type MakarMood = 'idle' | 'joy' | 'laugh' | 'sad' | 'surprise' | 'determined';

/** Move-limited level with a reactive portrait. */
export class GameScreen extends Container {
    public static assetBundles = ['game', 'common'];
    public readonly match3: Match3;
    public readonly gameContainer: Container;
    private readonly sceneBackground: Sprite;
    private readonly shelf: Shelf;
    private readonly hud = new Container();
    private readonly hudBase = new Graphics();
    private readonly portrait = new Container();
    private readonly portraitArt = new Container();
    private readonly faces = new Map<MakarMood, Sprite>();
    private mood: MakarMood = 'idle';
    private reactionTime = 0;
    private reactionPriority = 0;
    private portraitClock = 0;
    private portraitPaused = false;
    private readonly movesLabel = new Label('30', { fontFamily: 'Arial, sans-serif', fontSize: 40, fill: 0x231846, fontWeight: 'bold' });
    private readonly movesTitle = new Label('Ходы', { fontFamily: 'Arial, sans-serif', fontSize: 16, fill: 0xffffff, fontWeight: 'bold' });
    private readonly goalsTitle = new Label('Цели', { fontFamily: 'Arial, sans-serif', fontSize: 16, fill: 0xffffff, fontWeight: 'bold' });
    private readonly levelTitle = new Label('Уровень 1', { fontFamily: 'Arial, sans-serif', fontSize: 20, fill: 0xffffff, fontWeight: 'bold' });
    private readonly comboLabel = new Label('', { fontFamily: 'Arial, sans-serif', fontSize: 20, fill: 0xffeb91, fontWeight: 'bold' });
    private readonly goalIcons: Sprite[] = [];
    private readonly goalLabels: Label[] = [];
    private readonly controlPlates = new Graphics();
    private readonly pauseButton: RippleButton;
    private readonly settingsButton: RippleButton;
    private readonly vfx: GameEffects;
    private readonly level = new MakarLevel();
    private readonly premium = new PremiumHud();
    private readonly toolHighlight = new Graphics();
    private selectedTool = -1;
    private gloveOrigin?: Match3Position;
    private toolBusy = false;
    private readonly result = new Container();
    private readonly resultBase = new Graphics();
    private readonly resultTitle = new Label('', { fontSize: 29, fill: 0xffffff, fontWeight: 'bold' });
    private readonly resultHint = new Label('', { fontSize: 17, fill: 0xffe2a1 });
    private readonly retry = this.makeButton('Играть снова', () => this.leaveResult(GameScreen));
    private readonly home = this.makeButton('Главная', () => this.leaveResult(HomeScreen));
    private finished = false;

    constructor() {
        super();
        this.sceneBackground = Sprite.from('makar-game-background');
        this.sceneBackground.anchor.set(0.5);
        this.sceneBackground.tint = 0xc4c4c4;
        this.addChild(this.sceneBackground);

        this.gameContainer = new Container();
        this.addChild(this.gameContainer);
        this.shelf = new Shelf();
        this.gameContainer.addChild(this.shelf);
        this.match3 = new Match3();
        this.match3.onMove = this.onMove.bind(this);
        this.match3.onMatch = this.onMatch.bind(this);
        this.match3.onPop = this.onPop.bind(this);
        this.match3.onProcessComplete = this.onProcessComplete.bind(this);
        this.gameContainer.addChild(this.match3);
        this.toolHighlight.eventMode = 'none';
        this.gameContainer.addChild(this.toolHighlight);
        this.match3.actions.onToolTarget = (from, to) => this.handleToolTarget(from, to);
        this.premium.onSelect = (index) => {
            if (this.finished || this.portraitPaused || this.toolBusy || !this.match3.actions.canUseTool()) return;
            this.selectedTool = this.selectedTool === index ? -1 : index;
            this.gloveOrigin = undefined;
            this.toolHighlight.clear();
            this.premium.select(this.selectedTool);
        };

        this.addChild(this.hud);
        this.hud.addChild(this.hudBase, this.movesTitle, this.movesLabel, this.goalsTitle, this.levelTitle);
        for (const goal of firstLevel.goals) {
            const icon = Sprite.from(goal.name);
            icon.anchor.set(0.5);
            icon.width = 44;
            icon.height = 44;
            const label = new Label(goal.count, { fontFamily: 'Arial, sans-serif', fontSize: 22, fill: 0x231846, fontWeight: 'bold' });
            this.goalIcons.push(icon);
            this.goalLabels.push(label);
            this.hud.addChild(icon, label);
        }
        const frame = Sprite.from('makar-hud-frame');
        frame.anchor.set(0.5);
        frame.width = 106;
        frame.height = 128;
        this.portrait.addChild(frame, this.portraitArt);
        const moods: MakarMood[] = ['idle', 'joy', 'laugh', 'sad', 'surprise', 'determined'];
        for (const mood of moods) {
            const face = Sprite.from('makar-hud-' + mood);
            face.anchor.set(0.5);
            face.width = 100;
            face.height = 121;
            face.y = -4;
            face.alpha = mood === 'idle' ? 1 : 0;
            this.faces.set(mood, face);
            this.portraitArt.addChild(face);
        }
        this.portrait.eventMode = 'none';
        this.hud.addChild(this.portrait);
        this.addChild(this.comboLabel, this.premium);
        this.pauseButton = new RippleButton({ image: 'icon-pause', ripple: 'icon-pause-stroke' });
        this.pauseButton.onPress.connect(() => navigation.presentPopup(PausePopup));
        this.settingsButton = new RippleButton({ image: 'icon-settings', ripple: 'icon-settings-stroke' });
        this.settingsButton.onPress.connect(() => navigation.presentPopup(SettingsPopup));
        this.addChild(this.controlPlates, this.pauseButton, this.settingsButton);
        this.vfx = new GameEffects(this);
        this.vfx.eventMode = 'none';
        this.addChild(this.vfx);
        this.result.addChild(this.resultBase, this.resultTitle, this.resultHint, this.retry, this.home);
        this.result.visible = false;
        this.addChild(this.result);
    }

    private makeButton(text: string, action: () => void) {
        const button = new Container();
        const base = new Graphics();
        base.roundRect(-110, -23, 220, 46, 12).fill(0xe0ac4e);
        base.roundRect(-107, -20, 214, 40, 10).fill(0x368622);
        button.addChild(base, new Label(text, { fontFamily: 'Arial, sans-serif', fontSize: 20, fill: 0xffffff, fontWeight: 'bold' }));
        button.eventMode = 'static';
        button.cursor = 'pointer';
        button.on('pointertap', action);
        return button;
    }

    private leaveResult(screen: typeof GameScreen | typeof HomeScreen) {
        this.result.interactiveChildren = false;
        navigation.showScreen(screen);
    }

    public prepare() {
        const config = match3GetConfig({ rows: 9, columns: 7, tileSize: 50, mode: 'normal' });
        this.finished = false;
        this.selectedTool = -1;
        this.gloveOrigin = undefined;
        this.toolBusy = false;
        this.toolHighlight.clear();
        this.premium.select(-1);
        this.premium.visible = true;
        this.premium.interactiveChildren = true;
        this.portraitPaused = false;
        this.portraitClock = 0;
        this.reactionTime = 0;
        this.reactionPriority = 0;
        this.mood = 'idle';
        for (const [mood, face] of this.faces) face.alpha = mood === 'idle' ? 1 : 0;
        this.portraitArt.scale.set(1);
        this.portraitArt.y = 0;
        this.level.reset();
        this.result.visible = false;
        this.result.interactiveChildren = true;
        this.gameContainer.interactiveChildren = true;
        this.pauseButton.eventMode = 'dynamic';
        this.settingsButton.eventMode = 'dynamic';
        this.comboLabel.text = '';
        this.shelf.setup(config);
        this.match3.setup(config);
        this.updateHud();
    }

    private updateHud() {
        this.movesLabel.text = this.level.moves;
        this.movesLabel.style.fill = this.level.moves <= 5 ? 0xc12628 : 0x231846;
        const total = firstLevel.goals.reduce((sum, goal) => sum + goal.count, 0);
        const collected = total - this.level.remaining.reduce((sum, count) => sum + count, 0);
        this.premium.progress(collected / total);
        this.goalLabels.forEach((label, index) => {
            label.text = this.level.remaining[index] === 0 ? '✓' : this.level.remaining[index];
        });
    }

    private handleToolTarget(from: Match3Position, to?: Match3Position): boolean {
        const tool = this.selectedTool;
        if (tool < 0) return false;
        if (this.finished || this.portraitPaused || this.toolBusy || !this.match3.actions.canUseTool()) return true;
        if (tool === 3 && !to) {
            if (!this.gloveOrigin) {
                const piece = this.match3.board.getPieceByPosition(from);
                if (!piece || this.match3.special.isSpecial(piece.type)) return true;
                this.gloveOrigin = from;
                const pos = this.match3.board.getViewPositionByGridPosition(from);
                const size = this.match3.config.tileSize;
                this.toolHighlight.clear().roundRect(pos.x - size / 2 + 2, pos.y - size / 2 + 2, size - 4, size - 4, 6).stroke({color: 0xffd75d, width: 3});
                this.premium.hint.text = 'Выбери соседнюю фишку';
                return true;
            }
            to = from;
            from = this.gloveOrigin;
        }
        this.gloveOrigin = undefined;
        this.toolHighlight.clear();
        this.toolBusy = true;
        this.premium.interactiveChildren = false;
        void this.match3.actions.useTool(tool, from, to).then((used) => {
            if (used) {
                this.premium.consume(tool);
                this.selectedTool = -1;
            }
        }).finally(() => {
            this.toolBusy = false;
            this.premium.select(this.selectedTool);
            this.premium.interactiveChildren = !this.finished && !this.portraitPaused;
        });
        return true;
    }

    private react(mood: MakarMood, priority: number, duration: number) {
        if (this.finished || (this.reactionTime > 0 && priority < this.reactionPriority)) return;
        // Avoid endlessly restarting one reaction during a cascade.
        if (this.reactionTime > 0 && this.mood === mood && this.reactionPriority === priority) return;
        this.mood = mood;
        this.reactionPriority = priority;
        this.reactionTime = duration;
    }

    public update(ticker: Ticker) {
        if (this.portraitPaused || this.finished) return;
        const dt = Math.min(50, ticker.deltaMS);
        this.portraitClock += dt;
        this.reactionTime = Math.max(0, this.reactionTime - dt);
        if (this.reactionTime === 0) {
            this.reactionPriority = 0;
            this.mood = this.level.moves <= 5 ? 'determined' : 'idle';
        }
        const blend = 1 - Math.exp(-dt / 65);
        for (const [mood, face] of this.faces) {
            const target = mood === this.mood ? 1 : 0;
            face.alpha += (target - face.alpha) * blend;
        }
        this.portraitArt.y = Math.sin(this.portraitClock / 850) * 0.9;
        this.portraitArt.scale.set(1 + Math.sin(this.portraitClock / 850) * 0.008);
    }

    public async pause() {
        this.portraitPaused = true;
        this.premium.interactiveChildren = false;
        this.gameContainer.interactiveChildren = false;
        this.match3.pause();
    }

    public async resume() {
        if (this.finished) return;
        this.portraitPaused = false;
        this.premium.interactiveChildren = !this.toolBusy;
        this.gameContainer.interactiveChildren = true;
        this.match3.resume();
    }

    public reset() {
        this.shelf.reset();
        this.match3.reset();
    }

    public resize(width: number, height: number) {
        const centerX = width / 2;
        const centerY = height / 2;
        const texture = this.sceneBackground.texture;
        this.sceneBackground.scale.set(Math.max(width / texture.width, height / texture.height));
        this.sceneBackground.position.set(centerX, centerY);

        const hudScale = Math.min(1, (width - 24) / 350);
        this.hud.scale.set(hudScale);
        this.hud.position.set(centerX, 45 * hudScale);
        this.hudBase.clear();
        this.hudBase.roundRect(-175, 3, 350, 112, 15).fill({ color: 0x100a20, alpha: 0.55 });
        this.hudBase.roundRect(-175, 0, 350, 112, 14).fill(0xb77b25);
        this.hudBase.roundRect(-173, 1, 346, 108, 13).fill(0xffd77a);
        this.hudBase.roundRect(-170, 4, 340, 104, 11).fill(0x39245e);
        this.hudBase.roundRect(-168, 6, 336, 21, 8).fill(0x654395);
        this.hudBase.roundRect(-164, 7, 328, 2, 1).fill({ color: 0xffe8ae, alpha: 0.65 });
        this.hudBase.roundRect(-166, 28, 72, 74, 10).fill(0xd29b44);
        this.hudBase.roundRect(-164, 30, 68, 70, 9).fill(0xfff1d8);
        this.hudBase.roundRect(-89, 28, 157, 74, 10).fill(0xd29b44);
        this.hudBase.roundRect(-87, 30, 153, 70, 9).fill(0xfff1d8);
        this.movesTitle.position.set(-130, 15);
        this.movesLabel.position.set(-130, 66);
        this.goalsTitle.position.set(-10, 15);
        this.goalIcons.forEach((icon, index) => icon.position.set(-48 + index * 76, 55));
        this.goalLabels.forEach((label, index) => label.position.set(-48 + index * 76, 86));
        this.portrait.position.set(120, 48);
        this.levelTitle.position.set(0, -27);
        const edge = Math.min(width / 2 - 22, 185 * hudScale);
        this.pauseButton.position.set(centerX - edge, 22 * hudScale);
        this.settingsButton.position.set(centerX + edge, 22 * hudScale);
        this.controlPlates.clear();
        for (const x of [centerX - edge, centerX + edge]) {
            const y = 22 * hudScale;
            this.controlPlates.circle(x, y + 2, 20).fill(0x6d4018).circle(x, y, 20).fill(0xe8b34b)
                .circle(x, y, 17).fill(0xffe4a6).circle(x, y, 15).fill(0xf4dcad);
        }

        const top = 45 * hudScale + 112 * hudScale + 53;
        const bottom = height - 91;
        this.premium.layout(centerX, 45 * hudScale + 112 * hudScale + 15, height - 40, Math.min(1, (width - 20) / 350));
        const boardWidth = this.match3.board.getWidth();
        const boardHeight = this.match3.board.getHeight();
        const boardScale = Math.min(
            (width - 20) / (boardWidth + 12),
            Math.max(30, bottom - top) / (boardHeight + 12),
            1.3,
        );
        this.gameContainer.scale.set(boardScale);
        this.gameContainer.position.set(centerX, top + (bottom - top) / 2);
        this.comboLabel.position.set(centerX, top - 12);

        this.resultBase.clear().rect(0, 0, width, height).fill({ color: 0x0b0920, alpha: 0.8 });
        this.resultBase.roundRect(centerX - 150, centerY - 140, 300, 280, 19).fill(0xd8a447);
        this.resultBase.roundRect(centerX - 146, centerY - 136, 292, 272, 16).fill(0x302052);
        this.resultTitle.position.set(centerX, centerY - 95);
        this.resultHint.position.set(centerX, centerY - 53);
        this.retry.position.set(centerX, centerY + 5);
        this.home.position.set(centerX, centerY + 65);
    }

    public async show() {
        bgm.play('common/bgm-game.mp3', { volume: 0.5 });
        this.gameContainer.alpha = 0;
        await gsap.to(this.gameContainer, { alpha: 1, duration: 0.3 });
        this.match3.startPlaying();
        // No timer update: only accepted player actions consume a move.
    }

    public async hide() {
        this.portraitPaused = true;
        this.match3.stopPlaying();
        await gsap.to(this.gameContainer, { alpha: 0, duration: 0.2 });
    }

    private onMove(data: Match3OnMoveData) {
        this.level.spendMove(data.valid);
        this.updateHud();
        this.vfx.onMove(data);
    }

    private onMatch(data: Match3OnMatchData) {
        this.comboLabel.text = data.combo > 1 ? 'Комбо ×' + data.combo : '';
        this.react(data.combo >= 3 ? 'laugh' : 'joy', data.combo >= 3 ? 3 : 1, 850);
        this.vfx.onMatch(data);
    }

    private onPop(data: Match3OnPopData) {
        const index = data.isSpecial ? -1 : this.level.collect(data.piece.name);
        this.updateHud();
        const target = index >= 0 ? this.goalIcons[index].getGlobalPosition() : undefined;
        if (data.isSpecial) this.react('surprise', 2, 900);
        if (index >= 0 && this.level.remaining[index] === 0) this.react('joy', 3, 1100);
        this.vfx.onPop(data, target);
    }

    private onProcessComplete() {
        this.comboLabel.text = '';
        const outcome = this.level.outcome();
        if (outcome === 'playing' || this.finished) return;
        this.finished = true;
        this.premium.interactiveChildren = false;
        this.selectedTool = -1;
        this.premium.select(-1);
        this.toolHighlight.clear();
        this.match3.stopPlaying();
        this.resultTitle.text = outcome === 'win' ? 'Победа!' : 'Ходы закончились';
        this.resultHint.text = outcome === 'win' ? 'Все цели выполнены' : 'Попробуй ещё раз';
        this.pauseButton.eventMode = 'none';
        this.settingsButton.eventMode = 'none';
        this.result.visible = true;
    }

    public blur() {
        if (!this.finished && !navigation.currentPopup && this.match3.isPlaying()) {
            navigation.presentPopup(PausePopup);
        }
    }
}
