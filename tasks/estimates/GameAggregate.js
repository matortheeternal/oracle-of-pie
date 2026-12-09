import DeckScope from './DeckScope.js';
import { halfOf } from './GameTally.js';

const TWO_COLORS = 2;
const SEEN_PREFIXES = ['opening_hand_', 'drawn_'];
const DECK_PREFIX = 'deck_';
const WON = 'True';

function columnIndex(header) {
    return Object.fromEntries(header.map((name, index) => [name, index]));
}

function prefixedColumns(header, prefix) {
    const columns = [];
    for (const [index, name] of header.entries()) {
        if (!name.startsWith(prefix)) continue;
        columns.push([index, name.slice(prefix.length)]);
    }
    return columns;
}

function isPositive(count) {
    return Number.parseFloat(count) > 0;
}

function namesWithCopies(row, columns) {
    const names = [];
    for (const [index, name] of columns)
        if (isPositive(row[index])) names.push(name);
    return names;
}

export default class GameAggregate {
    constructor(header) {
        this.columns = columnIndex(header);
        this.deckColumns = prefixedColumns(header, DECK_PREFIX);
        const seen = SEEN_PREFIXES.map(prefix => prefixedColumns(header, prefix));
        this.seenColumns = seen.flat();
        this.expansion = null;
        this.all = new DeckScope();
        this.twoColor = new DeckScope();
    }

    isTwoColor(row) {
        return row[this.columns.main_colors]?.length === TWO_COLORS;
    }

    gameOf(row, turns) {
        return {
            turns,
            won: Number(row[this.columns.won] === WON),
            half: halfOf(row[this.columns.draft_id]),
            deck: namesWithCopies(row, this.deckColumns),
            seen: new Set(namesWithCopies(row, this.seenColumns))
        };
    }

    add(row) {
        const turns = Number.parseInt(row[this.columns.num_turns], 10);
        if (Number.isNaN(turns)) return;
        this.expansion ??= row[this.columns.expansion];
        const game = this.gameOf(row, turns);
        this.all.add(game);
        if (this.isTwoColor(row)) this.twoColor.add(game);
    }

    toJSON() {
        const { expansion, all, twoColor } = this;
        return { expansion, all, twoColor };
    }
}
