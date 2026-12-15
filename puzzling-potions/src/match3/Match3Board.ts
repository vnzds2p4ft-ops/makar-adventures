import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { pool } from '../utils/pool';
import { waitFor } from '../utils/asyncUtils';
import { Match3 } from './Match3';
import { Match3Config, match3GetBlocks } from './Match3Config';
import { Match3Piece } from './Match3Piece';
import {
    Match3Position,
    match3SetPieceType,
    match3GetPieceType,
    match3CreateGrid,
    match3ForEach,
    Match3Grid,
    Match3Type,
} from './Match3Utility';

/**
 * Holds the grid state and control its visual representation, creating and removing pieces accordingly.
 * As a convention for this game, 'grid' is usually referring to the match3 state (array of types),
 * and 'board' is its visual representation with sprites.
 */
export class Match3Board {
    /** The Match3 instance */
    public match3: Match3;
    /** The grid state, with only numbers */
    public grid: Match3Grid = [];
    /** All piece sprites currently being used in the grid */
    public pieces: Match3Piece[] = [];
    /** Mask all pieces inside board dimensions */
    public piecesMask: Graphics;
    /** A container for the pieces sprites */
    public piecesContainer: Container;
    /** Number of rows in the boaard */
    public rows = 0;
    /** Number of columns in the boaard */
    public columns = 0;
    /** The size (width & height) of each board slot */
    public tileSize = 0;
    /** Optional visual-only notification with actual affected cells. */
    public onSpecialVisual?: (
        name: string,
        origin: Match3Position,
        targets: Match3Position[],
        spawning: boolean,
    ) => void;

    public specialVisual(name: string, origin: Match3Position, targets: Match3Position[], spawning = false) {
        this.onSpecialVisual?.(name, origin, targets, spawning);
    }
    /** Shared animation timing, in milliseconds. */
    public readonly rocketCellMs = 90;
    public readonly colourBeamMs = 150;
    private animationEpoch = 0;
    private animationPaused = false;

    public getAnimationEpoch() {
        return this.animationEpoch;
    }

    /** Wait in gameplay time, not while a pause popup is open. */
    public async waitForSpecial(ms: number, epoch: number): Promise<boolean> {
        let remaining = ms;
        let last = performance.now();
        while (this.animationEpoch === epoch && (remaining > 0 || this.animationPaused)) {
            await waitFor(0.016);
            const now = performance.now();
            if (!this.animationPaused) remaining -= Math.min(50, now - last);
            last = now;
        }
        return this.animationEpoch === epoch;
    }

    /** Fly the original snitch art with independently flapping wings; no grid mutation. */
    public async flySnitch(
        name: string,
        from: Match3Position,
        to: Match3Position,
        epoch: number,
        carry?: string,
    ): Promise<boolean> {
        if (epoch !== this.animationEpoch) return false;
        const a = this.getViewPositionByGridPosition(from);
        const b = this.getViewPositionByGridPosition(to);
        const flight = new Container();
        flight.eventMode = 'none';
        const size = this.tileSize * 1.25;
        const unit = size / 256;
        const left = new Container();
        const right = new Container();
        const body = new Sprite(Texture.from(name + '-body'));
        body.anchor.set(0.5);
        body.width = body.height = size;
        const wing = (side: string, pivot: number, group: Container) => {
            const sprite = new Sprite(Texture.from(name + '-' + side));
            sprite.anchor.set(pivot / 256, 0.5);
            sprite.width = sprite.height = size;
            group.x = (pivot - 128) * unit;
            group.addChild(sprite);
        };
        wing('left', 76, left);
        wing('right', 180, right);
        flight.addChild(left, right, body);
        if (carry) {
            const cargo = new Sprite(Texture.from(carry));
            cargo.anchor.set(0.5);
            cargo.width = cargo.height = this.tileSize * 0.48;
            cargo.y = size * 0.36;
            flight.addChild(cargo);
        }
        flight.position.set(a.x, a.y);
        this.match3.addChild(flight);
        const duration = Math.max(350, Math.min(720, Math.hypot(b.x - a.x, b.y - a.y) * 2));
        let elapsed = 0;
        let last = performance.now();
        try {
            while (elapsed < duration && epoch === this.animationEpoch) {
                const t = Math.min(1, elapsed / duration);
                const flap = Math.sin(elapsed * 0.055);
                flight.position.set(
                    a.x + (b.x - a.x) * t,
                    a.y + (b.y - a.y) * t - Math.sin(Math.PI * t) * this.tileSize * 0.65,
                );
                left.rotation = flap * 0.42;
                right.rotation = -flap * 0.42;
                left.scale.x = right.scale.x = 0.83 + 0.17 * Math.cos(elapsed * 0.055);
                await waitFor(0.016);
                const now = performance.now();
                if (!this.animationPaused) elapsed += Math.min(40, now - last);
                last = now;
            }
            if (epoch !== this.animationEpoch) return false;
            flight.position.set(b.x, b.y);
            return await this.waitForSpecial(20, epoch);
        } finally {
            flight.parent?.removeChild(flight);
            flight.destroy({ children: true });
        }
    }

