import { Container, Graphics, Sprite } from 'pixi.js';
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

/** First playable move-limited level; HUD art is deliberately temporary. */
export class GameScreen extends Container {
    public static assetBundles = ['game', 'common'];
    public readonly match3: Match3;
    public readonly gameContainer: Container;
    private readonly sceneBackground: Sprite;
    private readonly shelf: Shelf;
    private readonly hud = new Container();
    private readonly hudBase = new Graphics();
    private readonly movesLabel = new Label('30', { fontSize: 40, fill: 0x231846, fontWeight: 'bold' });
    private readonly movesTitle = new Label('Ходы', { fontSize: 16, fill: 0xffffff, fontWeight: 'bold' });
    private readonly goalsTitle = new Label('Цели', { fontSize: 16, fill: 0xffffff, fontWeight: 'bold' });
    private readonly levelTitle = new Label('Уровень 1', { fontSize: 20, fill: 0xffffff, fontWeight: 'bold' });
    private readonly comboLabel = new Label('', { fontSize: 20, fill: 0xffeb91, fontWeight: 'bold' });
    private readonly goalIcons: Sprite[] = [];
    private readonly goalLabels: Label[] = [];
    private readonly pauseButton: RippleButton;
    private readonly settingsButton: RippleButton;
    private readonly vfx: GameEffects;
    private readonly level = new MakarLevel();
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

        this.addChild(this.hud);
        this.hud.addChild(this.hudBase, this.movesTitle, this.movesLabel, this.goalsTitle, this.levelTitle);
        for (const goal of firstLevel.goals) {
            const icon = Sprite.from(goal.name);
            icon.anchor.set(0.5);
            icon.width = 44;
            icon.height = 44;
            const label = new Label(goal.count, { fontSize: 22, fill: 0x231846, fontWeight: 'bold' });
            this.goalIcons.push(icon);
            this.goalLabels.push(label);
            this.hud.addChild(icon, label);
        }
        this.addChild(this.comboLabel);
        this.pauseButton = new RippleButton({ image: 'icon-pause', ripple: 'icon-pause-stroke' });
        this.pauseButton.onPress.connect(() => navigation.presentPopup(PausePopup));
        this.settingsButton = new RippleButton({ image: 'icon-settings', ripple: 'icon-settings-stroke' });
        this.settingsButton.onPress.connect(() => navigation.presentPopup(SettingsPopup));
        this.addChild(this.pauseButton, this.settingsButton);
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
        button.addChild(base, new Label(text, { fontSize: 20, fill: 0xffffff, fontWeight: 'bold' }));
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
        this.goalLabels.forEach((label, index) => {
            label.text = this.level.remaining[index] === 0 ? '✓' : this.level.remaining[index];
        });
    }

    public async pause() {
        this.gameContainer.interactiveChildren = false;
        this.match3.pause();
    }

    public async resume() {
        if (this.finished) return;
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
        this.hud.position.set(centerX, 52);
        this.hudBase.clear();
        this.hudBase.roundRect(-175, 0, 350, 112, 14).fill(0xc99534);
        this.hudBase.roundRect(-172, 3, 344, 106, 12).fill(0x302052);
        this.hudBase.roundRect(-166, 28, 84, 74, 10).fill(0xfff1d8);
        this.hudBase.roundRect(-76, 28, 242, 74, 10).fill(0xfff1d8);
        this.movesTitle.position.set(-124, 15);
        this.movesLabel.position.set(-124, 66);
        this.goalsTitle.position.set(45, 15);
        this.goalIcons.forEach((icon, index) => icon.position.set(-15 + index * 120, 57));
        this.goalLabels.forEach((label, index) => label.position.set(-15 + index * 120, 88));
        this.levelTitle.position.set(0, -27);
        this.pauseButton.position.set(25, 25);
        this.settingsButton.position.set(width - 25, 25);

        const top = 52 + 112 * hudScale + 38;
        const boardWidth = this.match3.board.getWidth();
        const boardHeight = this.match3.board.getHeight();
        const boardScale = Math.min(
            (width - 20) / (boardWidth + 12),
            (height - top - 20) / (boardHeight + 12),
            1.3,
        );
        this.gameContainer.scale.set(boardScale);
        this.gameContainer.position.set(centerX, top + (height - top - 20) / 2);
        this.comboLabel.position.set(centerX, top - 16);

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
        this.vfx.onMatch(data);
    }

    private onPop(data: Match3OnPopData) {
        const index = data.isSpecial ? -1 : this.level.collect(data.piece.name);
        this.updateHud();
        const target = index >= 0 ? this.goalIcons[index].getGlobalPosition() : undefined;
        this.vfx.onPop(data, target);
    }

    private onProcessComplete() {
        this.comboLabel.text = '';
        const outcome = this.level.outcome();
        if (outcome === 'playing' || this.finished) return;
        this.finished = true;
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
