import { COLORS } from './ColorProfile.js';

const SYMBOL = /\{([^}]+)\}/g;

function symbolChoices(manaCost, known) {
    const choices = [];
    for (const [, symbol] of manaCost.matchAll(SYMBOL)) {
        const colors = symbol.split('/').filter(part => known.has(part));
        if (colors.length) choices.push(colors);
    }
    return choices;
}

function extend(payments, colors) {
    return payments.flatMap(payment => colors.map(color => [...payment, color]));
}

export default function hybridPayments(manaCost, knownColors = COLORS) {
    const known = new Set(knownColors);
    const payments = symbolChoices(manaCost, known).reduce(extend, [[]]);
    const keys = new Set();
    const unique = [];
    for (const payment of payments) {
        const colors = [...new Set(payment)].sort();
        const key = colors.join('');
        if (keys.has(key)) continue;
        keys.add(key);
        unique.push(colors);
    }
    return unique;
}
