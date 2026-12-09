const OPPOSING_SIDE = new RegExp([
    '\\bopponents?\\b', '\\beach player\\b', '\\bthat player\\b',
    '\\b(?:its|their) (?:controller|owner)s?\\b'
].join('|'));

export function actsForOpponent(effect) {
    const subject = effect.actingSubject;
    return Boolean(subject?.isPlayer && OPPOSING_SIDE.test(subject.player));
}

export function actsForYou(effect) {
    return !actsForOpponent(effect);
}
