const EXAMPLE_LIMIT = 5;

export default class Tally {
    constructor(key) {
        this.key = key;
        this.spans = 0;
        this.cards = new Set();
        this.projects = new Set();
        this.examples = [];
    }

    add(span, example = span.raw) {
        this.spans++;
        this.cards.add(span.cardKey);
        this.projects.add(span.project);
        if (this.examples.length < EXAMPLE_LIMIT && !this.examples.includes(example))
            this.examples.push(example);
    }

    get breadth() {
        return this.projects.size;
    }

    toJSON() {
        return {
            key: this.key,
            spans: this.spans,
            cards: this.cards.size,
            projects: this.projects.size,
            examples: this.examples
        };
    }
}

export class TallyMap {
    constructor() {
        this.tallies = new Map();
    }

    add(key, span, example) {
        if (!this.tallies.has(key)) this.tallies.set(key, new Tally(key));
        this.tallies.get(key).add(span, example);
    }

    get size() {
        return this.tallies.size;
    }

    ranked(measure = tally => tally.cards.size) {
        return [...this.tallies.values()].sort((a, b) => measure(b) - measure(a));
    }

    coverage(limits) {
        const ranked = this.ranked(tally => tally.spans);
        const total = ranked.reduce((sum, tally) => sum + tally.spans, 0);
        const shares = {};
        let covered = 0;
        ranked.forEach((tally, index) => {
            covered += tally.spans;
            if (limits.includes(index + 1)) shares[index + 1] = covered / total;
        });
        return shares;
    }

    top(limit, measure) {
        return this.ranked(measure).slice(0, limit).map(tally => tally.toJSON());
    }
}
