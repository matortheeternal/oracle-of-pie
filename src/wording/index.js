import WordingRule from './WordingRule.js';
import { WORDING_RULES } from './wordingRules.js';

export { WordingRule, WORDING_RULES };

export function findWordingIssues(text, options = {}) {
    if (!text) return [];
    const { rules = WORDING_RULES, oracle = null } = options;
    const context = { oracle };
    const findings = rules.flatMap(rule => rule.find(text, context));
    return findings.sort((a, b) => a.start - b.start || b.end - a.end);
}

export function applyWordingFixes(text, options = {}) {
    if (!text) return { text: text ?? '', applied: [] };
    const findings = findWordingIssues(text, options);
    if (!findings.length) return { text, applied: [] };
    const applied = [];
    let cursor = 0;
    let output = '';
    for (const finding of findings) {
        if (finding.start < cursor) continue;
        output += text.slice(cursor, finding.start) + finding.replacement;
        cursor = finding.end;
        applied.push(finding);
    }
    output += text.slice(cursor);
    return { text: output, applied };
}
