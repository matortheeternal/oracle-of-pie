import assert from 'node:assert/strict';
import test from 'node:test';
import { Oracle } from '../../index.js';

const oracle = new Oracle();

function featuresOf(face) {
    const card = { name: 'Test Card', typeLine: 'Sorcery', ...face };
    return oracle.parseFace(card).estimateFeatures;
}

test('measures the tokens a card creates for you', () => {
    const text = 'Create two 1/1 white Spirit creature tokens with flying.';
    const features = featuresOf({ text });
    assert.equal(features.get('amount:tokens'), Math.log1p(2));
    assert.equal(features.get('amount:tokenStats'), Math.log1p(4));
});

test('counts tokens an opponent receives as a drawback', () => {
    const features = featuresOf({
        typeLine: 'Instant',
        text: 'Exile target creature. Its controller creates a 4/4 blue Elemental '
            + 'creature token.'
    });
    assert.equal(features.has('amount:tokens'), false);
    assert.equal(features.get('drawback:opponentBenefits'), 1);
});

test('treats target player as a choice you make', () => {
    const features = featuresOf({ text: 'Target player draws two cards.' });
    assert.equal(features.get('amount:cardsDrawn'), Math.log1p(2));
    assert.equal(features.has('drawback:opponentBenefits'), false);
});

test('flags a creature that enters with stun counters', () => {
    const features = featuresOf({
        typeLine: 'Creature — Kraken', manaCost: '{3}{U}{U}', power: '9', toughness: '9',
        text: 'This creature enters tapped with nine stun counters on it.'
    });
    assert.equal(features.get('drawback:entersDisabled'), 1 + Math.log1p(9));
});

test('doubles effective power for double strike', () => {
    const features = featuresOf({
        typeLine: 'Creature — Soldier', manaCost: '{3}{W}', power: '2', toughness: '4',
        text: 'Double strike'
    });
    assert.equal(features.get('stat:effectivePower'), 4);
    assert.equal(features.get('stat:statsPerMana'), 1.5);
});

test('separates lasting stat boosts from temporary ones', () => {
    const aura = featuresOf({
        typeLine: 'Enchantment — Aura',
        text: 'Enchant creature\nEnchanted creature gets +2/+2.'
    });
    const trick = featuresOf({
        typeLine: 'Instant', text: 'Target creature gets +3/+3 until end of turn.'
    });
    assert.equal(aura.get('amount:lastingBoost'), Math.log1p(4));
    assert.equal(trick.get('amount:temporaryBoost'), Math.log1p(6));
});

test('recognizes mana of any color as fixing', () => {
    const text = '{T}: Add one mana of any color.';
    const features = featuresOf({ typeLine: 'Artifact', text });
    assert.equal(features.get('mana:anyColor'), 1);
});

test('marks payoffs that depend on your creature types', () => {
    const text = 'Other Merfolk you control get +1/+1.';
    const features = featuresOf({ typeLine: 'Creature — Merfolk', text });
    assert.equal(features.get('condition:ownSubtype'), 1);
});
