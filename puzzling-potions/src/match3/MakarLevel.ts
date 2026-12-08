/** Temporary first level, independent of the display and animation engine. */
export const firstLevel = {
    moves: 30,
    goals: [
        { name: 'piece-dragon', count: 18 },
        { name: 'piece-frog', count: 18 },
    ],
};

export class MakarLevel {
    public moves = firstLevel.moves;
    public remaining = firstLevel.goals.map((goal) => goal.count);

    public reset() {
        this.moves = firstLevel.moves;
        this.remaining = firstLevel.goals.map((goal) => goal.count);
    }

    public spendMove(valid: boolean) {
        if (valid && this.moves > 0) this.moves -= 1;
    }

    /** Returns the goal index only when a collected piece contributes to a goal. */
    public collect(name: string) {
        const index = firstLevel.goals.findIndex((goal) => goal.name === name);
        if (index < 0 || this.remaining[index] <= 0) return -1;
        this.remaining[index] -= 1;
        return index;
    }

    /** Call only after the final cascade of a move. Victory takes precedence. */
    public outcome(): 'win' | 'loss' | 'playing' {
        if (this.remaining.every((count) => count === 0)) return 'win';
        if (this.moves === 0) return 'loss';
        return 'playing';
    }
}
