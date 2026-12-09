import CardText from './CardText.js';
import CardContext from './core/CardContext.js';
import normalizeCardText from './core/normalizeCardText.js';
import repairWrappedRules from './core/repairWrappedRules.js';
import TextLocator from './core/TextLocator.js';
import ParsedCard from './ParsedCard.js';
import ParsedCardFaces from './ParsedCardFaces.js';
import { ABILITY_PARSERS, INNER_ABILITY_PARSERS } from './abilities/index.js';
import { RESOLVERS } from './resolvers/index.js';
import { EFFECT_PARSERS } from './effects/index.js';
import { SENTENCE_PARSERS } from './sentences/index.js';
import ClauseReader from './clauses/ClauseReader.js';
import { DEFAULT_KEYWORDS } from './defaultKeywords.js';
import RulesDefinitions from './definitions/RulesDefinitions.js';
import TagLibrary from './evaluators/TagLibrary.js';
import { ACTION_AMOUNT } from './effects/KeywordActionEffect.js';

const NEVER = /(?!)/;
const REGEX_SPECIAL = /[.*+?^${}()|[\]\\]/g;
const NAMED_GROUP = /\(\?<(?![=!])\w+>/g;

function alternationPattern(sources, suffix = '') {
    if (!sources.length) return NEVER;
    const unnamed = sources.map(source => source.replace(NAMED_GROUP, '(?:'));
    const unique = [...new Set(unnamed.map(source => source.toLowerCase()))];
    const sorted = unique.sort((a, b) => b.length - a.length);
    return new RegExp(`^(${sorted.join('|')})(?![\\w'-])${suffix}`, 'i');
}

function escapeNames(names) {
    return names.map(name => name.replace(REGEX_SPECIAL, '\\$&'));
}

export default class Oracle {
    constructor(options = {}) {
        const { keywords = DEFAULT_KEYWORDS, definitions = {}, tags = [] } = options;
        this.repairLineWraps = options.repairLineWraps ?? false;
        this.recoverClauses = options.recoverClauses ?? false;
        this.tagLibrary = TagLibrary.withDefaults(tags);
        this.definitions = RulesDefinitions.withDefaults(definitions);
        const keywordSources = escapeNames(keywords)
            .concat(this.definitions.keywords.patternSources);
        this.keywordPattern = alternationPattern(keywordSources);
        this.actionPattern = alternationPattern(
            this.definitions.actions.patternSources, ACTION_AMOUNT
        );
        this.abilityParsers = ABILITY_PARSERS;
        this.innerAbilityParsers = INNER_ABILITY_PARSERS;
        this.effectParsers = EFFECT_PARSERS;
        this.statementParsers = SENTENCE_PARSERS.slice(0, -1);
    }

    isKeyword(name) {
        return this.keywordPattern.exec(name)?.[0].length === name.length;
    }

    startsEffect(str) {
        return this.effectParsers.some(parser => parser.match(this, str));
    }

    startsClause(str) {
        return this.startsStatement(str) || ClauseReader.startsClause(this, str);
    }

    startsModeledClause(str) {
        return this.startsStatement(str) || ClauseReader.startsModeledClause(this, str);
    }

    startsStatement(str) {
        return this.statementParsers.some(parser => parser.matchStatement(this, str));
    }

    prepareText(text) {
        if (!this.repairLineWraps) return text;
        return repairWrappedRules(text, fragment => this.#canReadFragment(fragment));
    }

    #canReadFragment(fragment) {
        const parsed = this.#parsePreparedText(fragment);
        return parsed.abilities.length > 0 && parsed.isRecognized;
    }

    parseText(text) {
        return this.#parsePreparedText(this.prepareText(text));
    }

    #parsePreparedText(text) {
        const cardText = CardText.fromText(this, text);
        for (const resolver of RESOLVERS) resolver.resolve(cardText);
        return cardText;
    }

    parseFace({ text = '', ...metadata }) {
        const card = new CardContext(metadata);
        const { name } = card;
        const prepared = normalizeCardText(this.prepareText(text), name);
        const parsed = this.#parsePreparedText(prepared);
        const locator = new TextLocator(text, name);
        return new ParsedCard(card, parsed, this.tagLibrary, locator);
    }

    parseCard({ layout = 'normal', faces }) {
        const faceCount = faces.length;
        const parsed = faces.map(face => this.parseFace({ faceCount, ...face }));
        return new ParsedCardFaces(parsed, layout);
    }
}
