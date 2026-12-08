import KeywordRegistry from './KeywordRegistry.js';
import KeywordActionDefinition from './KeywordActionDefinition.js';
import KeywordActionFamilyDefinition from './KeywordActionFamilyDefinition.js';
import TokenRegistry from './TokenRegistry.js';
import { DEFAULT_DEFINITIONS } from './defaultDefinitions.js';

function addLowercase(target, words = []) {
    for (const word of words) target.add(word.toLowerCase());
}

function addItems(target, items = []) {
    for (const item of items) target.add(item);
}

export default class RulesDefinitions {
    static withDefaults(custom = {}) {
        return new RulesDefinitions().addAll(DEFAULT_DEFINITIONS).addAll(custom);
    }

    constructor() {
        this.keywords = new KeywordRegistry();
        this.actions = new KeywordRegistry(
            KeywordActionDefinition, KeywordActionFamilyDefinition
        );
        this.tokens = new TokenRegistry();
        this.noncreatureSubtypes = new Set();
        this.batchWords = new Set();
        this.qualifiers = new Set();
        this.zones = new Set();
    }

    addAll(definitions) {
        this.keywords.addAll(definitions.keywords ?? []);
        this.actions.addAll(definitions.actions ?? []);
        this.tokens.addAll(definitions.tokens ?? []);
        addItems(this.noncreatureSubtypes, definitions.noncreatureSubtypes);
        addLowercase(this.batchWords, definitions.batchWords);
        addLowercase(this.qualifiers, definitions.qualifiers);
        addLowercase(this.zones, definitions.zones);
        return this;
    }

    isNoncreatureSubtype(subtype) {
        return this.noncreatureSubtypes.has(subtype);
    }

    isBatchWord(word) {
        return this.batchWords.has(word);
    }

    isQualifierWord(word) {
        return this.qualifiers.has(word);
    }

    isCustomZone(zone) {
        return this.zones.has(zone);
    }
}