    /** Launch both directions at a common speed and pop cells on impact. */
    public async popRocketWave(origin: Match3Position, positions: Match3Position[]) {
        const epoch = this.animationEpoch;
        await Promise.all(
            positions.map(async (position) => {
                const distance = Math.abs(position.row - origin.row) + Math.abs(position.column - origin.column);
                if (distance === 0) return;
                if (await this.waitForSpecial(distance * this.rocketCellMs, epoch)) {
                    await this.popPiece(position, true);
                }
            }),
        );
    }

    /** List of common types available for the game */
    public commonTypes: Match3Type[] = [];
    /** Level supplies a priority for useful targets. */
    public targetPriority?: (type: Match3Type) => number;
    /** Map piece types to piece names */
    public typesMap!: Record<number, string>;

    constructor(match3: Match3) {
        this.match3 = match3;

        this.piecesContainer = new Container();
        this.match3.addChild(this.piecesContainer);

        this.piecesMask = new Graphics().rect(-2, -2, 4, 4).fill({ color: 0xff0000, alpha: 0.5 });
        this.match3.addChild(this.piecesMask);
        this.piecesContainer.mask = this.piecesMask;
    }

    /**
     * Setup the initial grid state and fill up the view with pieces
     * @param config Match3 config params
     */
    public setup(config: Match3Config) {
        this.rows = config.rows;
        this.columns = config.columns;
        this.tileSize = config.tileSize;
        this.piecesMask.width = this.getWidth();
        this.piecesMask.height = this.getHeight();
        this.piecesContainer.visible = true;

        // The list of blocks (including specials) that will be used in the game
        const blocks = match3GetBlocks(config.mode);

        this.typesMap = {};
        this.commonTypes.length = 0;

        // Organise types and set up special handlers
        // Piece types will be defined according to their positions in the string array of blocks
        // Example: If 'piece-dragon' is the 2nd in the blocks list (blocks[1]), its type will be 2
        for (let i = 0; i < blocks.length; i++) {
            const name = blocks[i];
            const type = i + 1;
            // Add a special handler the block refers to a special piece, otherwise make it a common type
            if (this.match3.special.isSpecialAvailable(name)) {
                this.match3.special.addSpecialHandler(name, type);
            } else {
                this.commonTypes.push(type);
            }
            this.typesMap[type] = name;
        }

        // Create the initial grid state
        this.grid = match3CreateGrid(this.rows, this.columns, this.commonTypes);

        // Fill up the visual board with piece sprites
        match3ForEach(this.grid, (gridPosition: Match3Position, type: Match3Type) => {
            this.createPiece(gridPosition, type);
        });
    }

    /**
     * Dispose all pieces and clean up the board
     */
    public reset() {
        this.animationEpoch += 1;
        this.animationPaused = false;
        let i = this.pieces.length;
        while (i--) {
            const piece = this.pieces[i];
            this.disposePiece(piece);
        }
        this.pieces.length = 0;
    }

    /**
     * Create a new piece in an specific grid position
     * @param position The grid position where the new piece will be attached
     * @param type The type of the nre piece
     */
    public createPiece(position: Match3Position, pieceType: Match3Type) {
        const name = this.typesMap[pieceType];
        const piece = pool.get(Match3Piece);
        const viewPosition = this.getViewPositionByGridPosition(position);
        piece.onMove = (from, to) => this.match3.actions.actionMove(from, to);
        piece.onTap = (position) => this.match3.actions.actionTap(position);
        piece.setup({
            name,
            type: pieceType,
            size: this.match3.config.tileSize,
            interactive: true,
            highlight: this.match3.special.isSpecial(pieceType),
        });
        piece.row = position.row;
        piece.column = position.column;
        piece.x = viewPosition.x;
        piece.y = viewPosition.y;
        this.pieces.push(piece);
        this.piecesContainer.addChild(piece);
        return piece;
    }

