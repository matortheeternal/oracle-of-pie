import { ActivationCost } from 'mana-scribe';
import Sentence from './Sentence.js';
import NamedModifier from '../phrases/modifiers/NamedModifier.js';
import { PHRASE_PARSERS } from '../phrases/index.js';

const CONDITION_ALTERNATIVES = [
    'rather than pay (?:\\{[^}]+\\})+ for each previous time you\'ve cast this spell'
        + ' from the command zone this game',
    'after you draft \\w+ cards this way',
    'for every \\w+ [^,]+ you control',
    'any time you could activate a mana ability',
    'while you\'re activating a craft ability',
    'as you cascade',
    'before you shuffle your deck to start the game',
    'during the draft',
    'rather than pay the mana cost of the next spell you cast this turn',
    'once during each of your turns',
    'as this [a-z]+ is turned face up',
    'as (?:an?|each) [^,]+ enters',
    'as you (?:draft [^,]+|create your deck|cast [^,]+)',
    'as an additional cost to cast [^,]+',
    'after that turn',
    'during combat',
    'during that turn',
    'as many times as you choose',
    'while (?:an opponent|you|they) (?:is |are )?searching [^,]+',
    'as this (?:permanent|creature) transforms',
    'during (?:each|any|that|target) player\'s [^,]+',
    'until (?:that player\'s|their) next end step',
    'until the end of defending player\'s next turn',
    'for any number of opponents',
    'as this [a-z]+ transforms into ~',
    'as this [a-z]+ becomes attached to [^,]+',
    'during (?:turns other than yours|any turn [^,]+|each opponent\'s [^,]+)',
    'during [^,]+(?: upkeep| end step| main phase)',
    'while voting',
    'starting with (?![^,]+, each player votes\\b)[^,]+',
    'until the end of (?:your|their|that player\'s) next turn',
    'until (?:their|that player\'s) next turn',
    'the first time [^,]+',
    'if',
    'as long as',
    'unless',
    'if you do',
    'if you don\'t',
    'otherwise',
    'during your turn',
    'during your next turn',
    'during each of your turns',
    'for each [^,]+',
    'until end of turn',
    'until your next turn',
    'until your next end step',
    'until end of combat',
    'until the end of your next turn',
    'this turn',
    'at the beginning of [^,]+',
    'as ~ enters',
    'as this [a-z]+ enters',
    'as it enters',
    'once each turn',
    'once during each of your turns',
    'for as long as [^,]+',
    'as an additional cost to cast (?:this spell|~)',
    'as long as [^,]+'
];
const TARGET_OF_CHOSEN_TYPE = /^if (?<target>target [^,]+?) is the chosen type$/i;
const CAST_FOR_ALTERNATIVE_COST = /\bcast (this spell|~) for its [a-z]+ cost\b/i;
const SPENT_COLOR = /\{([WUBRG])\}(?:\{\1\})* was spent to cast/;
const KICKED = /\bwas kicked\b/i;
const NAMED_KICKER = /\bkicked with its ((?:\{[^}]+\})+) kicker\b/i;
const THIRD_PERSON_NEXT = /^until (?:the end of )?(?:that player's|their) next turn$/i;
const DURATION = /^(?:until |during (?:your|their) next turn$)/i;
const FOR_EACH = /^for each /i;
const IF_YOU_DO = /^if you do$|^if you [a-z]+ [^,]* this way$/i;
const INTERVENING_IF = /^if (?!you do\b|you don't\b)/i;
const ADDITIONAL_COST = /^as an additional cost to cast (?:this spell|~)/i;
const CONDITION = new RegExp(
    `^(${CONDITION_ALTERNATIVES.join('|')})(?![a-z])([^,]*), `, 'i'
);
const UNPUNCTUATED_DURATION = /^(for as long as )(you control ~) (?=you may )/i;
const POSSIBLE_CONTINUATION = new RegExp(
    '^(?:and |or |the first |(?:an? )?[A-Z][\\w-]+(?:,| or )|(?:equipped|enchanted),|'
        + '(?:non)?(?:artifact|creature|enchantment|land|planeswalker|battle|token)\\b'
        + '|there (?:are|is) )'
);
const COMMA = ', ';
const NAMED = /\bnamed /i;

function extendNamedCondition(scribe, text, initial) {
    const nameStart = initial[0].search(NAMED);
    if (nameStart < 0) return null;
    const name = NamedModifier.match(scribe, text.slice(nameStart));
    if (!name) return null;
    const boundary = nameStart + name[0].length;
    if (boundary < initial[0].length || !text.startsWith(COMMA, boundary)) return null;
    const next = boundary + COMMA.length;
    if (!scribe.startsModeledClause(text.slice(next))) return null;
    return [text.slice(0, next), initial[1], text.slice(initial[1].length, boundary)];
}

function extendCondition(scribe, text, initial) {
    let stop = initial[0].length;
    const rest = text.slice(stop);
    if (!POSSIBLE_CONTINUATION.test(rest)) return initial;
    if (scribe.startsModeledClause(rest)) return initial;
    while (POSSIBLE_CONTINUATION.test(text.slice(stop))) {
        const next = text.indexOf(COMMA, stop);
        if (next < 0) break;
        stop = next + COMMA.length;
        if (scribe.startsModeledClause(text.slice(stop)))
            return [text.slice(0, stop), initial[1], text.slice(initial[1].length, next)];
    }
    return initial;
}

export default class ConditionalSentence extends Sentence {
    static matchStatement(scribe, text) {
        const duration = text.match(UNPUNCTUATED_DURATION);
        if (duration) return duration;
        const match = text.match(CONDITION);
        if (match) {
            const named = extendNamedCondition(scribe, text, match);
            return named ?? extendCondition(scribe, text, match);
        }
        return null;
    }

    constructor(scribe, match, str) {
        super(scribe, match, str);
        const [, opening, qualifier] = match.statement;
        this.condition = `${opening}${qualifier}`.trim();
        this.castObject = this.parseCastObject();
        this.targetOfChosenType = this.parseTargetOfChosenType();
        this.readClauses(match.rest);
    }

    parseCastObject() {
        const phrase = this.condition.match(CAST_FOR_ALTERNATIVE_COST)?.[1];
        return phrase ? this.parseNext(phrase, PHRASE_PARSERS) : null;
    }

    parseTargetOfChosenType() {
        const target = this.condition.match(TARGET_OF_CHOSEN_TYPE)?.groups.target;
        const phrase = target && this.parseNext(target, PHRASE_PARSERS);
        return phrase?.isRecognized && !phrase.remainingStr ? phrase : null;
    }

    get referenceSeeds() {
        return [this.castObject, this.targetOfChosenType].filter(Boolean);
    }

    get spentColors() {
        const color = this.condition.match(SPENT_COLOR)?.[1];
        return color ? [color] : [];
    }

    get isInterveningIf() {
        return INTERVENING_IF.test(this.condition);
    }

    get isConditional() {
        return !this.isDuration;
    }

    get isThirdPersonNextTurn() {
        return THIRD_PERSON_NEXT.test(this.condition);
    }

    get isDuration() {
        return DURATION.test(this.condition);
    }

    get isForEach() {
        return FOR_EACH.test(this.condition);
    }

    get isIfYouDo() {
        return IF_YOU_DO.test(this.condition);
    }

    get isAdditionalCost() {
        return ADDITIONAL_COST.test(this.condition);
    }

    get requiresKicker() {
        return KICKED.test(this.condition);
    }

    get namedKickerColors() {
        const cost = this.condition.match(NAMED_KICKER)?.[1];
        return cost ? ActivationCost.parse(cost).colors : null;
    }

    childContext(context) {
        return { ...super.childContext(context), condition: this };
    }
}
