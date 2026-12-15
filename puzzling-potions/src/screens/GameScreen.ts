import { Container, Graphics, Rectangle, Sprite, Texture, Ticker } from 'pixi.js';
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
import { MakarWindow, makarButton } from '../ui/MakarWindow';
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
    private readonly hudBase = Sprite.from('makar-game-ui-hud');
    private readonly scene = Sprite.from('makar-game-background');
    private readonly sceneMask = new Graphics();
    private readonly shade = new Graphics();
    private readonly sceneShade = new Graphics();
    private readonly portrait = new Container();
    private readonly portraitArt = new Container();
    private readonly faces = new Map<MakarMood, Sprite>();
    private mood: MakarMood = 'idle';
    private reactionTime = 0;
    private reactionPriority = 0;
    private portraitClock = 0;
    private portraitPaused = false;
    private idleElapsed = 0;
    private idleNext = 8500;
    private lookTarget = 0;
    private look = 0;
    private pulse = 0;
    private readonly movesLabel = new Label('30', {
        fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
        fontSize: 40,
        fill: 0x231846,
        fontWeight: 'bold',
    });
    private readonly movesTitle = new Label('Ходы', {
        fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
        fontSize: 16,
        fill: 0xffffff,
        fontWeight: 'bold',
    });
    private readonly goalsTitle = new Label('Цели', {
        fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
        fontSize: 16,
        fill: 0xffffff,
        fontWeight: 'bold',
    });
    private readonly levelTitle = new Label('Уровень 1', {
        fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
        fontSize: 20,
        fill: 0xffffff,
        fontWeight: 'bold',
    });
    private readonly comboLabel = new Label('', {
        fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
        fontSize: 20,
        fill: 0xffeb91,
        fontWeight: 'bold',
    });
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
    private readonly result = new MakarWindow('', 394);
    private readonly resultHint = new Label('', { fontSize: 17, fill: 0xffe2a1 });
    private readonly resultFace = Sprite.from('makar-hud-joy');
    private readonly resultStars = new Container();
    private readonly retry = makarButton('Играть снова', () => this.leaveResult(GameScreen));
    private readonly home = makarButton('Главная', () => this.leaveResult(HomeScreen), true);
    private finished = false;

    constructor() {
        super();
        this.sceneBackground = Sprite.from('makar-game-background');
        this.sceneBackground.anchor.set(0.5);
        this.sceneBackground.tint = 0xc4c4c4;
        this.scene.anchor.set(0.5);
        this.scene.mask = this.sceneMask;
        this.addChild(this.sceneBackground, this.shade, this.scene, this.sceneMask, this.sceneShade);
        this.hudBase.anchor.set(0.5, 0);
        this.hudBase.width = 350;
        this.hudBase.height = 114;

        this.gameContainer = new Container();
        this.addChild(this.gameContainer);
        this.shelf = new Shelf();
        this.gameContainer.addChild(this.shelf);
        this.match3 = new Match3();
        this.match3.onMove = this.onMove.bind(this);
        this.match3.onMatch = this.onMatch.bind(this);
        this.match3.onPop = this.onPop.bind(this);
        this.match3.board.targetPriority = (type) => {
            const index = firstLevel.goals.findIndex((goal) => goal.name === this.match3.board.typesMap[type]);
            return index >= 0 && this.level.remaining[index] > 0 ? 100 : 0;
        };
        this.match3.onProcessComplete = this.onProcessComplete.bind(this);
        this.gameContainer.addChild(this.match3);
        this.toolHighlight.eventMode = 'none';
        this.gameContainer.addChild(this.toolHighlight);
        this.match3.actions.onToolTarget = (from, to) => this.handleToolTarget(from, to);
        this.match3.actions.onExtraMoves = () => {
            this.level.moves += 5;
            this.updateHud();
        };
        this.premium.onSelect = (index) => {
            if (this.finished || this.portraitPaused || this.toolBusy || !this.match3.actions.canUseTool()) return;
            this.selectedTool = this.selectedTool === index ? -1 : index;
            this.gloveOrigin = undefined;
            this.toolHighlight.clear();
            this.premium.select(this.selectedTool);
            if (this.selectedTool === 4 || this.selectedTool === 5 || this.selectedTool === 7)
                this.handleToolTarget({ row: -1, column: -1 });
        };

        this.addChild(this.hud);
        this.hud.addChild(this.hudBase, this.movesTitle, this.movesLabel, this.goalsTitle, this.levelTitle);
        for (const goal of firstLevel.goals) {
            const icon = Sprite.from(goal.name);
            icon.anchor.set(0.5);
            icon.width = 48;
            icon.height = 48;
            const label = new Label(goal.count, {
                fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
                fontSize: 22,
                fill: 0x231846,
                fontWeight: 'bold',
            });
            this.goalIcons.push(icon);
            this.goalLabels.push(label);
            this.hud.addChild(icon, label);
        }
        const frame = Sprite.from('makar-hud-frame');
        frame.anchor.set(0.5);
        frame.width = 98;
        frame.height = 114;
        this.portrait.addChild(frame, this.portraitArt);
        const moods: MakarMood[] = ['idle', 'joy', 'laugh', 'sad', 'surprise', 'determined'];
        for (const mood of moods) {
            const face = Sprite.from('makar-hud-' + mood);
            face.anchor.set(0.5);
            face.width = 93;
            face.height = 108;
            face.y = -4;
            face.alpha = mood === 'idle' ? 1 : 0;
            this.faces.set(mood, face);
            this.portraitArt.addChild(face);
        }
        this.portrait.eventMode = 'static';
        this.portrait.hitArea = new Rectangle(-49, -57, 98, 114);
        this.portrait.cursor = 'pointer';
        this.portrait.on('pointertap', () => {
            if (this.finished || this.portraitPaused) return;
            this.idleElapsed = 0;
            this.react('laugh', 2, 1200);
            this.pulse = 0.055;
        });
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
        this.resultFace.anchor.set(0.5);
        this.resultFace.position.set(0, -50);
        for (let i = 0; i < 3; i++) {
            const star = Sprite.from('makar-progress-star');
            star.anchor.set(0.5);
            star.width = 30;
            star.height = 30;
            star.position.set((i - 1) * 39, 12);
            this.resultStars.addChild(star);
        }
        this.resultHint.y = 46;
        this.retry.y = 101;
        this.home.y = 161;
        this.result.panel.addChild(this.resultFace, this.resultStars, this.resultHint, this.retry, this.home);
        this.result.visible = false;
        this.addChild(this.result);
    }

    private leaveResult(screen: typeof GameScreen | typeof HomeScreen) {
        if (!this.result.interactiveChildren) return;
        this.result.interactiveChildren = false;
        void navigation.showScreen(screen);
    }

    public prepare() {
        this.vfx.clearVisuals();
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
        this.idleElapsed = 0;
        this.idleNext = 8500;
        this.lookTarget = 0;
        this.look = 0;
        this.pulse = 0;
        this.reactionTime = 0;
        this.reactionPriority = 0;
        this.mood = 'idle';
        for (const [mood, face] of this.faces) face.alpha = mood === 'idle' ? 1 : 0;
        this.portraitArt.scale.set(1);
        this.portraitArt.position.set(0, 0);
        this.portraitArt.rotation = 0;
        this.level.reset();
        this.result.visible = false;
        this.result.alpha = 1;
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
                this.toolHighlight
                    .clear()
                    .roundRect(pos.x - size / 2 + 2, pos.y - size / 2 + 2, size - 4, size - 4, 6)
                    .stroke({ color: 0xffd75d, width: 3 });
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
        void this.match3.actions
            .useTool(tool, from, to)
            .then((used) => {
                if (used) {
                    this.premium.consume(tool);
                    this.selectedTool = -1;
                }
            })
            .finally(() => {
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
        this.pulse = Math.max(this.pulse, mood === 'laugh' ? 0.045 : 0.022);
        this.reactionPriority = priority;
        this.reactionTime = duration;
    }

    public update(ticker: Ticker) {
        if (this.portraitPaused) return;
        const dt = Math.min(50, ticker.deltaMS);
        this.vfx.tick(dt);
        if (this.finished) return;
        this.portraitClock += dt;
        this.idleElapsed += dt;
        if (this.idleElapsed >= this.idleNext && !this.match3.process.isProcessing() && this.reactionTime === 0) {
            this.idleElapsed = 0;
            this.idleNext = 8000 + Math.random() * 5000;
            this.react(this.level.moves <= 5 ? 'determined' : 'joy', 1, 1200);
        }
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
        this.lookTarget *= Math.exp(-dt / 950);
        this.look += (this.lookTarget - this.look) * (1 - Math.exp(-dt / 140));
        this.pulse *= Math.exp(-dt / 240);
        const breath = Math.sin(this.portraitClock / 850);
        this.portraitArt.position.set(this.look * 1.6, breath * 1.1 - this.pulse * 30);
        this.portraitArt.rotation = this.look * 0.035;
        this.portraitArt.scale.set(1 + breath * 0.009 + this.pulse);
    }

    public canLeavePausedLevel() {
        return !this.finished && !this.toolBusy && this.match3.actions.canUseTool();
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
        this.vfx.clearVisuals();
        this.shelf.reset();
        this.match3.reset();
    }

    public resize(width: number, height: number) {
        const centerX = width / 2;
        const centerY = height / 2;
        const texture = this.sceneBackground.texture;
        this.sceneBackground.scale.set(Math.max(width / texture.width, height / texture.height));
        this.sceneBackground.position.set(centerX, centerY);

        const hudScale = Math.min(width / 375, height / 700, 1.45);
        const wide = width / height > 0.85;
        const sceneWidth = wide ? Math.min(width, 375 * hudScale + 32) : width;
        const sceneX = (width - sceneWidth) / 2;
        const insetY = Math.max(0, (height - 700 * hudScale) / 2);
        this.shade
            .clear()
            .rect(0, 0, width, height)
            .fill({ color: 0x13102e, alpha: wide ? 0.72 : 0.2 });
        this.scene.scale.set(Math.max(sceneWidth / texture.width, height / texture.height));
        this.scene.position.set(centerX, centerY);
        this.sceneMask.clear().rect(sceneX, 0, sceneWidth, height).fill(0xffffff);
        this.sceneShade.clear().rect(sceneX, 0, sceneWidth, height).fill({ color: 0x101b26, alpha: 0.18 });
        this.hud.scale.set(hudScale);
        this.hud.position.set(centerX, insetY + 40 * hudScale);
        this.movesTitle.position.set(-130, 15);
        this.movesLabel.position.set(-129, 65);
        this.goalsTitle.position.set(-10, 15);
        this.goalIcons.forEach((icon, index) => icon.position.set(-48 + index * 76, 53));
        this.goalLabels.forEach((label, index) => label.position.set(-48 + index * 76, 84));
        this.portrait.position.set(120, 55);
        this.levelTitle.position.set(0, -27);
        const edge = Math.min(width / 2 - 22, 161 * hudScale);
        this.pauseButton.position.set(centerX - edge, insetY + 18 * hudScale);
        this.settingsButton.position.set(centerX + edge, insetY + 18 * hudScale);
        this.controlPlates.clear();
        for (const x of [centerX - edge, centerX + edge]) {
            const y = insetY + 18 * hudScale;
            this.controlPlates
                .circle(x, y + 2, 20)
                .fill(0x6d4018)
                .circle(x, y, 20)
                .fill(0xe8b34b)
                .circle(x, y, 17)
                .fill(0xffe4a6)
                .circle(x, y, 15)
                .fill(0xf4dcad);
        }

        const top = insetY + 190 * hudScale;
        const bottom = height - 98 * hudScale;
        this.premium.layout(centerX, insetY + 165 * hudScale, height - 43 * hudScale, hudScale);
        const boardWidth = this.match3.board.getWidth();
        const boardHeight = this.match3.board.getHeight();
        const boardScale = Math.min(
            (375 * hudScale - 12 * hudScale) / (boardWidth + 8),
            Math.max(30, bottom - top) / (boardHeight + 8),
            1.45,
        );
        this.gameContainer.scale.set(boardScale);
        this.gameContainer.position.set(centerX, top + (bottom - top) / 2);
        this.comboLabel.scale.set(hudScale);
        this.comboLabel.position.set(centerX, top - 8 * hudScale);

        this.result.resize(width, height);
    }

    public async show() {
        bgm.play('common/bgm-game.mp3', { volume: 0.5 });
        this.gameContainer.alpha = 0;
        await gsap.to(this.gameContainer, { alpha: 1, duration: 0.3 });
        this.match3.startPlaying();
        // No timer update: only accepted player actions consume a move.
    }

    public async hide() {
        this.vfx.clearVisuals();
        this.portraitPaused = true;
        this.match3.stopPlaying();
        await gsap.to(this.gameContainer, { alpha: 0, duration: 0.2 });
    }

    private onMove(data: Match3OnMoveData) {
        this.idleElapsed = 0;
        this.lookTarget = Math.max(-1, Math.min(1, (data.to.column - 3) / 3));
        this.level.spendMove(data.valid);
        if (data.valid && this.level.moves <= 5) this.react('determined', 1, 850);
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
        this.result.heading.text = outcome === 'win' ? 'Победа!' : 'Ходы закончились';
        this.resultFace.texture = Texture.from(outcome === 'win' ? 'makar-hud-laugh' : 'makar-hud-sad');
        const faceScale = Math.min(99 / this.resultFace.texture.width, 106 / this.resultFace.texture.height);
        this.resultFace.scale.set(faceScale);
        this.resultStars.visible = outcome === 'win';
        this.resultHint.text = outcome === 'win' ? 'Все цели выполнены' : 'Попробуй ещё раз';
        this.pauseButton.eventMode = 'none';
        this.settingsButton.eventMode = 'none';
        this.result.visible = true;
        this.result.interactiveChildren = false;
        void this.result.show().then(() => {
            this.result.interactiveChildren = true;
        });
    }

    public blur() {
        if (!this.finished && !navigation.currentPopup && this.match3.isPlaying()) {
            navigation.presentPopup(PausePopup);
        }
    }
}
