import Oracle from '../Oracle.js';
import KeywordHarvest from './KeywordHarvest.js';
import InlineActionHarvest from './InlineActionHarvest.js';
import CompanionActionHarvest from './CompanionActionHarvest.js';
import AbilityWordHarvest from './AbilityWordHarvest.js';
import BatchTermHarvest from './BatchTermHarvest.js';
import TokenReminderHarvest from './TokenReminderHarvest.js';
import inferTokens from './inferTokens.js';

function withoutEvidence({
    name, reminder, reminders, reminderTypes, reminderForms,
    takesObject, special, linkedCard
}) {
    return {
        name, reminder,
        ...(reminders?.length > 1 && { reminders }),
        ...(reminderTypes && { reminderTypes }),
        ...(reminderForms && { reminderForms }),
        ...(takesObject && { takesObject }),
        ...(special && { special }),
        ...(linkedCard && { linkedCard })
    };
}

function withoutAbilityWordEvidence({ name }) {
    return { name };
}

function cleanToken(token, includeEvidence) {
    if (includeEvidence) return token;
    const cleaned = { ...token };
    delete cleaned.cards;
    delete cleaned.examples;
    return cleaned;
}

function mergeTokens(cardTokens, reminderTokens, includeEvidence) {
    const byKey = new Map(cardTokens.map(token => [token.name.toLowerCase(), token]));
    for (const harvested of reminderTokens) {
        const key = harvested.name.toLowerCase();
        const existing = byKey.get(key);
        const merged = existing
            ? { ...harvested, ...existing, reminder: harvested.reminder,
                ...(harvested.reminders && { reminders: harvested.reminders }),
                ...(harvested.reminderForms && {
                    reminderForms: harvested.reminderForms
                }) }
            : harvested;
        byKey.set(key, merged);
    }
    return [...byKey.values()].map(token => cleanToken(token, includeEvidence));
}

function keywordSupport(keywordDefinitions) {
    return new Map(keywordDefinitions.map(({ name, cards }) =>
        [name.toLowerCase(), cards]));
}

function isOutweighedByKeyword(action, support) {
    return (support.get(action.name.toLowerCase()) ?? 0) > action.cards;
}

export default function inferMechanics(cards, options = {}) {
    const { oracle = new Oracle(), includeEvidence = false } = options;
    const keywords = new KeywordHarvest(oracle);
    const actions = new InlineActionHarvest(oracle);
    const abilityWords = new AbilityWordHarvest();
    const batchTerms = new BatchTermHarvest();
    const tokenReminders = new TokenReminderHarvest(oracle);
    const set = [...cards];
    for (const card of set) {
        keywords.addCard(card);
        actions.addCard(card);
        abilityWords.addCard(card);
        batchTerms.addCard(card);
        tokenReminders.addCard(card);
    }
    const harvestedKeywords = keywords.definitions
        .filter(({ name }) => !oracle.actionPattern.test(name));
    const support = keywordSupport(harvestedKeywords);
    const actionDefinitions = actions.definitions
        .filter(action => !isOutweighedByKeyword(action, support));
    const actionNames = new Set(
        actionDefinitions.map(definition => definition.name.toLowerCase())
    );
    const companionActions = new CompanionActionHarvest(oracle).harvest(set)
        .filter(({ name }) => !actionNames.has(name.toLowerCase()));
    for (const def of companionActions) {
        actionDefinitions.push(def);
        actionNames.add(def.name.toLowerCase());
    }
    const keywordDefinitions = harvestedKeywords
        .filter(({ name }) => !actionNames.has(name.toLowerCase()));
    const keywordNames = new Set(
        keywordDefinitions.map(({ name }) => name.toLowerCase())
    );
    const abilityWordDefinitions = abilityWords.definitions(keywordNames);
    const batchTermDefinitions = batchTerms.definitions;
    const tokens = mergeTokens(
        inferTokens(set), tokenReminders.definitions, includeEvidence
    );
    if (includeEvidence) {
        return {
            keywords: keywordDefinitions,
            actions: actionDefinitions,
            abilityWords: abilityWordDefinitions,
            batchTerms: batchTermDefinitions,
            tokens
        };
    }
    return {
        keywords: keywordDefinitions.map(withoutEvidence),
        actions: actionDefinitions.map(withoutEvidence),
        abilityWords: abilityWordDefinitions.map(withoutAbilityWordEvidence),
        batchTerms: batchTermDefinitions.map(withoutEvidence),
        tokens
    };
}
