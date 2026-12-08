import { TallyMap } from './Tally.js';
import { spanShape } from '../spanShape.js';

const COVERAGE_LIMITS = [10, 100, 1000];
const TOP = 60;
const FIX_ORDER = [
    'formatting', 'own-name', 'misspelling', 'real-word-error', 'canon-wording'
];

function evidenceTallies(map, id) {
    if (!map.has(id)) map.set(id, new TallyMap());
    return map.get(id);
}

function isSubset(ids, allowed) {
    return [...ids].every(id => allowed.has(id));
}

export default class AnatomyReport {
    constructor() {
        this.diagnoses = new TallyMap();
        this.evidence = new Map();
        this.templates = new TallyMap();
        this.unknownTemplates = new TallyMap();
        this.shapes = new TallyMap();
        this.unknownWords = new TallyMap();
        this.recovered = new TallyMap();
        this.embedded = new TallyMap();
        this.cardDiagnoses = new Map();
        this.spans = 0;
        this.recoverableSpans = 0;
        this.embeddingSpans = 0;
    }

    add(span, diagnosis, walk) {
        this.spans++;
        this.diagnoses.add(diagnosis.id, span);
        if (diagnosis.evidence)
            evidenceTallies(this.evidence, diagnosis.id).add(diagnosis.evidence, span);
        this.addCardDiagnosis(span, diagnosis);
        this.addShape(span, walk);
        this.addModeled(span, walk);
        for (const word of walk.unknownWords) this.unknownWords.add(word, span);
    }

    addCardDiagnosis(span, diagnosis) {
        if (!this.cardDiagnoses.has(span.cardKey))
            this.cardDiagnoses.set(span.cardKey, new Set());
        this.cardDiagnoses.get(span.cardKey).add(diagnosis.id);
    }

    addShape(span, walk) {
        const { template } = walk;
        this.templates.add(template, span);
        this.shapes.add(spanShape(span.raw), span);
        if (walk.unknownWords.length) this.unknownTemplates.add(template, span);
    }

    addModeled(span, walk) {
        const recovered = walk.recoverablePieces;
        const embedded = walk.modeledPieces;
        if (recovered.length) this.recoverableSpans++;
        if (embedded.length) this.embeddingSpans++;
        for (const piece of recovered) this.recovered.add(piece.label, span, piece.text);
        for (const piece of embedded) this.embedded.add(piece.label, span, piece.text);
    }

    get cumulativeFixes() {
        const allowed = new Set();
        return FIX_ORDER.map(id => {
            allowed.add(id);
            const cards = [...this.cardDiagnoses.values()]
                .filter(ids => isSubset(ids, allowed)).length;
            return { through: id, cards };
        });
    }

    evidenceFor(id) {
        return this.evidence.get(id)?.top(TOP) ?? [];
    }

    get evidenceSummary() {
        const ids = [...this.evidence.keys()];
        return Object.fromEntries(ids.map(id => [id, this.evidenceFor(id)]));
    }

    toJSON() {
        return {
            spans: this.spans,
            cards: this.cardDiagnoses.size,
            diagnoses: this.diagnoses.top(TOP),
            cumulativeFixes: this.cumulativeFixes,
            evidence: this.evidenceSummary,
            modeled: {
                spansWithEmbeddedEffect: this.embeddingSpans,
                spansWithRecoverableEffect: this.recoverableSpans,
                recovered: this.recovered.top(TOP),
                embedded: this.embedded.top(TOP)
            },
            grouping: {
                shapes: this.shapes.size,
                templates: this.templates.size,
                shapeCoverage: this.shapes.coverage(COVERAGE_LIMITS),
                templateCoverage: this.templates.coverage(COVERAGE_LIMITS)
            },
            templates: this.templates.top(TOP),
            unknownTemplates: this.unknownTemplates.top(TOP),
            unknownWords: this.unknownWords.top(TOP * 2, tally => tally.breadth)
        };
    }
}
