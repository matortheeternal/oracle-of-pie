import assert from 'node:assert/strict';
import test from 'node:test';
import { Oracle, applyWordingFixes, findWordingIssues } from '../index.js';

test('fixes unspaced em dash after ability words without touching non-mana ward', () => {
    const oracle = new Oracle();
    const landfall = applyWordingFixes(
        'Landfall—Whenever a land you control enters, draw a card.', { oracle }
    );
    assert.equal(
        landfall.text,
        'Landfall — Whenever a land you control enters, draw a card.'
    );
    assert.equal(landfall.applied[0].id, 'wording-unspaced-ability-word-dash');

    const ward = findWordingIssues('Ward—Pay 2 life.', { oracle });
    assert.deepEqual(ward, []);
});

test('applies standard wording fixes across common designer errors', () => {
    const oracle = new Oracle();
    const cases = [
        [
            'Choose one -\n• Draw a card.\n• Gain 2 life.',
            'Choose one —\n• Draw a card.\n• Gain 2 life.'
        ],
        [
            'Target creature gains +2/+2 until the end of turn.',
            'Target creature gets +2/+2 until end of turn.'
        ],
        [
            '{T}: Add {G} to your mana pool.',
            '{T}: Add {G}.'
        ],
        [
            'Target creature\'s owner puts it on the top or bottom of their library.',
            'Target creature\'s owner puts it on their choice of the top or bottom'
                + ' of their library.'
        ],
        [
            'You may look at the top card of your library at any time.',
            'You may look at the top card of your library any time.'
        ],
        [
            'This ability only triggers once per turn.',
            'This ability triggers only once each turn.'
        ],
        [
            'Search your library for a basic land card, put it into your hand,'
                + ' then shuffle your library.',
            'Search your library for a basic land card, put it into your hand,'
                + ' then shuffle.'
        ]
    ];
    for (const [input, expected] of cases) {
        const result = applyWordingFixes(input, { oracle });
        assert.equal(result.text, expected);
        const parsed = oracle.parseFace({ name: 'Test', text: result.text });
        assert.equal(parsed.isFullyModeled, true);
    }
});

test('does not flag +1/+1 or -1/-1 counters as P/T verb errors', () => {
    const issues = findWordingIssues(
        'Creatures your opponents control have +1/+1 counters.'
    );
    assert.deepEqual(issues, []);
});
