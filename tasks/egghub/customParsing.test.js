import assert from 'node:assert/strict';
import test from 'node:test';
import { Oracle } from '../../src/index.js';
import TextLocator from '../../src/core/TextLocator.js';

test('parses canon-valid designer wording variants', () => {
    const oracle = new Oracle();
    const cases = [
        ['Fae Blade Blessing', '{B}, Discard Fae Blade Blessing: Draw a card.'],
        ['Border Outpost', 'When this Outpost enters, draw a card.'],
        [
            'Nature Ritual',
            'As an additional cost to cast Nature Ritual, sacrifice a creature.'
                + '\nDraw two cards.'
        ],
        [
            'Book Bug',
            'When this creature enters, it fights target creature.'
                + ' When it does, draw two cards.'
        ],
        [
            'First Witness',
            'Whenever another creature enters under your control'
                + ' for the first time each turn, gain 1 life.'
        ],
        [
            'Last Witness',
            'Whenever another creature dies for the first time each turn,'
                + ' draw a card.'
        ],
        [
            'Terms of Salvation',
            'When Terms of Salvation enters or is defeated, draw a card.'
        ],
        [
            'Tomb of the Ascended',
            'You may cast target creature card from your graveyard.'
                + ' It enters with a finality counter.'
        ],
        [
            'Orliss Edict',
            'When this enchantment enters, choose a nonland card type.'
        ],
        [
            'Flame Bone',
            'Double all damage Flame Bone would deal to your opponents'
                + ' and permanents your opponents control.'
        ]
    ];
    for (const [name, text] of cases) {
        const parsed = oracle.parseFace({ name, text });
        const detail = `${name}: ${JSON.stringify(parsed.unrecognized)}`;
        assert.equal(parsed.isFullyModeled, true, detail);
    }
});

test('marks Discard ~ as discarding self', () => {
    const oracle = new Oracle();
    const parsed = oracle.parseFace({
        name: 'Fae Blade Blessing',
        text: '{B}, Discard Fae Blade Blessing: Draw a card.'
    });
    const ability = parsed.text.abilities[0];
    assert.equal(ability.cost.discards, true);
    assert.equal(ability.cost.removesSource, true);
    assert.equal(ability.cost.discardsOtherCards, false);
});

test('recoverClauses recovers downstream effects without faking full modeling', () => {
    const strict = new Oracle();
    const recovering = new Oracle({ recoverClauses: true });
    const text = 'When this creature enters, you may reappropriate, then draw two cards.';
    const strictParsed = strict.parseFace({ name: 'Test', text });
    const recoveredParsed = recovering.parseFace({ name: 'Test', text });
    assert.equal(strictParsed.isFullyModeled, false);
    assert.equal(strictParsed.tags.has('draw'), false);
    assert.equal(recoveredParsed.isFullyModeled, false);
    assert.equal(recoveredParsed.tags.has('draw'), true);
    assert.deepEqual(recoveredParsed.unrecognized, ['you may reappropriate']);
});

test('recoverClauses preserves trailing conditions and conditional continuations', () => {
    const recovering = new Oracle({ recoverClauses: true });
    const text = 'You may look at the top card of your library any time.';
    const parsed = recovering.parseFace({ name: 'Test', text });
    assert.equal(parsed.isFullyModeled, true);
    assert.deepEqual(parsed.unrecognized, []);
});

test('supports lightweight custom actions, qualifiers, and zones', () => {
    const oracle = new Oracle({
        definitions: {
            actions: ['reappropriate', 'scour'],
            qualifiers: ['distinguished'],
            zones: ['reserves']
        }
    });
    const cases = [
        'When this creature enters, you may reappropriate.',
        'Scour 2, then draw a card.',
        'Whenever you cast a distinguished spell, draw a card.',
        'Exile target card from your reserves.'
    ];
    for (const text of cases) {
        const parsed = oracle.parseFace({ name: 'Test', text });
        const detail = `${text}: ${JSON.stringify(parsed.unrecognized)}`;
        assert.equal(parsed.isFullyModeled, true, detail);
    }
});

test('reads custom-set wording for quotes, colorless, crewing and casting help', () => {
    const oracle = new Oracle({
        definitions: {
            actions: [{
                name: 'Archive',
                reminder: 'Exile a noncreature card from your graveyard.'
                    + ' You may play it on a later turn.'
            }]
        }
    });
    const cases = [
        'Create a 1/1 white Spirit creature token with “Flying.”',
        'When this creature dies, return it to the battlefield under its owner’s'
            + ' control.',
        'Devoid (This card has no color.)\nFlying',
        'Whenever you crew or saddle for the first time each turn, draw a card.',
        'Whenever you crew a Vehicle for the first time each turn, draw a card.',
        '{T}: Archive a noncreature card.',
        'Each land you sacrifice while casting this spell pays for {1}.',
        'Delve (Each card you exile from your graveyard while casting this spell'
            + ' pays for {1}.)',
        '~ can\'t attack or block while it has a hunger counter on it.'
    ];
    for (const text of cases) {
        const parsed = oracle.parseFace({ name: 'Test', typeLine: 'Creature', text });
        const detail = `${text}: ${JSON.stringify(parsed.unrecognized)}`;
        assert.deepEqual(parsed.unrecognized, [], detail);
        assert.equal(parsed.isFullyRecognized, true, detail);
    }
});

test('locates normalized quotes in the original curly-quoted text', () => {
    const locator = new TextLocator('Return it under its owner\u2019s control.', 'Test');
    assert.deepEqual(locator.locate('its owner\'s control'), { start: 16, end: 35 });
});
