import KeywordParameter from './KeywordParameter.js';
import { lowerFirst } from './words.js';

const MANA_WITH_TAIL = /^(?:\{[^}]+\})+(?:, [A-Z][^.]*)?/;
const MANA_ONLY = /^(?:\{[^}]+\})+/;
const COST_VERBS = new RegExp(
    '^(?:Pay|Discard|Sacrifice|Tap|Exile|Return|Put|Remove|Reveal|Waterbend|'
    + 'Collect|Behold|Mill|Forage|Add|Get|Untap)\\b'
);
const IMPERATIVE_COST = /^[A-Z][^.]*/;
const OR_MANA = / or (\{[^ ]+)/;
const CONJUNCTION_SPLIT = /( (?:or|and) )/;
const CONJUNCTION_PART = /^ (?:or|and) $/;

const THIRD_PERSON = {
    pay: 'pays',
    discard: 'discards',
    sacrifice: 'sacrifices',
    tap: 'taps',
    exile: 'exiles',
    return: 'returns',
    put: 'puts',
    remove: 'removes',
    reveal: 'reveals',
    waterbend: 'waterbends',
    collect: 'collects',
    behold: 'beholds',
    mill: 'mills',
    forage: 'forages',
    add: 'adds',
    get: 'gets',
    untap: 'untaps'
};

function conjugatePart(part) {
    if (CONJUNCTION_PART.test(part)) return part;
    const [verb, ...rest] = part.split(' ');
    const fallback = verb.startsWith('{') ? `pays ${verb}` : verb;
    const conjugated = THIRD_PERSON[verb] ?? fallback;
    return [conjugated, ...rest].join(' ');
}

export default class CostParameter extends KeywordParameter {
    static key = 'cost';

    static match(text, context = {}) {
        const manaPattern = context.strict ? MANA_ONLY : MANA_WITH_TAIL;
        const mana = text.match(manaPattern);
        if (mana) return { parameter: new this(mana[0]), length: mana[0].length };
        if (context.strict && !context.afterDash) return null;
        if (!COST_VERBS.test(text)) return null;
        const imperative = text.match(IMPERATIVE_COST);
        if (!imperative) return null;
        return { parameter: new this(imperative[0]), length: imperative[0].length };
    }

    get isMana() {
        return this.raw.startsWith('{');
    }

    get secondPerson() {
        if (this.isMana) return `pay ${this.raw}`;
        return lowerFirst(this.raw).replace(OR_MANA, ' or pay $1');
    }

    get thirdPerson() {
        if (this.isMana) return `pays ${this.raw}`;
        return this.secondPerson.split(CONJUNCTION_SPLIT).map(conjugatePart).join('');
    }

    get noun() {
        return this.isMana ? this.raw : null;
    }

    detections() {
        return [
            { form: this.thirdPerson },
            { form: this.secondPerson },
            { form: this.raw }
        ];
    }
}
