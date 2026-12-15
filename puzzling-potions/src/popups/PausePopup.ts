import { Container } from 'pixi.js';
import { Label } from '../ui/Label';
import { MakarWindow, makarButton } from '../ui/MakarWindow';
import { navigation } from '../utils/navigation';
import { GameScreen } from '../screens/GameScreen';
import { HomeScreen } from '../screens/HomeScreen';

export class PausePopup extends Container {
    private readonly window = new MakarWindow('Пауза', 310);
    private readonly note = new Label('Игра приостановлена', { fontSize: 17, fill: 0xffedc6 });
    private leaving = false;
    private confirming = false;
    private readonly proceed = makarButton('Продолжить', () => this.handleContinue());
    private readonly exit = makarButton('Выйти в меню', () => this.quit(), true);

    constructor() {
        super();
        this.note.y = -44;
        this.proceed.y = 22;
        this.exit.y = 87;
        this.window.panel.addChild(this.note, this.proceed, this.exit);
        this.addChild(this.window);
    }

    private async handleContinue() {
        if (this.leaving) return;
        this.leaving = true;
        await navigation.dismissPopup();
    }

    private async quit() {
        if (this.leaving) return;
        const game = navigation.currentScreen;
        if (!(game instanceof GameScreen) || !game.canLeavePausedLevel()) {
            this.note.text = 'Сначала завершите комбинацию';
            this.note.style.fontSize = 15;
            return;
        }
        if (!this.confirming) {
            this.confirming = true;
            this.note.text = 'Прогресс уровня будет потерян.\nНажмите «Выйти» ещё раз.';
            this.note.style.fontSize = 15;
            return;
        }
        this.leaving = true;
        await navigation.dismissPopup();
        await navigation.showScreen(HomeScreen);
    }

    public resize(w: number, h: number) {
        this.window.resize(w, h);
    }
    public async show() {
        await this.window.show();
    }
    public async hide() {
        await this.window.hide();
    }
}
