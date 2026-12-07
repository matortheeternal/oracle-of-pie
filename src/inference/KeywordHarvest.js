import { harvestLine } from './harvesters/index.js';
import HarvestedKeyword from './HarvestedKeyword.js';
import { normalizeReminderText } from '../reminders/index.js';

const LINE_BREAK = /\n+/;
const GRANT_PREFIX = /\b(?<verb>gains?|has|have) (?<name>[a-z]+(?:[ -][a-z]+)?)/;
const GRANT_WITH_REMINDER = new RegExp(
    GRANT_PREFIX.source + '(?: until end of turn)?\\.? \\((?<reminder>[^()]+)\\)$', 'i'
);
const GRANT_REMINDER_TYPES = {
    gain: 'anthem', have: 'anthem', gains: 'granted', has: 'granted'
};
const SELF_TYPES = [
    'creature', 'planeswalker', 'battle', 'land', 'artifact', 'enchantment'
];

function faceTypeLine(face) {
    if (face.typeLine || face.type_line) return face.typeLine ?? face.type_line;
    return [face.superType, face.subType].filter(Boolean).join(' — ');
}

function faceSelfType(face) {
    const lower = faceTypeLine(face).toLowerCase();
    return SELF_TYPES.find(type => lower.includes(type)) ?? null;
}

export default class KeywordHarvest {
    constructor(scribe) {
        this.scribe = scribe;
        this.keywords = new Map();
        this.grants = new Map();
    }

    isKnown(name) {
        const match = name.match(this.scribe.keywordPattern);
        return match?.[0].length === name.length;
    }

    addCard(card) {
        for (const face of card.faces) {
            const text = face.oracle_text ?? face.rulesText ?? '';
            const self = faceSelfType(face);
            for (const line of text.split(LINE_BREAK))
                this.addLine(line.trim(), card.name, self);
        }
    }

    addLine(line, cardName, self = null) {
        const harvested = harvestLine(line);
        if (!harvested) return this.addGrant(line, cardName);
        if (this.isKnown(harvested.name)) return;
        const key = harvested.name.toLowerCase();
        if (!this.keywords.has(key))
            this.keywords.set(key, new HarvestedKeyword(harvested.name));
        this.keywords.get(key).add(
            harvested.reminder,
            cardName,
            harvested.reminderType,
            {
                rawText: harvested.text,
                context: harvested.context ?? null,
                self,
                requiresSharedReminder: Boolean(harvested.requiresSharedReminder)
            }
        );
    }

    addGrant(line, cardName) {
        const grant = line.match(GRANT_WITH_REMINDER)?.groups;
        if (!grant || this.isKnown(grant.name)) return;
        const key = grant.name.toLowerCase();
        const entries = this.grants.get(key) ?? [];
        const type = GRANT_REMINDER_TYPES[grant.verb.toLowerCase()];
        entries.push({ reminder: normalizeReminderText(grant.reminder), cardName, type });
        this.grants.set(key, entries);
    }

    get definitions() {
        return [...this.keywords]
            .map(([key, keyword]) => keyword.toJSON(this.grants.get(key)))
            .filter(Boolean);
    }
}
