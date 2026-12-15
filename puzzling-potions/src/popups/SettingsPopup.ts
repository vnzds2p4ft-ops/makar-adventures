import { Container } from 'pixi.js';
import { MakarWindow, makarButton } from '../ui/MakarWindow';
import { navigation } from '../utils/navigation';
import { userSettings } from '../utils/userSettings';
import { VolumeSlider } from '../ui/VolumeSlider';

export class SettingsPopup extends Container {
    private readonly window = new MakarWindow('Настройки', 410);
    private readonly master = new VolumeSlider('Общая громкость', 0, 100);
    private readonly music = new VolumeSlider('Музыка', 0, 100);
    private readonly sfxSlider = new VolumeSlider('Звуки', 0, 100);
    private closing = false;

    constructor() {
        super();
        const sliders = [this.master, this.music, this.sfxSlider];
        sliders.forEach((slider, i) => slider.position.set(-140, -70 + i * 65));
        this.master.onUpdate.connect((v) => userSettings.setMasterVolume(v / 100));
        this.music.onUpdate.connect((v) => userSettings.setBgmVolume(v / 100));
        this.sfxSlider.onUpdate.connect((v) => userSettings.setSfxVolume(v / 100));
        const done = makarButton('Готово', () => {
            if (this.closing) return;
            this.closing = true;
            void navigation.dismissPopup();
        });
        done.y = 146;
        this.window.panel.addChild(...sliders, done);
        this.addChild(this.window);
    }

    public prepare() {
        this.closing = false;
        this.master.value = userSettings.getMasterVolume() * 100;
        this.music.value = userSettings.getBgmVolume() * 100;
        this.sfxSlider.value = userSettings.getSfxVolume() * 100;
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
