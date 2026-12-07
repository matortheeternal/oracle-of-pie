import Definition from './Definition.js';

const REGEX_SPECIAL = /[.*+?^${}()|[\]\\]/g;

export default class TokenDefinition extends Definition {
    constructor({ name, typeLine = '', reminder, reminders = null, aliases = null }) {
        const list = reminders?.length ? reminders : [reminder];
        super({ name, reminder: list[0] });
        this.reminders = list.filter(Boolean);
        this.typeLine = typeLine;
        const escaped = name.replace(REGEX_SPECIAL, '\\$&');
        const names = aliases ? [name, ...aliases] : [];
        const alternatives = names.map(alias => alias.replace(REGEX_SPECIAL, '\\$&'));
        this.aliasPattern = alternatives.length
            ? new RegExp(`(?<![\\w])(?:${alternatives.join('|')})(?![\\w])`, 'i') : null;
        this.namePattern = new RegExp(`(?<![\\w])${escaped}(?![\\w])`, 'i');
    }

    get isToken() {
        return true;
    }

    isNamedIn(description) {
        return this.namePattern.test(description)
            || Boolean(this.aliasPattern?.test(description));
    }
}
