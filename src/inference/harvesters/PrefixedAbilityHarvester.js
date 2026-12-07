import { normalizeReminderText } from '../../reminders/index.js';

const PREFIXED_ABILITY = /^([A-Z][a-z]+(?: [A-Z][a-z]+)?) — [^()]+\(([^()]+)\)$/;
const CANON_ABILITY_WORDS = new Set([
    'alliance', 'celebration', 'constellation', 'coven', 'delirium', 'descend',
    'eerie', 'exhaust', 'ferocious', 'flurry', 'formidable', 'landfall',
    'metalcraft', 'morbid', 'raid', 'revolt', 'survival', 'threshold', 'valiant'
]);

export default class PrefixedAbilityHarvester {
    static match(line) {
        const match = line.match(PREFIXED_ABILITY);
        if (!match || CANON_ABILITY_WORDS.has(match[1].toLowerCase())) return null;
        return match;
    }

    constructor(match) {
        [, this.name, this.text] = match;
        this.text = normalizeReminderText(this.text);
        this.requiresSharedReminder = true;
    }

    get reminderType() {
        return 'static';
    }

    get reminder() {
        return this.text;
    }
}