    /**
     * Dispose a piece, remving it from the board
     * @param piece Piece to be removed
     */
    public disposePiece(piece: Match3Piece) {
        if (this.pieces.includes(piece)) {
            this.pieces.splice(this.pieces.indexOf(piece), 1);
        }
        if (piece.parent) {
            piece.parent.removeChild(piece);
        }
        piece.cancelAnimations();
        pool.giveBack(piece);
    }

    /**
     * Spawn a new piece in the board, removing the piece in the same place, if there are any
     * @param position The position where the piece should be spawned
     * @param pieceType The type of the piece to be spawned
     */
    public async spawnPiece(position: Match3Position, pieceType: Match3Type) {
        const oldPiece = this.getPieceByPosition(position);
        if (oldPiece) this.disposePiece(oldPiece);
        match3SetPieceType(this.grid, position, pieceType);
        if (!pieceType) return;
        const piece = this.createPiece(position, pieceType);
        await piece.animateSpawn();
    }

    /**
     * Pop a piece out of the board, triggering its effects if it is a special piece
     * @param position The grid position of the piece to be popped out
     * @param causedBySpecial If the pop was caused by special effect
     */
    public async popPiece(position: Match3Position, causedBySpecial = false, suppressSpecial = false) {
        const piece = this.getPieceByPosition(position);
        const type = match3GetPieceType(this.grid, position);
        if (!type || !piece) return;
        const isSpecial = this.match3.special.isSpecial(type);
        const combo = this.match3.process.getProcessRound();

        // Reserve the cell synchronously, so overlapping chains cannot trigger the same bonus twice.
        const epoch = this.animationEpoch;
        match3SetPieceType(this.grid, position, 0);
        const keepSource =
            isSpecial &&
            ['special-colour', 'special-super-colour', 'special-snitch-green', 'special-snitch-gold'].includes(
                piece.name,
            );
        if (isSpecial) {
            this.bringToFront(piece);
            await piece.animateCharge();
            if (epoch !== this.animationEpoch) return;
        }
        const popData = { piece, type, combo, isSpecial, causedBySpecial };
        this.match3.stats.registerPop(popData);
        this.match3.onPop?.(popData);

        // The disco ball remains visible while all its individual beams are fired.
        if (keepSource && !suppressSpecial) {
            await this.match3.special.trigger(type, position);
            if (epoch !== this.animationEpoch) return;
        }
        if (isSpecial && !keepSource && !suppressSpecial) {
            // Launch at the very start of the final pop, rather than after the source disappears.
            await Promise.all([piece.animatePop(), this.match3.special.trigger(type, position)]);
        } else {
            await piece.animatePop();
        }
        if (epoch !== this.animationEpoch) return;
        this.disposePiece(piece);
    }

    /**
     * Pop a list of pieces all together
     * @param positions List of positions to be popped out
     * @param causedBySpecial If this was caused by special effects
     */
    public async popPieces(positions: Match3Position[], causedBySpecial = false) {
        const animPromises = [];
        for (const position of positions) {
            animPromises.push(this.popPiece(position, causedBySpecial));
        }
        await Promise.all(animPromises);
    }

    /**
     * Find a piece sprite by grid position
     * @param position The grid position to look for
     * @returns
     */
    public getPieceByPosition(position: Match3Position) {
        for (const piece of this.pieces) {
            if (piece.row === position.row && piece.column === position.column) {
                return piece;
            }
        }
        return null;
    }

    /**
     * Conver grid position (row & column) to view position (x & y)
     * @param position The grid position to be converted
     * @returns The equivalet x & y position in the board
     */
    public getViewPositionByGridPosition(position: Match3Position) {
        const offsetX = ((this.columns - 1) * this.tileSize) / 2;
        const offsetY = ((this.rows - 1) * this.tileSize) / 2;
        const x = position.column * this.tileSize - offsetX;
        const y = position.row * this.tileSize - offsetY;
        return { x, y };
    }

    /**
     * Find out the piece type in a grid position
     * @param position
     * @returns The type of the piece
     */
    public getTypeByPosition(position: Match3Position) {
        return match3GetPieceType(this.grid, position);
    }

    /** Get the visual width of the board */
    public getWidth() {
        return this.tileSize * this.columns;
    }

    /** Get the visual height of the board */
    public getHeight() {
        return this.tileSize * this.rows;
    }

    /** Pause all pieces animations */
    public pause() {
        this.animationPaused = true;
        for (const piece of this.pieces) piece.pause();
    }

    /** Resule all pieces animations */
    public resume() {
        this.animationPaused = false;
        for (const piece of this.pieces) piece.resume();
    }

    /** Bring a piece in front of all others */
    public bringToFront(piece: Match3Piece) {
        this.piecesContainer.addChild(piece);
    }
}
