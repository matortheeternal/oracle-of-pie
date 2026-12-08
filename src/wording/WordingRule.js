export default class WordingRule {
    constructor({ id, title, preferred, description, pattern, fix, accept = null }) {
        this.id = id;
        this.title = title;
        this.preferred = preferred;
        this.description = description;
        this.pattern = pattern;
        this.fix = fix;
        this.accept = accept;
    }

    find(text, context = {}) {
        const flags = this.pattern.flags.includes('g')
            ? this.pattern.flags : `${this.pattern.flags}g`;
        const matcher = new RegExp(this.pattern.source, flags);
        const findings = [];
        for (const match of text.matchAll(matcher)) {
            if (this.accept && !this.accept(match, context)) continue;
            const finding = this.toFinding(match);
            if (finding) findings.push(finding);
        }
        return findings;
    }

    toFinding(match) {
        const expected = match[0];
        const replacement = this.fix(match);
        if (replacement === null || replacement === undefined || replacement === expected)
            return null;
        const start = match.index;
        return {
            id: this.id,
            title: this.title,
            preferred: this.preferred,
            description: this.description,
            expected,
            replacement,
            start,
            end: start + expected.length
        };
    }
}
