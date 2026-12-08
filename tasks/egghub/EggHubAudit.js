import { Oracle, applyWordingFixes } from '../../src/index.js';
import inferMechanics from '../../src/inference/inferMechanics.js';
import parsePrintedFace from '../corpus/parsePrintedFace.js';
import collectGaps from '../gaps/collectGaps.js';
import GapReport from '../gaps/GapReport.js';
import CustomVocabularyHarvest from './CustomVocabularyHarvest.js';

function harvestCard(card) {
    const faces = [...card.faces];
    if (card.shared_rules_text) faces.push({ oracle_text: card.shared_rules_text });
    return { name: card.name, faces };
}

function fixFace(scribe, face) {
    const raw = face.oracle_text ?? '';
    const { text, applied } = applyWordingFixes(raw, { oracle: scribe });
    return { face: applied.length ? { ...face, oracle_text: text } : face, applied };
}

function parseCard(scribe, card, applyFixes = false) {
    const applied = [];
    const parseFace = face => {
        if (!applyFixes) return parsePrintedFace(scribe, card, face);
        const fixed = fixFace(scribe, face);
        applied.push(...fixed.applied);
        return parsePrintedFace(scribe, card, fixed.face);
    };
    const parsed = card.faces.map(parseFace);
    if (card.shared_rules_text) {
        const shared = { ...card.faces[0], oracle_text: card.shared_rules_text };
        parsed.push(parseFace(shared));
    }
    return { parsed, applied };
}

function faceRecovered(face) {
    let count = 0;
    for (const [node] of face.text.walk()) if (node.isRecovered) count++;
    return count;
}

function countRecovered(parsed) {
    return parsed.reduce((sum, face) => sum + faceRecovered(face), 0);
}

export default class EggHubAudit {
    constructor(lexicon = null) {
        this.base = new Oracle();
        this.lexicon = lexicon;
        this.report = new GapReport();
        this.baselineModeled = 0;
        this.recoveredCards = 0;
        this.recoveredEffects = 0;
        this.wordingFixedCards = 0;
        this.wordingFixes = 0;
        this.failures = [];
        this.offset = { gained: 0, lost: 0 };
    }

    harvest(sets) {
        const cards = sets.flatMap(set => [...set.cards()].map(harvestCard));
        const mechanics = inferMechanics(cards, {
            oracle: this.base, includeEvidence: true
        });
        const vocab = this.harvestVocabulary(cards);
        return { ...mechanics, ...vocab };
    }

    harvestVocabulary(cards) {
        if (!this.lexicon) return { qualifiers: [], zones: [] };
        const harvest = new CustomVocabularyHarvest(this.lexicon);
        for (const card of cards) harvest.addCard(card);
        return { qualifiers: harvest.qualifiers, zones: harvest.zones };
    }

    measure(card, scribe) {
        try {
            return this.addCard(card, scribe);
        } catch (error) {
            this.failures.push({ id: card.id, name: card.name, message: error.message });
            this.report.addCard(card.name, [], false);
            return [{ raw: error.message, context: 'Parser error', kind: 'error' }];
        }
    }

    addCard(card, scribe) {
        const { parsed, applied } = parseCard(scribe, card, true);
        const modeled = parsed.every(face => face.isFullyModeled);
        const gaps = parsed.flatMap(face => collectGaps(face.text));
        this.recordRecovery(parsed, applied);
        this.recordBaseline(card, scribe, modeled);
        this.report.addCard(`${card.name} [${card.id}]`, gaps, modeled);
        return gaps;
    }

    recordRecovery(parsed, applied) {
        const recovered = countRecovered(parsed);
        if (recovered) {
            this.recoveredCards++;
            this.recoveredEffects += recovered;
        }
        if (applied.length) {
            this.wordingFixedCards++;
            this.wordingFixes += applied.length;
        }
    }

    recordBaseline(card, scribe, modeled) {
        const baseline = scribe === this.base ? modeled
            : parseCard(this.base, card).parsed.every(face => face.isFullyModeled);
        if (baseline) this.baselineModeled++;
        if (modeled && !baseline) this.offset.gained++;
        if (!modeled && baseline) this.offset.lost++;
    }
}
