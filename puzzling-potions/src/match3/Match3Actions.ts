import { Match3 } from './Match3';
import { Match3Piece } from './Match3Piece';
import { Match3Combo } from './Match3Combo';
import {
    Match3Position,
    match3GetPieceType,
    match3CloneGrid,
    match3SwapPieces,
    match3GetMatches,
    match3SetPieceType,
} from './Match3Utility';

/** Interface for actions configuration */
interface Match3ActionsConfig {
    freeMoves: boolean;
}

/**
 * These are the actions player can take: move pieces (swap) or tap if they are special.
 * Action effects happens instantly, and the game will deal with whatever state the grid ends up with.
 */
export class Match3Actions {
    /** The match3 instance */
    public match3: Match3;

    /** Free all moves, meaning that they will always be valid regardles of matching results */
    public freeMoves = false;
    private busy = false;
    public onExtraMoves?: () => void;
    public onToolTarget?: (from: Match3Position, to?: Match3Position) => boolean;

    public canUseTool() {
        return this.match3.isPlaying() && !this.busy && !this.match3.process.isProcessing();
    }

    /** Use a tool without emitting the move-spending event. */
    public async useTool(kind: number, from: Match3Position, to?: Match3Position): Promise<boolean> {
        if (!this.canUseTool()) return false;
        const board = this.match3.board;
        const epoch = board.getAnimationEpoch();
        if (!Number.isInteger(kind) || kind < 0 || kind > 7) return false;
        const first = board.getPieceByPosition(from);
        const targeted = kind <= 3 || kind === 6;
        if (targeted && (!first || first.isLocked())) return false;
        const second = to ? board.getPieceByPosition(to) : null;
        if (
            kind === 3 &&
            (!first ||
                !to ||
                !second ||
                second.isLocked() ||
                Math.abs(from.row - to.row) + Math.abs(from.column - to.column) !== 1 ||
                this.match3.special.isSpecial(first.type) ||
                this.match3.special.isSpecial(second.type))
        )
            return false;
        if (kind === 6 && (!first || !board.commonTypes.includes(first.type))) return false;
        this.busy = true;
        try {
            if (kind === 3 && first && second) {
                await this.swapPieces(first, second, true);
            } else if (kind === 4) {
                if (!this.onExtraMoves) return false;
                this.onExtraMoves();
            } else if (kind === 5) {
                const pieces = board.pieces.filter((p) => board.commonTypes.includes(p.type));
                if (pieces.length < 2) return false;
                const positions = pieces.map((p) => p.getGridPosition());
                const shuffled = [...pieces];
                let valid = false;
                for (let attempt = 0; attempt < 200 && !valid; attempt++) {
                    for (let i = shuffled.length - 1; i > 0; i--) {
                        const j = Math.floor(Math.random() * (i + 1));
                        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
                    }
                    const temp = match3CloneGrid(board.grid);
                    positions.forEach((p, i) => match3SetPieceType(temp, p, shuffled[i].type));
                    if (match3GetMatches(temp, undefined, 3, board.commonTypes).length) continue;
                    valid = board.pieces.some((p) => this.match3.special.isSpecial(p.type));
                    for (const p of positions) {
                        if (valid) break;
                        for (const q of [
                            { row: p.row + 1, column: p.column },
                            { row: p.row, column: p.column + 1 },
                        ]) {
                            if (!board.commonTypes.includes(match3GetPieceType(temp, q))) continue;
                            match3SwapPieces(temp, p, q);
                            if (match3GetMatches(temp, [p, q], 3, board.commonTypes).length) valid = true;
                            match3SwapPieces(temp, p, q);
                        }
                    }
                }
                if (!valid) return false;
                positions.forEach((p, i) => {
                    const piece = shuffled[i];
                    match3SetPieceType(board.grid, p, piece.type);
                    piece.row = p.row;
                    piece.column = p.column;
                });
                await Promise.all(
                    shuffled.map((piece) => {
                        const p = board.getViewPositionByGridPosition(piece.getGridPosition());
                        return piece.animateSwap(p.x, p.y);
                    }),
                );
            } else if (kind === 6) {
                const bomb = this.match3.special.specialTypes.find((t) => board.typesMap[t] === 'special-blast');
                if (!bomb) return false;
                await board.spawnPiece(from, bomb);
            } else {
                const positions =
                    kind === 7
                        ? board.pieces
                              .filter((p) => board.getTypeByPosition(p.getGridPosition()))
                              .sort(
                                  (a, b) =>
                                      (board.targetPriority?.(b.type) ?? 0) - (board.targetPriority?.(a.type) ?? 0),
                              )
                              .slice(0, 5)
                              .map((p) => p.getGridPosition())
                        : board.pieces
                              .filter((p) =>
                                  kind === 0 ? p === first : kind === 1 ? p.row === from.row : p.column === from.column,
                              )
                              .map((p) => p.getGridPosition());
                if (!positions.length) return false;
                await board.popPieces(positions, true);
            }
            if (epoch !== board.getAnimationEpoch()) return false;
            this.match3.process.start();
            return true;
        } finally {
            this.busy = false;
        }
    }

