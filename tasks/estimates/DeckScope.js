import { addGame, newTally } from './GameTally.js';

function newCardTally() {
    return { deck: newTally(), seen: newTally() };
}

export default class DeckScope {
    constructor() {
        this.total = newTally();
        this.cards = {};
    }

    add(game) {
        addGame(this.total, game);
        for (const name of game.deck) {
            const card = this.cards[name] ??= newCardTally();
            addGame(card.deck, game);
            if (game.seen.has(name)) addGame(card.seen, game);
        }
    }
}
