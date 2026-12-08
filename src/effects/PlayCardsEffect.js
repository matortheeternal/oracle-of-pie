import ObjectEffect from './ObjectEffect.js';
import { NUMBER_PATTERN } from '../values/numberWords.js';

const PLAY_VERB = '(?<verb>plays?|casts?)';
const PLURAL_VERB = /s$/;
const EXTRA_LANDS = NUMBER_PATTERN + ' additional lands?';
const PLAY_CARDS = new RegExp(
    `^(?<look>look at and )?${PLAY_VERB} (?!${EXTRA_LANDS})`, 'i'
);
const WITHOUT_PAYING = /^without paying (?:its|their) mana costs?/i;
const AS_THOUGH_FLASH = /^as though (?:it|they) had flash/i;
const ANY_TYPE = 'mana of any type (?:can be spent )?to cast [^,.]+';
const ANY_TYPE_MANA = new RegExp(`^,? and (?:you may spend )?${ANY_TYPE}`, 'i');
const SOURCE = /^from [^,.]+?(?= without paying\b| as though\b|[,.]|$)/i;
const BY_PAYING = /^by [a-z]+ing [^,.]+? rather than paying (?:its|their) mana costs?/i;
const USING_COST = 'using (?:its|their) [a-z-]+';
const USES_ALTERNATIVE_COST = new RegExp(
    `^${USING_COST} (?:costs?|abilities|ability)\\b`, 'i'
);
const ALTERNATIVE_CAST_COST = /^for (?:its|their) [a-z-]+ cost\b/i;
const CONVERTED_COST = /^converted for (?:\{[^}]+\})+/i;
const PAYS_EXTRA_COST = /^by [a-z]+ing [^,.]+? in addition to (?:paying )?[^,.]+/i;
const ADVENTURE = /^as an adventure\b/i;
const DURING_TURN = /^during your turn(?= by )/i;
const VARIABLE_COST = /^,? where X is (?:its|that spell's) mana value\b/i;
const TOP_REVEALED = /^with the top card of your library revealed\b/i;
const ANY_COST_SUBSTITUTION = /^by foraging in addition to paying their other costs\b/i;
const REVEALED_TOP = /^play with the top card of your library revealed\b/i;
const PAYMENT_OPTION = /^,? and you may spend mana from snow sources as though [^,.]+/i;
const ALTERNATE_SOURCE = new RegExp(
    '^(?:, or |or |, )from '
        + '(?:your graveyard|exile|your hand|among cards you own in exile)\\b',
    'i'
);
const LATER_TURN = /^on a later turn\b/i;
const COMBAT_ONLY = new RegExp(
    '^only (?:during combat(?: on an opponent\'s turn)?'
        + '|before combat or during combat before blockers are declared)\\b', 'i'
);
const LIBRARY_SOURCE_ALTERNATIVE = /^or the top of your library\b/i;
const PLAY_TAILS = [
    WITHOUT_PAYING, AS_THOUGH_FLASH, ANY_TYPE_MANA, SOURCE, BY_PAYING,
    USES_ALTERNATIVE_COST, ALTERNATIVE_CAST_COST, CONVERTED_COST, PAYS_EXTRA_COST,
    ADVENTURE, COMBAT_ONLY, LIBRARY_SOURCE_ALTERNATIVE, DURING_TURN, VARIABLE_COST,
    TOP_REVEALED, PAYMENT_OPTION, ALTERNATE_SOURCE, ANY_COST_SUBSTITUTION, LATER_TURN
];

export default class PlayCardsEffect extends ObjectEffect {
    static get pattern() {
        return PLAY_CARDS;
    }

    static match(scribe, str) {
        return str.match(REVEALED_TOP) ?? super.match(scribe, str);
    }

    parseArguments(match) {
        super.parseArguments(match);
        this.revealsTopCard = Boolean(!match.groups);
        this.verb = match.groups?.verb.toLowerCase().replace(PLURAL_VERB, '') ?? 'play';
        this.allowsLooking = Boolean(match.groups?.look);
        this.tails = [];
        while (this.consumeTail()) continue;
    }

    get isComplete() {
        return this.revealsTopCard || super.isComplete;
    }

    consumeTail() {
        const tail = PLAY_TAILS.find(pattern => this.consumeText(pattern));
        if (tail) this.tails.push(tail);
        return Boolean(tail) || this.consumePlayDuration();
    }

    consumePlayDuration() {
        if (this.duration) return false;
        this.duration = this.consumeDuration();
        return Boolean(this.duration);
    }

    consumeDuration() {
        return this.duration ?? super.consumeDuration();
    }

    get isFree() {
        return this.tails.includes(WITHOUT_PAYING);
    }

    get grantsFlash() {
        return this.tails.includes(AS_THOUGH_FLASH);
    }

    get allowsLands() {
        return this.verb === 'play';
    }

    get isRestrictedToCombat() {
        return this.tails.includes(COMBAT_ONLY);
    }
}
