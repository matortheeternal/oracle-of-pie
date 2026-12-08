import Effect from './Effect.js';
import Amount from '../values/Amount.js';
import {
    scalesAmountWithManaValue, usesCreatureCount
} from '../values/quantityDependencies.js';

const DRAW = /^draws? /i;
const BURST_COUNT = 3;
const FOR_EACH = /\bfor each\b/i;
const CARD_QUANTITY = ' for each (?:[^,.]|, (?=non))+'
    + '| (?:plus|minus) (?!an additional)\\w+';
const CARDS = new RegExp(`^(?:additional )?cards?\\b(?:${CARD_QUANTITY})?`, 'i');
const DRAW_SOURCE_REPLACEMENT = /^from (?:the [^,.]+?) rather than (?:the [^,.]+)\b/i;
const CARDS_EQUAL = /^cards equal to [^,.]+/i;
const ADDITIONAL_CARD = /^(?:another|an additional) card\b/i;
const EXTRA_PER_CAST = new RegExp(
    '^(?:,? ?plus an additional card )?for each time they\'ve cast a commander'
        + ' from the command zone this game\\b', 'i'
);
const DURING_STEP = /^during each opponent's draw step\b/i;

export default class DrawEffect extends Effect {
    get isPlayerAction() {
        return true;
    }

    static get pattern() {
        return DRAW;
    }

    parseArguments(match) {
        this.amount = this.consume([Amount]);
        this.cards = this.consumeText(CARDS_EQUAL)
            ?? this.consumeText(CARDS) ?? this.consumeText(ADDITIONAL_CARD);
        this.isAdditionalCard = ADDITIONAL_CARD.test(this.cards?.[0] ?? '');
        this.scalesWithCommanderCasts = Boolean(this.consumeText(EXTRA_PER_CAST));
        this.changesDrawSource = Boolean(
            this.cards && this.consumeText(DRAW_SOURCE_REPLACEMENT)
        );
        this.drawStep = this.consumeText(DURING_STEP)?.[0].toLowerCase() ?? null;
    }

    get drawsCards() {
        return !this.changesDrawSource;
    }

    get usesManaValue() {
        return scalesAmountWithManaValue(this.cards);
    }

    get usesCreatureCount() {
        return usesCreatureCount(this.cards);
    }

    get parts() {
        return [this.amount].filter(Boolean);
    }

    get count() {
        if (this.scalesWithCommanderCasts) return null;
        if (this.isAdditionalCard) return 1;
        if (FOR_EACH.test(this.cards ?? '')) return null;
        return typeof this.amount?.value === 'number' ? this.amount.value : null;
    }

    get cardsGained() {
        return this.count;
    }

    get isSingleCard() {
        return this.count === 1;
    }

    get isVariable() {
        if (!this.isComplete || this.amount?.isPrevious) return false;
        return this.count === null;
    }

    get isBurst() {
        return this.isVariable || this.count >= BURST_COUNT;
    }

    get isComplete() {
        return Boolean(this.cards);
    }
}
