import Effect from './Effect.js';
import { normalizeCounterKind, isPlusOneKind, lowersToughness } from './counterKinds.js';
import { NUMBER_PATTERN, numberValue } from '../values/numberWords.js';
import KeywordList from '../values/KeywordList.js';

const COUNTERS_ON_IT = 'counters?(?: of that kind)? on (?:it|them|him|her)\\b';
const ENTERS_WITH = new RegExp(
    `^(?:enters?|escapes?) (?:the battlefield )?(?:tapped )?with (?=.*${COUNTERS_ON_IT})`,
    'i'
);
const DESCRIPTION = new RegExp(`^(.*?\\b${COUNTERS_ON_IT}(?: equal to [^,.]+)?)`, 'i');
const LEADING_COUNT = new RegExp(`^(${NUMBER_PATTERN})\\b`, 'i');
const KIND = /([+\-−]\d+\/[+\-−]\d+|first strike|double strike|[a-z]+) counters?\b/gi;
const TIME_COUNTERS = `${NUMBER_PATTERN} time counters?\\b(?! on )`;
const FINALITY_COUNTER = 'an? finality counter\\b(?! on )';
const FEWER_LOYALTY = `${NUMBER_PATTERN} fewer loyalty counters?\\b(?! on )`;
const COUNTER_CHOICE = 'your choice of an? (?:additional )?\\+1/\\+1 counter '
    + 'or (?<alternative>haste)\\b';
const IMPLICIT_RECIPIENT = new RegExp(
    `^(?:${TIME_COUNTERS}|${FINALITY_COUNTER}|${FEWER_LOYALTY}|${COUNTER_CHOICE})`, 'i'
);
const ENTERS = /^enters? with /i;
const ADDITIONAL_COUNTER = new RegExp(
    '^plus an additional (?<kind>[+-]\\d+/[+-]\\d+|[a-z-]+) counter on it '
        + 'for each other creature you control\\b', 'i'
);
const COUNTER_OPTIONS = /^(?:chosen )?from among /i;
const COUNTER_KIND = '(?:[+-]\\d+/[+-]\\d+|[a-z]+) counters?';
const COUNTER_KIND_LIST = new RegExp(
    `^${COUNTER_KIND}(?:(?:,(?: (?:and|or))?| (?:and|or)) ${COUNTER_KIND})*`, 'i'
);
const AND_WITH = /^and with /i;

function isCounterKind(kind) {
    return !LEADING_COUNT.test(kind);
}

export default class EntersWithCountersEffect extends Effect {
    static get pattern() {
        return ENTERS_WITH;
    }

    static match(scribe, str) {
        const explicit = super.match(scribe, str);
        if (explicit) return explicit;
        const enters = str.match(ENTERS);
        if (!enters) return null;
        return IMPLICIT_RECIPIENT.test(str.slice(enters[0].length)) ? enters : null;
    }

    parseArguments(match) {
        const counters = this.consumeText(DESCRIPTION)
            ?? this.consumeText(IMPLICIT_RECIPIENT);
        this.description = counters?.[0] ?? null;
        this.alternativeKeyword = counters?.groups?.alternative?.toLowerCase() ?? null;
        this.keywords = this.readKeywords();
        this.extraCounterKind = this.consumeText(ADDITIONAL_COUNTER)?.groups.kind ?? null;
        this.counterOptions = this.readCounterOptions();
    }

    readCounterOptions() {
        const start = this.remainingStr;
        if (!this.consumeText(COUNTER_OPTIONS)) return null;
        this.optionText = this.consumeText(COUNTER_KIND_LIST)?.[0] ?? null;
        const options = this.optionText ? null : this.consume([KeywordList]);
        if (!options && !this.optionText) this.remainingStr = start;
        return options;
    }

    readKeywords() {
        const start = this.remainingStr;
        if (!this.consumeText(AND_WITH)) return null;
        const keywords = this.consume([KeywordList]);
        if (!keywords) this.remainingStr = start;
        return keywords;
    }

    get parts() {
        return [this.keywords, this.counterOptions].filter(Boolean);
    }

    get kinds() {
        const described = `${this.description ?? ''} ${this.optionText ?? ''}`;
        const kinds = [...described.matchAll(KIND)].map(([, kind]) => kind.toLowerCase());
        return kinds.filter(isCounterKind).map(normalizeCounterKind);
    }

    get counterCount() {
        const match = this.description?.match(LEADING_COUNT);
        const value = match ? numberValue(match[1]) : null;
        return Number.isFinite(value) ? value : null;
    }

    get isComplete() {
        return Boolean(this.description);
    }

    get phrases() {
        return [this.subject].filter(Boolean);
    }

    get isPlusCounters() {
        return this.kinds.some(isPlusOneKind);
    }

    get isMinusCounters() {
        return this.kinds.some(lowersToughness);
    }

    get keywordCounterNames() {
        return this.kinds.filter(kind => this.scribe.isKeyword(kind));
    }

    get conferredKeywordNames() {
        return [...this.keywordCounterNames, ...(this.keywords?.names ?? [])];
    }
}
