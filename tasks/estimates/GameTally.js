const HALVES = 2;

export function halfOf(draftId) {
    return draftId.charCodeAt(draftId.length - 1) % HALVES;
}

function newCounts() {
    return { games: 0, turns: 0, wins: 0 };
}

export function newTally() {
    return { ...newCounts(), halves: Array.from({ length: HALVES }, newCounts) };
}

export function addGame(tally, game) {
    for (const counts of [tally, tally.halves[game.half]]) {
        counts.games++;
        counts.turns += game.turns;
        counts.wins += game.won;
    }
}
