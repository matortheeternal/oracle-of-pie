import { DEFAULT_KEYWORDS } from '../../src/index.js';

const ABILITY_WORD_LINE = /^([A-Z][A-Za-z0-9 '!]+?) — /gm;
const TOKEN_REMINDER = new RegExp(
    '\\bcreate (?:a|an|two|three|four|five|six|seven|eight|nine|ten|X|that many) '
    + '([A-Z][a-z]+(?: [A-Z][a-z]+)?)(?: Role)? tokens?\\.'
    + ' \\(((?:It\'s|It is|They\'re|They are) [^()]+)\\)',
    'g'
);
const SINGULAR_PREFIX = /^It(?:'s| is)\b/i;
const SINGULAR_ARTIFACT = /^It's an artifact with /;
const PARENTHETICAL = /\(([^()]+)\)/g;
const MIN_CARDS = 2;

const HISTORIC_REMINDER = /^Artifacts, legendaries, and Sagas are historic\.$/i;
const OUTLAW_REMINDER = new RegExp(
    '^Assassins, Mercenaries, Pirates, Rogues, and Warlocks are outlaws\\.$', 'i'
);
const MODIFIED_REMINDER = new RegExp(
    '^Equipment, Auras you control, and counters are modifications\\.$', 'i'
);
const PARTY_REMINDER = new RegExp(
    '^Your party consists of up to one each of '
    + 'Cleric, Rogue, Warrior, and Wizard\\.$', 'i'
);
const CRIME_REMINDER = new RegExp(
    '^Targeting opponents, anything they control, '
    + 'and/or cards in their graveyards is a crime\\.$', 'i'
);
const DEVOTION_REMINDER = new RegExp(
    '^Your devotion to a color is the number of mana symbols '
    + 'of that color in the mana costs of permanents you control\\.$', 'i'
);
const SPEED_REMINDER = new RegExp(
    '^If you have no speed, it starts at 1\\. It increases once '
    + 'on each of your turns when an opponent loses life\\. Max speed is 4\\.$', 'i'
);

const KEYWORD_EXCLUSIONS = new Set([
    ...DEFAULT_KEYWORDS.map(name => name.toLowerCase()),
    'boast', 'companion', 'exhaust', 'forecast', 'solved'
]);

const BATCH_MATCHERS = [
    { key: 'historic', name: 'Historic', pattern: HISTORIC_REMINDER },
    { key: 'outlaw', name: 'Outlaw', pattern: OUTLAW_REMINDER },
    { key: 'modified', name: 'Modified', pattern: MODIFIED_REMINDER },
    { key: 'party', name: 'Party', pattern: PARTY_REMINDER }
];

const CONCEPT_MATCHERS = [
    {
        key: 'commit a crime',
        name: 'Commit a crime',
        phrases: ['commit a crime', 'committed a crime', 'commits a crime'],
        pattern: CRIME_REMINDER
    },
    {
        key: 'devotion',
        name: 'Devotion',
        phrases: ['devotion to'],
        pattern: DEVOTION_REMINDER
    },
    {
        key: 'start your engines',
        name: 'Start your engines!',
        phrases: ['start your engines!'],
        pattern: SPEED_REMINDER
    }
];

function increment(map, key) {
    map.set(key, (map.get(key) ?? 0) + 1);
}

function topEntries(counts, limit = 4) {
    return [...counts.entries()]
        .filter(([, count]) => count >= MIN_CARDS)
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, limit)
        .map(([text]) => text);
}

function synthesizedPlural(singularList) {
    const [first] = singularList;
    if (!first || !SINGULAR_ARTIFACT.test(first)) return [];
    return [first.replace(SINGULAR_ARTIFACT, 'They\'re artifacts with ')];
}

function buildTokenEntry(name, counts) {
    const singular = new Map();
    const general = new Map();
    for (const [text, count] of counts.entries()) {
        const target = SINGULAR_PREFIX.test(text) ? singular : general;
        target.set(text, count);
    }
    const singularList = topEntries(singular, 1);
    const generalList = topEntries(general, 1);
    const mergedGeneral = generalList.length
        ? generalList : synthesizedPlural(singularList);
    const reminders = [...mergedGeneral, ...singularList];
    if (!reminders.length) return null;
    const forms = mergedGeneral.length
        ? Object.fromEntries(singularList.map(text => [text, 'singular'])) : {};
    return {
        name,
        reminders,
        ...(Object.keys(forms).length && { reminderForms: forms })
    };
}

function sortObject(entries) {
    return Object.fromEntries(entries.sort(([a], [b]) => a.localeCompare(b)));
}

export default class CanonCatalogBuilder {
    #abilityWords = new Map();
    #tokens = new Map();
    #batchTerms = new Map();
    #concepts = new Map();

    addCard(card) {
        const keywords = new Set((card.keywords ?? []).map(name => name.toLowerCase()));
        for (const face of card.card_faces ?? [card])
            this.#scanFace(face.oracle_text ?? '', keywords);
    }

    #scanFace(text, keywords) {
        this.#scanAbilityWords(text, keywords);
        this.#scanTokens(text);
        this.#scanParentheticals(text);
    }

    #scanAbilityWords(text, keywords) {
        for (const match of text.matchAll(ABILITY_WORD_LINE)) {
            const name = match[1];
            const key = name.toLowerCase();
            if (!keywords.has(key) || KEYWORD_EXCLUSIONS.has(key)) continue;
            increment(this.#abilityWords, name);
        }
    }

    #scanTokens(text) {
        for (const match of text.matchAll(TOKEN_REMINDER)) {
            const name = match[0].includes('Role token') ? `${match[1]} Role` : match[1];
            const counts = this.#tokens.get(name) ?? new Map();
            increment(counts, match[2]);
            this.#tokens.set(name, counts);
        }
    }

    #scanParentheticals(text) {
        for (const match of text.matchAll(PARENTHETICAL)) {
            const reminder = match[1];
            this.#matchCollection(this.#batchTerms, BATCH_MATCHERS, reminder);
            this.#matchCollection(this.#concepts, CONCEPT_MATCHERS, reminder);
        }
    }

    #matchCollection(store, matchers, reminder) {
        for (const matcher of matchers) {
            if (!matcher.pattern.test(reminder)) continue;
            const counts = store.get(matcher.key) ?? new Map();
            increment(counts, reminder);
            store.set(matcher.key, counts);
        }
    }

    build() {
        const abilityWords = [...this.#abilityWords.entries()]
            .filter(([, count]) => count >= MIN_CARDS)
            .map(([name]) => name)
            .sort((a, b) => a.localeCompare(b));
        const tokens = sortObject([...this.#tokens.entries()]
            .map(([name, counts]) => [name.toLowerCase(), buildTokenEntry(name, counts)])
            .filter(([, entry]) => Boolean(entry)));
        const batchTerms = this.#buildMatcherEntries(this.#batchTerms, BATCH_MATCHERS);
        const concepts = this.#buildMatcherEntries(this.#concepts, CONCEPT_MATCHERS);
        return { abilityWords, tokens, batchTerms, concepts };
    }

    #buildMatcherEntries(store, matchers) {
        const entries = [];
        for (const matcher of matchers) {
            const counts = store.get(matcher.key);
            if (!counts) continue;
            const reminders = topEntries(counts, 2);
            if (!reminders.length) continue;
            entries.push([matcher.key, {
                name: matcher.name,
                ...(matcher.phrases && { phrases: matcher.phrases }),
                reminders
            }]);
        }
        return sortObject(entries);
    }
}
