import assert from 'node:assert/strict';
import test from 'node:test';
import { Oracle } from '../../index.js';
import { TWO_SPELLS } from './TwoSpellLayout.js';

const oracle = new Oracle();

const CREATURE = {
    name: 'Bookish Bear', typeLine: 'Creature — Bear', manaCost: '{3}{G}',
    power: '4', toughness: '4', text: ''
};
const SPELL = {
    name: 'Study Hall', typeLine: 'Sorcery — Adventure', manaCost: '{1}{G}',
    text: 'Draw two cards.'
};

function featuresOf(layout) {
    return oracle.parseCard({ layout, faces: [CREATURE, SPELL] }).estimateFeatures;
}

test('an adventure counts its spell as a second card', () => {
    const features = featuresOf('adventure');
    assert.equal(features.get(TWO_SPELLS), 1);
    assert.ok(features.get('amount:cardsDrawn') > 0);
});

test('a two-spell card keeps the main face body and types', () => {
    const features = featuresOf('adventure');
    assert.equal(features.get('type:creature'), 1);
    assert.equal(features.get('type:sorcery'), 0);
    assert.equal(features.get('stat:power'), 4);
});

test('a transforming card is estimated from its front face', () => {
    const features = featuresOf('transform');
    assert.equal(features.has(TWO_SPELLS), false);
    assert.equal(features.has('amount:cardsDrawn'), false);
});

test('a card-level estimate rates the main face', () => {
    const parsed = oracle.parseCard({ layout: 'adventure', faces: [CREATURE, SPELL] });
    assert.equal(typeof parsed.winRate.value, 'number');
    assert.equal(parsed.card.name, 'Bookish Bear');
});
