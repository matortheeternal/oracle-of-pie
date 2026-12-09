import EstimateMetric from './EstimateMetric.js';

const MIN_GAMES_IN_HAND = 500;
const PERCENT = 100;
const COLOR_FEATURE = 'color:';

export default class WinRateMetric extends EstimateMetric {
    static get key() {
        return 'winRate';
    }

    get minGames() {
        return MIN_GAMES_IN_HAND;
    }

    tallyOf(card) {
        return card.seen;
    }

    measure(tally) {
        return PERCENT * tally.wins / tally.games;
    }

    usesFeature(feature) {
        return super.usesFeature(feature) && !feature.startsWith(COLOR_FEATURE);
    }
}
