const OPPOSING_SIDE = new RegExp([
    '\\bopponents?\\b', '\\beach player\\b', '\\bthat player\\b',
    '\\b(?:its|their) (?:controller|owner)s?\\b',
    '\\bthat (?:creature|permanent)\'s (?:controller|owner)\\b'
].join('|'));
const EVERY_PLAYER = /\beach player\b/;

export function actsForOpponent(effect) {
    const subject = effect.actingSubject;
    return Boolean(subject?.isPlayer && OPPOSING_SIDE.test(subject.player));
}

export function actsForOpponentOnly(effect) {
    return actsForOpponent(effect) && !EVERY_PLAYER.test(effect.actingSubject.player);
}

export function actsForYou(effect) {
    return !actsForOpponent(effect);
}
