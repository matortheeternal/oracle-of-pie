import { NotImplementedError } from '../../../src/core/customErrors.js';

const MIN_DECK_GAMES = 1500;
const HALVES = [0, 1];
const CANON_VALUE_FEATURE = 'value:';

function mean(values) {
    return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export default class EstimateMetric {
    static get key() {
        throw new NotImplementedError('key');
    }

    get key() {
        return this.constructor.key;
    }

    get minGames() {
        return 0;
    }

    tallyOf() {
        throw new NotImplementedError('tallyOf');
    }

    measure() {
        throw new NotImplementedError('measure');
    }

    usesFeature(feature) {
        return !feature.startsWith(CANON_VALUE_FEATURE);
    }

    get trainer() {
        return 'linear';
    }

    isEligible(card) {
        const enoughDecks = card.deck.games >= MIN_DECK_GAMES;
        return enoughDecks && this.tallyOf(card).games >= this.minGames;
    }

    baseline(scope, tallies, pick) {
        return mean(tallies.map(tally => this.measure(pick(tally))));
    }

    labelOf(set, name, tally, baselines) {
        const target = this.measure(tally) - baselines.full;
        const halves = HALVES.map(half =>
            this.measure(tally.halves[half]) - baselines.halves[half]);
        return { set, name, target, halves };
    }

    labels(aggregate) {
        const { all } = aggregate;
        const cards = Object.entries(all.cards);
        const eligible = cards.filter(([, card]) => this.isEligible(card));
        const tallies = eligible.map(([, card]) => this.tallyOf(card));
        const baselines = {
            full: this.baseline(all, tallies, tally => tally),
            halves: HALVES.map(half =>
                this.baseline(all, tallies, tally => tally.halves[half]))
        };
        return eligible.map(([name, card]) =>
            this.labelOf(aggregate.expansion, name, this.tallyOf(card), baselines));
    }
}
