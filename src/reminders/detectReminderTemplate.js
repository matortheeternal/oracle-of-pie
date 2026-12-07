import { lowerFirst } from '../parameters/words.js';
import { SUBTYPE_JOINS } from './templateContext.js';

const OPEN = '\uE000';
const CLOSE = '\uE001';
const SENTINEL = new RegExp(`${OPEN}(\\w+)${CLOSE}`, 'g');
const REGEX_SPECIAL = /[.*+?^${}()|[\]\\]/g;
const SELF_PATTERN = new RegExp(
    '\\b([Tt]his) (creature|planeswalker|battle|land|artifact|enchantment)\\b', 'g'
);

function marker(name) {
    return `${OPEN}${name}${CLOSE}`;
}

function escapeRegex(text) {
    return text.replace(REGEX_SPECIAL, '\\$&');
}

function boundedPattern(form) {
    const escaped = escapeRegex(form);
    return new RegExp(`(?<![\\w{+\\-/${OPEN}])${escaped}(?![\\w}${CLOSE}])`, 'g');
}

function findForm(text, detection, name) {
    if (detection.regex) {
        return text.replace(detection.regex, (...args) =>
            detection.replace(marker(name), ...args.slice(1)));
    }
    const replacement = detection.replace?.(marker(name)) ?? marker(name);
    return text.replace(boundedPattern(detection.form), () => replacement);
}

function collectDetections(parameters) {
    const items = parameters.flatMap(({ key, parameter }) =>
        parameter.detections().map(detection => ({ key, detection })));
    const size = ({ detection }) => detection.form?.length ?? 0;
    return items.sort((a, b) => size(b) - size(a));
}

function applyDetections(text, parameters) {
    let result = text;
    for (const { key, detection } of collectDetections(parameters))
        result = findForm(result, detection, key);
    return result;
}

function detectSubtypes(text, subtypes) {
    if (!subtypes?.length) return text;
    for (let index = 0; index < SUBTYPE_JOINS.length; index++) {
        const form = escapeRegex(subtypes.join(SUBTYPE_JOINS[index]));
        const pattern = new RegExp(`(?<![\\w${CLOSE}])${form}(?![\\w])`, 'g');
        if (pattern.test(text))
            return text.replace(pattern, marker(`subtypes_${index}`));
    }
    return text;
}

function detectSelf(text, self) {
    if (!self) return text;
    return text.replace(SELF_PATTERN, (match, word, type) =>
        type === self ? `${word} ${marker('self')}` : match);
}

export function detectReminderTemplate(reminder, context = {}) {
    let text = reminder;
    const quoted = lowerFirst(context.instanceText ?? '');
    if (quoted && text.includes(`To ${quoted},`))
        text = text.replace(quoted, marker('keyword'));
    text = applyDetections(text, context.parameters ?? []);
    text = detectSelf(text, context.self);
    text = detectSubtypes(text, context.subtypes);
    text = text.replaceAll(`${marker('number')} {`, `${marker('number')}{`);
    return text.replace(SENTINEL, '{$1}');
}
