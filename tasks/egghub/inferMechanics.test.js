import assert from 'node:assert/strict';
import test from 'node:test';
import { inferMechanics, Oracle } from '../../src/index.js';

const CARDS = [
    { name: 'A', faces: [{ rulesText: 'Crystallize. (Create a Kos token.)' }] },
    { name: 'B', faces: [{ rulesText: 'Crystallize. (Create a Kos token.)' }] },
    { name: 'Kos, Mother of the Nightmare', faces: [{ typeLine: 'Token Enchantment' }] }
];

test('suggests clean drafts and links short token names to the set dictionary', () => {
    const definitions = inferMechanics(CARDS);
    assert.deepEqual(definitions.actions, [{
        name: 'Crystallize', reminder: 'Create a Kos token.'
    }]);
    const parsed = new Oracle({ definitions }).parseText('Crystallize.');
    const tokenEffects = [...parsed.walk()].map(([node]) => node)
        .filter(node => node.constructor.name === 'CreateTokenEffect');
    const [kos] = tokenEffects[0].tokenDefinitions;
    assert.equal(kos.name, 'Kos, Mother of the Nightmare');
    assert.equal(kos.typeLine, 'Token Enchantment');
    const debug = inferMechanics(CARDS, { includeEvidence: true });
    assert.deepEqual(debug.actions[0].examples, ['A', 'B']);
});

function card(name, rulesText) {
    return { name, faces: [{ rulesText }] };
}

test('harvests ability words written with hyphens or en dashes', () => {
    const chapters = 'I - Draw a card.\nII - Draw a card.\nSorcery - Draw a card.';
    const cards = [
        card('A', 'Swarm - Whenever one or more tokens you control enter, scry 1.'),
        card('B', 'Swarm – Whenever one or more tokens you control enter, draw a card.'),
        card('C', chapters),
        card('D', chapters)
    ];
    assert.deepEqual(inferMechanics(cards).abilityWords, [{ name: 'Swarm' }]);
});

test('keeps a keyword whose name is also granted mid-sentence', () => {
    const keyword = 'Absorb 1 (If a source would deal damage to this creature, '
        + 'prevent 1 of that damage.)';
    const granted = 'Target creature gets +0/+1 and absorb 1. (If a source would deal '
        + 'damage to that creature, prevent 1 of that damage.)';
    const cards = [
        card('A', keyword), card('B', keyword), card('C', keyword),
        card('D', granted), card('E', granted)
    ];
    const { keywords, actions } = inferMechanics(cards);
    assert.deepEqual(keywords.map(({ name }) => name), ['Absorb']);
    assert.deepEqual(actions, []);
});

test('leaves canon keyword actions to the parser', () => {
    const clue = '(Create a Clue token. It\'s an artifact with '
        + '"{2}, Sacrifice this token: Draw a card.")';
    const cards = [
        card('A', `When this creature enters, investigate. ${clue}`),
        card('B', `Its controller investigates. ${clue}`)
    ];
    assert.deepEqual(inferMechanics(cards).actions, []);
});

test('ignores canon exhaust abilities and collapses combined reminder variants', () => {
    const cards = [
        { name: 'A', faces: [{
            rulesText: 'Exhaust — {2}{U}: Draw a card. '
                + '(Activate each exhaust ability only once.)'
        }] },
        { name: 'B', faces: [{
            rulesText: 'Exhaust — {3}{G}: Draw two cards. '
                + '(Extra text. Activate each exhaust ability only once.)'
        }] },
        { name: 'C', faces: [{ rulesText: 'Glimmer (Draw a card.)' }] },
        { name: 'D', faces: [{ rulesText: 'Glimmer (Other reminder. Draw a card.)' }] }
    ];
    const { keywords } = inferMechanics(cards);
    assert.deepEqual(keywords.map(k => k.name), ['Glimmer']);
    assert.equal(keywords[0].reminder, 'Draw a card.');
    assert.equal(keywords[0].reminders, undefined);
});
