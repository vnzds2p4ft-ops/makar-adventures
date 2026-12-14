/** Only confirmed, unique campaign victories unlock puzzle pieces. */
const key = 'makar.adventures.atlantis-01.cleared.v1';

export function clearedAtlantisLevels(): number[] {
    try {
        const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
        if (!Array.isArray(value)) return [];
        return [...new Set(value.filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= 30))];
    } catch {
        return [];
    }
}

/** Call from the real campaign after a confirmed win, with the chapter-relative level number. */
export function recordAtlantisVictory(level: number): number[] {
    const cleared = clearedAtlantisLevels();
    if (Number.isInteger(level) && level >= 1 && level <= 30 && !cleared.includes(level)) {
        cleared.push(level);
        try {
            localStorage.setItem(key, JSON.stringify(cleared));
        } catch {
            console.warn('Atlantis progress could not be saved');
        }
    }
    return cleared;
}

export function unlockedAtlantisPieces(order: readonly number[], cleared: readonly number[]): number[] {
    const count = new Set(cleared.filter((n) => Number.isInteger(n) && n >= 1 && n <= 30)).size;
    return order.slice(0, Math.min(25, count));
}
