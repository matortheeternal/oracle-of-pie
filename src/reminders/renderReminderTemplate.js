import { lowerFirst } from '../parameters/words.js';
import { PLACEMENTS } from './placements.js';
import { SUBTYPE_JOINS } from './templateContext.js';

const MARKER_NAMES = [
    'parameter', 'number\\d*', 'cost\\d*', 'type\\d*', 'quality\\d*',
    'name\\d*', 'pt\\d*', 'self', 'keyword', 'subtypes_\\d+'
];
export const TEMPLATE_MARKER = new RegExp(`\\{(${MARKER_NAMES.join('|')})\\}`, 'g');
const HAS_TEMPLATE_MARKER = new RegExp(`\\{(?:${MARKER_NAMES.join('|')})\\}`);
const TRAILING_DIGITS = /\d+$/;
const SUBTYPE_KEY = /^subtypes_(\d+)$/;

function renderSubtype(key, subtypes) {
    const match = key.match(SUBTYPE_KEY);
    if (!match) return undefined;
    const join = SUBTYPE_JOINS[Number(match[1])];
    return join && subtypes?.length ? subtypes.join(join) : null;
}

function renderSpecial(key, context) {
    if (key === 'self') return context.self ?? null;
    if (key === 'keyword') return lowerFirst(context.instanceText ?? '') || null;
    return renderSubtype(key, context.subtypes);
}

function parameterForKey(key, context) {
    const parameters = context.parameters ?? [];
    if (key === 'parameter') return parameters[0] ?? null;
    return parameters.find(candidate => candidate.key === key) ?? null;
}

function applyPlacement(entry, prev, next, atStart) {
    const baseKey = entry.key.replace(TRAILING_DIGITS, '');
    const candidates = PLACEMENTS[baseKey];
    if (!candidates) return null;
    const Matched = candidates.find(Candidate => Candidate.matches({ prev, next }));
    return new Matched(entry.parameter, prev, next, atStart).apply();
}

function applyLiteral(key, prev, next, value, segments) {
    segments.push({ text: prev, key: null }, { text: value, key });
    return next;
}

function renderStep(key, prev, next, context, segments) {
    const special = renderSpecial(key, context);
    if (special !== undefined) {
        if (special === null) return null;
        return applyLiteral(key, prev, next, special, segments);
    }
    const entry = parameterForKey(key, context);
    if (entry) {
        const result = applyPlacement(entry, prev, next, segments.length === 0);
        if (!result) return null;
        segments.push({ text: result.prev, key: null }, { text: result.text, key });
        return result.next;
    }
    const fallback = context.rawValues?.[key];
    if (fallback === undefined) return null;
    return applyLiteral(key, prev, next, fallback, segments);
}

export function renderReminderSegments(template, context = {}) {
    const parts = template.split(TEMPLATE_MARKER);
    const segments = [];
    let current = parts[0];
    for (let index = 1; index < parts.length; index += 2) {
        const key = parts[index];
        const next = parts[index + 1];
        current = renderStep(key, current, next, context, segments);
        if (current === null) return null;
    }
    segments.push({ text: current, key: null });
    const filtered = segments.filter(segment => segment.text.length > 0);
    return { text: filtered.map(segment => segment.text).join(''), segments: filtered };
}

export function renderReminderTemplate(template, context = {}) {
    return renderReminderSegments(template, context)?.text ?? null;
}

export function hasTemplateMarkers(template) {
    return HAS_TEMPLATE_MARKER.test(template ?? '');
}
