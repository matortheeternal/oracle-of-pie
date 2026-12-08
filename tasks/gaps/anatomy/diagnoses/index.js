import FormattingDiagnosis from './FormattingDiagnosis.js';
import NameReferenceDiagnosis from './NameReferenceDiagnosis.js';
import NonRulesDiagnosis from './NonRulesDiagnosis.js';
import MisspellingDiagnosis from './MisspellingDiagnosis.js';
import RealWordErrorDiagnosis from './RealWordErrorDiagnosis.js';
import CustomTermDiagnosis from './CustomTermDiagnosis.js';
import CanonWordingDiagnosis from './CanonWordingDiagnosis.js';
import UnusualWordingDiagnosis from './UnusualWordingDiagnosis.js';

export const DIAGNOSES = [
    FormattingDiagnosis, NameReferenceDiagnosis, NonRulesDiagnosis, MisspellingDiagnosis,
    RealWordErrorDiagnosis, CustomTermDiagnosis, CanonWordingDiagnosis,
    UnusualWordingDiagnosis
];

export function diagnose(span) {
    for (const Diagnosis of DIAGNOSES) {
        const state = Diagnosis.match(span);
        if (state) return new Diagnosis(span, state);
    }
    return null;
}
