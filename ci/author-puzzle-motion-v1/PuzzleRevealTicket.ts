/** Presentation-only receipt for this session. Never grants or saves progression. */
let pending: { before:number; after:number; level:number } | undefined;
export function notePuzzleWin(before:number, after:number, level:number) {
    // Only an actual first win in Atlantis creates a ticket. The adapter
    // separately checks if that win reveals a new piece (25 across 30 levels).
    if(Number.isInteger(level)&&level>=1&&level<=30&&Number.isInteger(before)
        &&after===before+1&&before>=0&&after<=30) pending={before,after,level};
}
export function consumePuzzleWin(completed:number) {
    const receipt=pending;
    pending=undefined;
    return receipt?.after===completed ? receipt : undefined;
}