    constructor(match3: Match3) {
        this.match3 = match3;
    }

    /**
     * Set up actions with given configuration
     * @param config Actions config params
     */
    public setup(config: Match3ActionsConfig) {
        this.freeMoves = config.freeMoves;
        this.busy = false;
    }

    /**
     * Basic move action that swap two pieces in the grid. Can be disallowed and reverted if
     * the move does not involve special pieces neither create any new matches, unless free moves
     * is enabled.
     * @param from The origin grid position of the move
     * @param to The destination grid position of the move
     */
    public async actionMove(from: Match3Position, to: Match3Position) {
        if (!this.match3.isPlaying() || this.busy || this.match3.process.isProcessing()) return;

        if (this.onToolTarget?.(from, to)) return;

        // Check if there are pieces on each of the 2 positions, and if they are not locked
        const pieceA = this.match3.board.getPieceByPosition(from);
        const pieceB = this.match3.board.getPieceByPosition(to);
        if (!pieceA || !pieceB || pieceA.isLocked() || pieceB.isLocked()) return;

        // Check the grid types currently involved in the move
        const typeA = this.match3.board.getTypeByPosition(from);
        const typeB = this.match3.board.getTypeByPosition(to);
        if (!typeA || !typeB) return;

        if (Math.abs(from.row - to.row) + Math.abs(from.column - to.column) !== 1) return;

        // Execute the pieces swap - might be reverted if invalid
        console.log('[Match3] ACTION! Move:', from, 'to:', to);
        this.busy = true;
        try {
            await this.swapPieces(pieceA, pieceB);
            this.match3.process.start();
        } finally {
            this.busy = false;
        }
    }

    /**
     * Tap action only allowed for special pieces, triggering their effects in place
     * @param position The grid position of the action
     */
    public async actionTap(position: Match3Position) {
        if (!this.match3.isPlaying() || this.busy || this.match3.process.isProcessing()) return;

        if (this.onToolTarget?.(position)) return;

        // Check the piece and type in the touched grid position
        const piece = this.match3.board.getPieceByPosition(position);
        const type = this.match3.board.getTypeByPosition(position);
        if (!piece || !this.match3.special.isSpecial(type) || piece.isLocked()) return;

        // Execute the tap action, popping the piece out which will trigger its special effects
        console.log('[Match3] ACTION! Tap:', position);
        this.busy = true;
        try {
            this.match3.onMove?.({ from: position, to: position, valid: true });
            await this.match3.board.popPiece(piece);
            this.match3.process.start();
        } finally {
            this.busy = false;
        }
    }

