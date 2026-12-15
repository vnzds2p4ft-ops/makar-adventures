import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { Match3Position } from '../match3/Match3Utility';
import { Match3OnMatchData, Match3OnMoveData, Match3OnPopData } from '../match3/Match3';
import { Match3Piece } from '../match3/Match3Piece';
import { randomRange } from '../utils/random';
import gsap from 'gsap';
import { GameScreen } from '../screens/GameScreen';
import { earthquake, registerCustomEase } from '../utils/animation';
import { getDistance } from '../utils/maths';
import { pool } from '../utils/pool';
import { sfx } from '../utils/audio';
import { PopExplosion } from './PopExplosion';
import { waitFor } from '../utils/asyncUtils';
import { throttle } from '../utils/throttle';

type XY = { x: number; y: number };
type Pulse = { x: number; y: number; colour: number; age: number; life: number; radius: number; strength: number };
type Shard = {
    x: number;
    y: number;
    vx: number;
    vy: number;
    age: number;
    life: number;
    size: number;
    colour: number;
    spin: number;
};
type Beam = {
    origin: XY;
    target: XY;
    age: number;
    life: number;
    colour: number;
    kind: 'rocket' | 'rainbow' | 'gather';
};

type SoftParticle = {
    sprite: Sprite;
    x: number;
    y: number;
    vx: number;
    vy: number;
    age: number;
    life: number;
    size: number;
    opacity: number;
    smoke: boolean;
};
type FlyingRocket = { sprite: Sprite; origin: XY; target: XY; age: number; life: number; flight: number; size: number };

const pieceColours: Record<string, number> = {
    'piece-dragon': 0xff5650,
    'piece-frog': 0x60cfff,
    'piece-newt': 0x76e957,
    'piece-snake': 0xd972ff,
    'piece-spider': 0xf7ce48,
};
const rainbow = [0xff5964, 0xffc644, 0x85ff6b, 0x55d7ff, 0xc781ff];

/** Custom ease curve for x tweens of pieces flying to cauldron */
const easeJumpToCauldronX = registerCustomEase('M0,0,C0,0,0.063,-0.304,0.374,-0.27,0.748,-0.228,1,1,1,1');

/** Custom ease curve for y tweens of pieces flying to cauldron */
const easeJumpToCauldronY = registerCustomEase('M0,0 C0,0 0.326,1.247 0.662,1.29 0.898,1.32 1,1 1,1 ');

/** Custom ease curve for scale tweens of pieces flying to cauldron */
const easeJumpToCauldronScale = registerCustomEase('M0,0,C0,0,0.043,-1.694,0.356,-1.694,1.026,-1.694,1,1,1,1');

/**
 * All gameplay special effects, isolated on its own class in a way that can be changed freely, without affecting gameplay.
 * List of special effects in this class:
 * - Piece Move - Play a short sfx accordingly if the movement is allowed or not
 * - Piece Explosion - When a piece is popped out, play a little explosion animation in place
 * - Piece Pop - When a non-special piece is popped out, it flies to the cauldron
 * - Match Done - When a match happens, play sfx and "shake" the game according to the combo level
 * - Gird Explosion - Explode all pieces out of the grid, played when gameplay finishes
 */
export class GameEffects extends Container {
    /** The game screen instance */
    private game: GameScreen;
    private readonly boardFx = new Graphics();
    private pulses: Pulse[] = [];
    private shards: Shard[] = [];
    private beams: Beam[] = [];
    private readonly softLayer = new Container();
    private readonly rocketLayer = new Container();
    private softParticles: SoftParticle[] = [];
    private rockets: FlyingRocket[] = [];
    private spritePool: Sprite[] = [];
    private glowTexture?: Texture;
    private smokeTexture?: Texture;
    private shakeAge = 0;
    private shakePower = 0;

    constructor(game: GameScreen) {
        super();
        this.game = game;
        this.boardFx.eventMode = 'none';
        this.softLayer.eventMode = 'none';
        this.rocketLayer.eventMode = 'none';
        this.game.match3.addChild(this.softLayer, this.boardFx, this.rocketLayer);
        this.game.match3.board.onSpecialVisual = (name, origin, targets, spawning) => {
            this.specialVisual(name, origin, targets, spawning);
        };
        this.sortableChildren = true;
        this.onRender = () => this.renderUpdate();
    }

