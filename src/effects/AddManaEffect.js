import Effect from './Effect.js';
import { NUMBER_PATTERN, numberValue } from '../values/numberWords.js';
import {
    usesCreatureCount, usesOpposingArtifactCount
} from '../values/quantityDependencies.js';

const SYMBOLS = '(?:\\{[^}]+\\})+';
const LIST = `${SYMBOLS}(?:,? (?:or |and |and/or )?${SYMBOLS})*`;
const MANA_KIND_ALTERNATIVES = [
    'of any (?:one )?(?:color|type)(?: in your commander\'s color identity)?',
    `in any combination of ${LIST}`,
    'in any combination of [^,.]+',
    'of the chosen color',
    'of any of the exiled card\'s colors'
];
const MANA_ALTERNATIVES = [
    '(?:\\{[^}]+\\})+ or one mana of the chosen color',
    LIST,
    `(?:[a-z]+|\\d+|X) mana (?:${MANA_KIND_ALTERNATIVES.join('|')})`,
    '[^,.]*\\bmana\\b(?! value)[^,.]*',
    '[^,.]*?\\{[^}]+\\}[^,.]*'
];
const MANA = new RegExp(`^(?:${MANA_ALTERNATIVES.join('|')})`, 'i');
const ADD = new RegExp(`^adds? (?=${MANA.source.slice(1)})`, 'i');
const MANA_TAIL = /^(for each (?:[^,.]|, (?=non))+|instead)/i;
const PRODUCED_BY = /^that ([^,.]+?) (?:could produce|produced)\b/i;
const CHOSEN_COLORS = /^among (?<sources>legendary [^,.]+)\b/i;
const PLAYER_CHOICE = /^they choose\b/i;
const COUNTED_MANA = new RegExp(`^(${NUMBER_PATTERN}) mana\\b`, 'i');
const FIRST_SYMBOLS = /^(?:\{[^}]+\})+/;
const SYMBOL = /\{[^}]+\}/g;
const OTHER_COLOR = new RegExp(
    `^and (?<amount>${NUMBER_PATTERN}) mana of any other color\\b`, 'i'
);

export default class AddManaEffect extends Effect {
    static get pattern() {
        return ADD;
    }

    parseArguments(match) {
        this.mana = this.consumeText(MANA)?.[0] ?? null;
        this.producedBy = this.consumeText(PRODUCED_BY)?.[1] ?? null;
        this.chosenColorsFrom = this.consumeText(CHOSEN_COLORS)?.groups.sources ?? null;
        this.recipientChoosesColor = Boolean(this.consumeText(PLAYER_CHOICE));
        const extra = this.consumeText(OTHER_COLOR)?.groups.amount;
        this.additionalManaOfAnotherColor = extra ? numberValue(extra) : null;
        this.scaling = this.consumeText(MANA_TAIL)?.[0] ?? null;
    }

    get isComplete() {
        return Boolean(this.mana);
    }

    get amount() {
        const counted = this.mana?.match(COUNTED_MANA)?.[1];
        if (counted) return numberValue(counted);
        const symbols = this.mana?.match(FIRST_SYMBOLS)?.[0] ?? '';
        return symbols.match(SYMBOL)?.length ?? 0;
    }

    get usesOpposingArtifactCount() {
        return usesOpposingArtifactCount(this.scaling);
    }

    get usesCreatureCount() {
        return usesCreatureCount(this.scaling ?? this.mana);
    }
}