    /** Check if a move from origin to destination is valid */
    private validateMove(from: Match3Position, to: Match3Position) {
        // If free moves is on, all moves are valid
        if (this.freeMoves) return true;

        const type = match3GetPieceType(this.match3.board.grid, from);
        const specialFrom = this.match3.special.isSpecial(type);
        const specialTo = this.match3.special.isSpecial(match3GetPieceType(this.match3.board.grid, to));

        // Always allow move that either or both are special pieces
        if (specialFrom || specialTo) return true;

        // Clone current grid so we can manipulate it safely
        const tempGrid = match3CloneGrid(this.match3.board.grid);

        // Swap pieces in the temporary cloned grid
        match3SwapPieces(tempGrid, from, to);

        // Get all matches created by this move in the temporary grid
        const newMatches = match3GetMatches(tempGrid, [from, to], 3, this.match3.board.commonTypes);

        // Only validate moves that creates new matches
        return newMatches.length >= 1;
    }

    /** Attempt to swap two pieces positions in the board, and revert the movement if disallowed */
    private async swapPieces(pieceA: Match3Piece, pieceB: Match3Piece, tool = false) {
        const board = this.match3.board;
        const epoch = board.getAnimationEpoch();
        // Get grid positions from pieces
        const positionA = pieceA.getGridPosition();
        const positionB = pieceB.getGridPosition();
        console.log('[Match3] Swap', positionA, positionB);

        // Find out view positions based on grid positions
        const viewPositionA = this.match3.board.getViewPositionByGridPosition(positionA);
        const viewPositionB = this.match3.board.getViewPositionByGridPosition(positionB);

        // Validate move if that creates any matches or if free moves is enabled
        const valid = tool || this.validateMove(positionA, positionB);

        // Fire the callback, even if the move is invalid
        if (!tool)
            this.match3.onMove?.({
                from: positionA,
                to: positionB,
                valid,
            });

        if (valid) {
            // If move is valid, swap types in the grid and update view coordinates
            match3SwapPieces(this.match3.board.grid, positionA, positionB);
            this.match3.special.preferredPositions = [positionB, positionA];
            pieceA.row = positionB.row;
            pieceA.column = positionB.column;
            pieceB.row = positionA.row;
            pieceB.column = positionA.column;
        }

        // Animate pieces to their new positions
        this.match3.board.bringToFront(pieceA);
        await Promise.all([
            pieceA.animateSwap(viewPositionB.x, viewPositionB.y),
            pieceB.animateSwap(viewPositionA.x, viewPositionA.y),
        ]);

        if (epoch !== board.getAnimationEpoch()) return;
        if (!valid) {
            // Revert pieces to their original position if move is not valid
            const viewPositionA = this.match3.board.getViewPositionByGridPosition(positionA);
            const viewPositionB = this.match3.board.getViewPositionByGridPosition(positionB);
            this.match3.board.bringToFront(pieceB);
            await Promise.all([
                pieceA.animateSwap(viewPositionA.x, viewPositionA.y),
                pieceB.animateSwap(viewPositionB.x, viewPositionB.y),
            ]);
        } else if (!tool && this.match3.special.isSpecial(pieceA.type) && this.match3.special.isSpecial(pieceB.type)) {
            const a = pieceA.type,
                b = pieceB.type;
            // Both cells are reserved before awaiting, so neither fires alone.
            await Promise.all([board.popPiece(positionA, true, true), board.popPiece(positionB, true, true)]);
            if (epoch === board.getAnimationEpoch()) await new Match3Combo(this.match3).trigger(a, b, positionB);
        } else if (this.match3.special.isSpecial(match3GetPieceType(this.match3.board.grid, positionA))) {
            // Pop piece A if is special
            await this.match3.board.popPiece(positionA);
        } else if (this.match3.special.isSpecial(match3GetPieceType(this.match3.board.grid, positionB))) {
            // Pop piece B if is special
            await this.match3.board.popPiece(positionB);
        }
    }
}