    /** Clear transient effects when leaving or restarting a level. */
    public clearVisuals() {
        for (const p of this.softParticles) this.recycleSprite(p.sprite);
        for (const r of this.rockets) this.recycleSprite(r.sprite);
        this.softParticles.length = 0;
        this.rockets.length = 0;
        this.pulses.length = 0;
        this.shards.length = 0;
        this.beams.length = 0;
        this.shakeAge = 0;
        this.shakePower = 0;
        this.game.gameContainer.pivot.set(0);
        this.boardFx.clear();
    }

    /** Generate two reusable soft textures once; no external image dependencies. */
    private softTexture(smoke: boolean): Texture {
        const cached = smoke ? this.smokeTexture : this.glowTexture;
        if (cached) return cached;
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 128;
        const ctx = canvas.getContext('2d');
        if (!ctx) return Texture.WHITE;
        const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
        gradient.addColorStop(0, 'rgba(255,255,255,1)');
        gradient.addColorStop(0.22, smoke ? 'rgba(255,255,255,.85)' : 'rgba(255,255,255,.65)');
        gradient.addColorStop(0.6, smoke ? 'rgba(210,210,210,.4)' : 'rgba(255,255,255,.12)');
        gradient.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 128, 128);
        const texture = Texture.from(canvas);
        if (smoke) this.smokeTexture = texture;
        else this.glowTexture = texture;
        return texture;
    }

    private takeSprite(texture: Texture): Sprite {
        const sprite = this.spritePool.pop() ?? new Sprite();
        sprite.texture = texture;
        sprite.anchor.set(0.5);
        sprite.eventMode = 'none';
        sprite.rotation = 0;
        sprite.alpha = 1;
        sprite.tint = 0xffffff;
        return sprite;
    }

    private recycleSprite(sprite: Sprite) {
        sprite.parent?.removeChild(sprite);
        if (this.spritePool.length < 112) this.spritePool.push(sprite);
        else sprite.destroy();
    }

    private soft(
        point: XY,
        colour: number,
        size: number,
        life: number,
        opacity: number,
        smoke = false,
        delay = 0,
        vx = 0,
        vy = 0,
    ) {
        if (this.softParticles.length >= 96) return;
        const sprite = this.takeSprite(this.softTexture(smoke));
        sprite.tint = colour;
        sprite.blendMode = smoke ? 'normal' : 'add';
        sprite.position.set(point.x, point.y);
        sprite.width = sprite.height = size;
        sprite.alpha = 0;
        this.softLayer.addChild(sprite);
        this.softParticles.push({ sprite, ...point, vx, vy, age: -delay, life, size, opacity, smoke });
    }

    private launchRocket(origin: XY, target: XY, size: number, flight: number) {
        if (this.rockets.length >= 16) return;
        const sprite = this.takeSprite(Texture.from('special-row'));
        sprite.blendMode = 'normal';
        sprite.position.set(origin.x, origin.y);
        sprite.rotation = Math.atan2(target.y - origin.y, target.x - origin.x);
        sprite.width = sprite.height = size;
        this.rocketLayer.addChild(sprite);
        this.rockets.push({ sprite, origin, target, age: 0, life: flight + 85, flight, size });
    }

    private tickSprites(dt: number) {
        this.softParticles = this.softParticles.filter((p) => {
            p.age += dt;
            if (p.age >= p.life) {
                this.recycleSprite(p.sprite);
                return false;
            }
            if (p.age < 0) return true;
            const t = p.age / p.life;
            const s = p.age / 1000;
            p.sprite.position.set(p.x + p.vx * s, p.y + p.vy * s);
            p.sprite.width = p.sprite.height = p.size * (p.smoke ? 0.45 + 1.1 * t : 0.75 + 0.5 * t);
            p.sprite.alpha = p.opacity * Math.min(1, t * 8 + (p.smoke ? 0 : 0.65)) * (1 - t) ** (p.smoke ? 1.2 : 2);
            return true;
        });
        this.rockets = this.rockets.filter((r) => {
            r.age += dt;
            if (r.age >= r.life) {
                this.recycleSprite(r.sprite);
                return false;
            }
            const t = r.age / r.life;
            const progress = Math.min(1, r.age / r.flight);
            r.sprite.position.set(
                r.origin.x + (r.target.x - r.origin.x) * progress,
                r.origin.y + (r.target.y - r.origin.y) * progress,
            );
            r.sprite.width = r.sprite.height = r.size * (0.85 + 0.15 * Math.sin(t * Math.PI));
            r.sprite.alpha = Math.min(1, (r.life - r.age) / 85);
            return true;
        });
    }

    private pulse(point: XY, colour: number, radius: number, strength = 1, life = 320, delay = 0) {
        if (this.pulses.length >= 48) this.pulses.shift();
        this.pulses.push({ ...point, colour, age: -delay, life, radius, strength });
    }

    private burst(point: XY, colour: number, count: number, speed = 1) {
        for (let i = 0; i < count; i++) {
            if (this.shards.length >= 220) this.shards.shift();
            const angle = Math.random() * Math.PI * 2;
            const velocity = (45 + Math.random() * 105) * speed;
            this.shards.push({
                ...point,
                vx: Math.cos(angle) * velocity,
                vy: Math.sin(angle) * velocity,
                age: 0,
                life: 180 + Math.random() * 240,
                size: 1.8 + Math.random() * 2.4,
                colour: i % 4 === 0 ? 0xfff2bd : colour,
                spin: Math.random() * Math.PI,
            });
        }
    }

    private beam(origin: XY, target: XY, colour: number, kind: Beam['kind'], life: number) {
        if (this.beams.length >= 64) this.beams.shift();
        this.beams.push({ origin, target, colour, kind, life, age: 0 });
    }

    /** Visuals are tied to the actual targets supplied by the existing special handlers. */
    private specialVisual(name: string, origin: Match3Position, targets: Match3Position[], spawning: boolean) {
        const board = this.game.match3.board;
        const source = board.getViewPositionByGridPosition(origin);
        const unique = new Map<string, XY>();
        for (const pos of targets) {
            if (pos.row < 0 || pos.column < 0 || pos.row >= board.rows || pos.column >= board.columns) continue;
            if (pos.row === origin.row && pos.column === origin.column) continue;
            unique.set(`${pos.row}:${pos.column}`, board.getViewPositionByGridPosition(pos));
        }
        const points = [...unique.values()];
        const tile = board.tileSize;
        if (spawning) {
            for (const point of points) this.beam(point, source, 0xffdb73, 'gather', 220);
            this.pulse(source, 0xffda68, tile * 0.85, 0.9, 340);
            this.burst(source, 0xffd565, 10);
            this.soft(source, 0xffd45a, tile * 2.2, 350, 0.95);
            return;
        }
        if (name === 'special-row' || name === 'special-column') {
            const horizontal = name === 'special-row';
            for (const sign of [-1, 1]) {
                const side = points.filter((p) => sign * (horizontal ? p.x - source.x : p.y - source.y) > 0);
                side.sort(
                    (a, b) => Math.hypot(b.x - source.x, b.y - source.y) - Math.hypot(a.x - source.x, a.y - source.y),
                );
                if (side[0]) {
                    const distance = Math.hypot(side[0].x - source.x, side[0].y - source.y);
                    const flight = Math.max(1, (distance / tile) * board.rocketCellMs);
                    this.beam(source, side[0], 0xffa438, 'rocket', flight + 85);
                    this.launchRocket(source, side[0], tile * 0.95, flight);
                    const count = Math.min(8, Math.ceil(distance / tile));
                    for (let i = 1; i <= count; i++) {
                        const t = i / count;
                        const point = {
                            x: source.x + (side[0].x - source.x) * t,
                            y: source.y + (side[0].y - source.y) * t,
                        };
                        this.soft(point, 0xff962d, tile * 1.5, 260, 0.7, false, t * flight);
                        this.soft(point, 0x87857c, tile * 0.85, 360, 0.32, true, t * flight, 0, -22);
                    }
                }
            }
            this.pulse(source, 0xffc764, tile * 1.1, 1.1);
            this.burst(source, 0xff9734, 16, 1.2);
        } else if (name === 'special-colour-start') {
            this.pulse(source, 0xf9dcff, tile * 1.2, 0.9, 330);
            this.soft(source, 0xe7b3ff, tile * 2.2, 320, 0.75);
            throttle('makar-special-vfx', 95, () => sfx.play('common/sfx-special.wav', { volume: 0.55 }));
            return;
        } else if (name === 'special-colour-hit') {
            const point = points[0];
            if (!point) return;
            const index = Math.abs(Math.round(point.x / tile) + Math.round(point.y / tile) * 3) % rainbow.length;
            const colour = rainbow[index];
            this.beam(source, point, colour, 'rainbow', board.colourBeamMs + 35);
            this.soft(point, colour, tile * 1.35, 240, 0.8, false, board.colourBeamMs);
            this.pulse(point, colour, tile * 0.6, 0.65, 240, board.colourBeamMs);
            throttle('makar-colour-hit', 120, () => sfx.play('common/sfx-match.wav', { volume: 0.3 }));
            return;
        } else {
            const extent = Math.max(tile, ...points.map((point) => Math.hypot(point.x - source.x, point.y - source.y)));
            this.pulse(source, 0x72f8a2, extent + tile * 0.3, 1.4, 460);
            this.pulse(source, 0xffd774, extent * 0.72, 0.8, 300);
            this.burst(source, 0x8cffad, 24, 1.5);
            this.soft(source, 0xe6ffb8, tile * 3.8, 280, 1);
            this.soft(source, 0x39f47a, tile * 5.0, 440, 0.8);
            for (let i = 0; i < 10; i++) {
                const angle = (i * Math.PI * 2) / 10;
                const point = {
                    x: source.x + Math.cos(angle) * tile * 0.35,
                    y: source.y + Math.sin(angle) * tile * 0.35,
                };
                this.soft(
                    point,
                    i % 2 ? 0x507d62 : 0x9cb8a2,
                    tile * (1.1 + Math.random() * 0.6),
                    520,
                    0.55,
                    true,
                    45,
                    Math.cos(angle) * tile * 2,
                    Math.sin(angle) * tile * 2 - 18,
                );
            }
        }
        for (const point of points) {
            const distance = Math.hypot(point.x - source.x, point.y - source.y) / Math.max(1, tile);
            const delay =
                name === 'special-row' || name === 'special-column'
                    ? distance * board.rocketCellMs
                    : Math.min(130, distance * 23);
            this.pulse(point, name === 'special-blast' ? 0x7efa9e : 0xffdc83, tile * 0.48, 0.45, 250, delay);
        }
        this.shakePower = Math.max(this.shakePower, name === 'special-blast' ? 3.4 : 2.2);
        this.shakeAge = 240;
        throttle('makar-special-vfx', 95, () => sfx.play('common/sfx-special.wav', { volume: 0.55 }));
    }

    /** Update a bounded number of particles in board-space, independent of screen scale. */
    public tick(delta: number) {
        const dt = Math.max(0, Math.min(50, delta));
        if (
            !this.pulses.length &&
            !this.shards.length &&
            !this.beams.length &&
            !this.shakeAge &&
            !this.softParticles.length &&
            !this.rockets.length
        )
            return;
        this.tickSprites(dt);
        const g = this.boardFx;
        g.clear();
        this.pulses = this.pulses.filter((p) => (p.age += dt) < p.life);
        this.shards = this.shards.filter((p) => (p.age += dt) < p.life);
        this.beams = this.beams.filter((p) => (p.age += dt) < p.life);
        for (const p of this.pulses) {
            if (p.age < 0) continue;
            const t = p.age / p.life;
            const fade = (1 - t) ** 1.5;
            const radius = p.radius * (0.15 + 0.85 * (1 - (1 - t) ** 2));
            g.circle(p.x, p.y, radius * 1.15).fill({ color: p.colour, alpha: fade * 0.1 * p.strength });
            g.circle(p.x, p.y, radius * 0.7).fill({ color: p.colour, alpha: fade * 0.16 * p.strength });
            g.circle(p.x, p.y, radius).stroke({ color: p.colour, width: 2.8 * (1 - t) + 0.6, alpha: fade * 0.65 });
            if (t < 0.32) g.circle(p.x, p.y, radius * 0.38).fill({ color: 0xfff8df, alpha: (1 - t / 0.32) * 0.65 });
        }
        for (const b of this.beams) {
            const t = b.age / b.life;
            const travel = b.kind === 'rocket' ? b.life - 85 : b.kind === 'rainbow' ? b.life - 35 : b.life / 1.2;
            const progress = Math.min(1, b.age / Math.max(1, travel));
            const tail = b.kind === 'gather' ? Math.max(0, progress - 0.28) : 0;
            const x = b.origin.x + (b.target.x - b.origin.x) * progress;
            const y = b.origin.y + (b.target.y - b.origin.y) * progress;
            const sx = b.origin.x + (b.target.x - b.origin.x) * tail;
            const sy = b.origin.y + (b.target.y - b.origin.y) * tail;
            const width = b.kind === 'rocket' ? 7 : b.kind === 'rainbow' ? 3 : 2;
            const alpha = Math.min(1, (1 - t) * 1.7);
            if (b.kind === 'rainbow') {
                const dx = x - sx;
                const dy = y - sy;
                const length = Math.max(1, Math.hypot(dx, dy));
                const segments = Math.max(2, Math.min(9, Math.ceil(length / 32)));
                for (const layer of [0, 1, 2]) {
                    g.moveTo(sx, sy);
                    for (let i = 1; i <= segments; i++) {
                        const u = i / segments;
                        const wobble = Math.sin(u * 15 + t * 11 + b.target.x * 0.02) * Math.sin(u * Math.PI) * 5;
                        g.lineTo(sx + dx * u - (dy / length) * wobble, sy + dy * u + (dx / length) * wobble);
                    }
                    g.stroke({
                        color: layer === 2 ? 0xfff8dd : b.colour,
                        width: layer === 0 ? width * 3.5 : layer === 1 ? width * 1.5 : width * 0.4,
                        alpha: alpha * (layer === 0 ? 0.18 : 0.9),
                    });
                }
            } else {
                g.moveTo(sx, sy)
                    .lineTo(x, y)
                    .stroke({ color: b.colour, width: width * 2.7, alpha: alpha * 0.15 });
                g.moveTo(sx, sy)
                    .lineTo(x, y)
                    .stroke({ color: b.colour, width, alpha: alpha * 0.85 });
                g.moveTo(sx, sy)
                    .lineTo(x, y)
                    .stroke({ color: 0xfff8dd, width: width * 0.35, alpha });
            }
            g.circle(x, y, width * 1.4).fill({ color: b.colour, alpha: alpha * 0.35 });
            g.circle(x, y, width * 0.6).fill({ color: 0xfffdf1, alpha });
        }
        for (const p of this.shards) {
            const t = p.age / p.life;
            const seconds = p.age / 1000;
            const x = p.x + p.vx * seconds;
            const y = p.y + p.vy * seconds + 120 * seconds ** 2;
            const size = p.size * (1 - t * 0.7);
            const a = p.spin + t * 5;
            const dx = Math.cos(a) * size;
            const dy = Math.sin(a) * size;
            g.moveTo(x + dx, y + dy)
                .lineTo(x - dy * 0.6, y + dx * 0.6)
                .lineTo(x - dx, y - dy)
                .lineTo(x + dy * 0.6, y - dx * 0.6)
                .closePath()
                .fill({ color: p.colour, alpha: 1 - t });
        }
        this.shakeAge = Math.max(0, this.shakeAge - dt);
        const power = (this.shakePower * this.shakeAge) / 240;
        this.game.gameContainer.pivot.set(
            Math.sin(this.shakeAge * 0.11) * power,
            Math.cos(this.shakeAge * 0.15) * power * 0.55,
        );
        if (!this.shakeAge) this.shakePower = 0;
    }

    /** Auto-update every frame */
    public renderUpdate() {
        // Update children z indexes to auto organise their order according
        // to their scales, to create a sort of a "3d depth" simulation
        for (const child of this.children) {
            child.zIndex = child.scale.x;
        }
    }

    /** Fired when a piece is moved */
    public async onMove(data: Match3OnMoveData) {
        if (!data.valid) {
            sfx.play('common/sfx-incorrect.wav', { volume: 0.5 });
        } else {
            sfx.play('common/sfx-correct.wav', { volume: 0.5 });
        }
    }

    /** Fired when a piece is popped out from the grid */
    public async onPop(data: Match3OnPopData, target?: { x: number; y: number }) {
        const position = this.toLocal(data.piece.getGlobalPosition());
        const boardPoint = this.game.match3.board.getViewPositionByGridPosition(data.piece.getGridPosition());
        const colour = pieceColours[data.piece.name] ?? 0xffd66e;
        if (!data.isSpecial) {
            const strength = data.causedBySpecial ? 0.75 : 0.55;
            this.pulse(boardPoint, colour, this.game.match3.board.tileSize * 0.58, strength, 240);
            this.burst(boardPoint, colour, data.causedBySpecial ? 5 : 7);
            this.soft(
                boardPoint,
                colour,
                this.game.match3.board.tileSize * 1.1,
                175,
                data.causedBySpecial ? 0.58 : 0.42,
            );
        }

        if (!data.isSpecial && target) {
            const piece = pool.get(Match3Piece);
            piece.setup({
                name: data.piece.name,
                type: data.piece.type,
                size: this.game.match3.board.tileSize,
                interactive: false,
            });
            piece.position.copyFrom(position);
            this.addChild(piece);
            await this.playFlyToGoal(piece, this.toLocal(target));
            this.removeChild(piece);
            pool.giveBack(piece);
        }
    }

    /** Fired when a match is detected */
    public async onMatch(data: Match3OnMatchData) {
        const progress = 0.04;
        throttle('makar-match-vfx', 75, () =>
            sfx.play('common/sfx-match.wav', {
                speed: Math.min(1.35, 1 - progress + data.combo * progress),
                volume: 0.55,
            }),
        );
        if (data.combo > 1) {
            this.shakePower = Math.max(this.shakePower, Math.min(2.5, data.combo * 0.45));
            this.shakeAge = 240;
        }
    }

    /** Fly collected pieces towards the matching goal icon. */
    public async playFlyToGoal(piece: Match3Piece, target: { x: number; y: number }) {
        const { x, y } = target;
        const distance = getDistance(piece.x, piece.y, x, y);
        const duration = Math.min(0.7, distance * 0.001 + 0.2);
        gsap.killTweensOf(piece);
        gsap.killTweensOf(piece.scale);
        gsap.to(piece, { x, duration, ease: easeJumpToCauldronX });
        gsap.to(piece, { y, duration, ease: easeJumpToCauldronY });
        await gsap.to(piece.scale, {
            x: 0.35,
            y: 0.35,
            duration,
            ease: easeJumpToCauldronScale,
        });
    }

    /** Play a short explosion effect in given position */
    private async playPopExplosion(position: { x: number; y: number }) {
        const explosion = pool.get(PopExplosion);
        explosion.x = position.x;
        explosion.y = position.y;
        this.addChild(explosion);
        await explosion.play();
        this.removeChild(explosion);
        pool.giveBack(explosion);
    }

    /** Explode piece out of the board, part of the play grid explosion animation */
    private async playPieceExplosion(piece: Match3Piece) {
        const position = this.toLocal(piece.getGlobalPosition());
        const x = position.x + piece.x * 2 + randomRange(-100, 100);
        const yUp = position.y + randomRange(-100, -200);
        const yDown = yUp + 600;
        const animatedPiece = pool.get(Match3Piece);
        const duration = randomRange(0.5, 0.8);
        gsap.killTweensOf(animatedPiece);
        gsap.killTweensOf(animatedPiece.scale);
        animatedPiece.setup({
            name: piece.name,
            type: piece.type,
            size: this.game.match3.board.tileSize,
            interactive: false,
        });
        animatedPiece.position.copyFrom(position);
        animatedPiece.alpha = 1;
        this.addChild(animatedPiece);
        await waitFor(randomRange(0, 0.3));
        throttle('pieceExplosion', 100, () => sfx.play('common/sfx-incorrect.wav', { volume: 0.5 }));
        this.playPopExplosion(position);
        const upTime = duration * 0.4;
        const downTime = duration * 0.6;
        gsap.to(animatedPiece, { y: yUp, duration: upTime, ease: 'circ.out' });
        gsap.to(animatedPiece, { y: yDown, duration: downTime, ease: 'circ.in', delay: upTime });
        gsap.to(animatedPiece, { alpha: 0, duration: 0.2, ease: 'linear', delay: duration - 0.2 });
        gsap.to(animatedPiece.scale, { x: 2, y: 2, duration, ease: 'linear' });
        await gsap.to(animatedPiece, { x, duration, ease: 'linear' });
        this.removeChild(animatedPiece);
        pool.giveBack(animatedPiece);
    }

    /** Explode all pieces out of the board, when gameplay finishes */
    public async playGridExplosion() {
        earthquake(this.game.pivot, 10);
        const animPromises: Promise<void>[] = [];
        this.game.match3.board.pieces.forEach((piece) => {
            animPromises.push(this.playPieceExplosion(piece));
        });
        this.game.match3.board.piecesContainer.visible = false;
        await Promise.all(animPromises);
    }
}
