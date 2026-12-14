/// <reference types="vite/client" />

import { Assets, Texture } from 'pixi.js';

import { clearedAtlantisLevels, unlockedAtlantisPieces } from './GoldenAdventureProgress';

export const goldenNames = [
    'avatar', 'avatar-ring', 'badge', 'coin', 'heart', 'gem', 'resource', 'plus', 'settings-base', 'gear',
    'logo-base', 'leaves', 'compass', 'logo-text', 'event-tile', 'tasks', 'chest', 'trophy', 'balloon',
    'play-frame', 'green', 'yellow', 'orange', 'arrow', 'world-label', 'progress-panel', 'progress-track',
    'progress-fill', 'counter', 'star', 'torch', 'torch-fire', 'nav', 'active-tab', 'inactive-tab', 'map',
    'ranking', 'home', 'team', 'shop', 'events-popup', 'flags', 'target', 'wheel', 'team-event', 'chevron',
] as const;
export type GoldenName = (typeof goldenNames)[number];

type Manifest = {
    width: number;
    height: number;
    unlockOrder: number[];
    pieces: { id: number; x: number; y: number; file: string }[];
};

const directory = import.meta.env.BASE_URL + 'golden-adventure/';
function image(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const element = new Image();
        element.onload = () => resolve(element);
        element.onerror = () => reject(new Error('Cannot load ' + url));
        element.src = url;
    });
}

export class GoldenAdventureAssets {
    public readonly textures = new Map<GoldenName, Texture>();
    public puzzleTexture?: Texture;
    private canvas?: HTMLCanvasElement;
    private manifest?: Manifest;
    private outline?: HTMLImageElement;
    private full?: HTMLImageElement;
    private pieces = new Map<number, HTMLImageElement>();
    private pending?: Promise<void>;

    public load(): Promise<void> {
        return (this.pending ??= this.loadAll());
    }

    private async loadAll() {
        try {
            const response = await fetch(directory + 'puzzle/manifest.json');
            if (!response.ok) return;
            const manifest: Manifest = await response.json();
            if (
                manifest.pieces.length !== 25 ||
                manifest.unlockOrder.length !== 25 ||
                new Set(manifest.unlockOrder).size !== 25 ||
                !manifest.unlockOrder.every((id) => manifest.pieces.some((p) => p.id === id))
            ) throw new Error('Invalid Atlantis manifest');
            await Promise.all(goldenNames.map(async (name) => {
                try {
                    const texture = await Assets.load<Texture>(directory + 'assets/' + name + '.webp');
                    this.textures.set(name, texture);
                } catch {
                    console.warn('Golden Adventure asset missing: ' + name);
                }
            }));
            const folder = directory + 'puzzle/';
            const [outline, full, pieces] = await Promise.all([
                image(folder + 'outline.png'),
                image(folder + 'color.webp'),
                Promise.all(manifest.pieces.map(async (p) => [p.id, await image(folder + p.file)] as const)),
            ]);
            this.manifest = manifest;
            this.outline = outline;
            this.full = full;
            this.pieces = new Map(pieces);
            this.canvas = document.createElement('canvas');
            this.canvas.width = manifest.width;
            this.canvas.height = manifest.height;
            this.refresh();
            this.puzzleTexture = Texture.from(this.canvas);
        } catch (error) {
            console.warn('Golden Adventure assets unavailable; using existing game textures', error);
        }
    }

    public refresh() {
        const { canvas, manifest, outline, full } = this;
        if (!canvas || !manifest || !outline || !full) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const ids = new Set(unlockedAtlantisPieces(manifest.unlockOrder, clearedAtlantisLevels()));
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(ids.size === 25 ? full : outline, 0, 0, canvas.width, canvas.height);
        if (ids.size < 25) {
            for (const p of manifest.pieces) {
                const piece = this.pieces.get(p.id);
                if (piece && ids.has(p.id)) ctx.drawImage(piece, p.x, p.y);
            }
        }
        this.puzzleTexture?.source.update();
    }
}

export const goldenAssets = new GoldenAdventureAssets();
