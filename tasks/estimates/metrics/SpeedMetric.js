import EstimateMetric from './EstimateMetric.js';

export default class SpeedMetric extends EstimateMetric {
    static get key() {
        return 'speed';
    }

    tallyOf(card) {
        return card.deck;
    }

    measure(tally) {
        return tally.turns / tally.games;
    }

    baseline(scope, tallies, pick) {
        return this.measure(pick(scope.total));
    }
}
