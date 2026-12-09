import { VALUE_FAMILIES } from './valueFamilies.js';

function emptyTotals() {
    return new Map(VALUE_FAMILIES.map(family => [family.feature, 0]));
}

function addInto(target, source, pick) {
    for (const [feature, value] of source)
        target.set(feature, pick(target.get(feature), value));
}

function sum(left, right) {
    return left + right;
}

export default class ValueLedger {
    constructor() {
        this.groups = new Map();
    }

    entryFor(group, member) {
        if (!this.groups.has(group)) this.groups.set(group, new Map());
        const members = this.groups.get(group);
        if (!members.has(member)) members.set(member, emptyTotals());
        return members.get(member);
    }

    add(group, member, feature, value) {
        const entry = this.entryFor(group, member);
        entry.set(feature, entry.get(feature) + value);
    }

    get totals() {
        const totals = emptyTotals();
        for (const members of this.groups.values()) {
            const best = emptyTotals();
            for (const entry of members.values()) addInto(best, entry, Math.max);
            addInto(totals, best, sum);
        }
        return totals;
    }
}
