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

test('measures damage at its guaranteed amount', () => {
    const features = featuresOf({
        typeLine: 'Instant', manaCost: '{R}',
        text: 'This spell deals 2 damage to target creature.\n'
            + 'Delirium — This spell deals 6 damage instead if there are four or more '
            + 'card types among cards in your graveyard.'
    });
    assert.equal(features.get('amount:damage'), Math.log1p(2));
});

test('counts strict colored pips', () => {
    const features = featuresOf({ manaCost: '{1}{W}{W}{W/U}' });
    assert.equal(features.get('cost:coloredPips'), 2);
    assert.equal(features.get('cost:heaviestColor'), 2);
});

test('counts pips past two in one color as excess', () => {
    const features = featuresOf({ manaCost: '{B}{B}{B}{B}{B}{B}' });
    assert.equal(features.get('cost:heaviestColor'), 2);
    assert.equal(features.get('cost:excessPips'), 4);
});

test('rates interaction by how little it costs', () => {
    const features = featuresOf({
        typeLine: 'Instant', manaCost: '{1}{B}', text: 'Destroy target creature.'
    });
    assert.equal(features.get('rate:interactionPerMana'), 0.5);
});

test('prices tokens behind an additional cost at the full cost', () => {
    const features = featuresOf({
        typeLine: 'Creature — Bird', manaCost: '{2}{U}', power: '1', toughness: '1',
        text: 'Offspring {3} (You may pay an additional {3} as you cast this spell. '
            + 'If you do, when this creature enters, create a 1/1 token copy of it.)'
    });
    assert.equal(features.get('stat:statsPerMana'), 2 / 3 + 2 / 6);
});

test('counts a token for the destroyed creature\'s controller as a drawback', () => {
    const features = featuresOf({
        typeLine: 'Instant', manaCost: '{U}',
        text: 'Destroy target creature. That creature\'s controller creates a 3/3 green '
            + 'Frog Lizard creature token.'
    });
    assert.equal(features.has('amount:tokens'), false);
    assert.equal(features.get('drawback:opponentBenefits'), 1);
});

test('does not treat symmetric card draw as a drawback', () => {
    const features = featuresOf({ text: 'Each player draws two cards.' });
    assert.equal(features.has('drawback:opponentBenefits'), false);
});

test('keeps only the most specific tag of a family', () => {
    const features = featuresOf({
        typeLine: 'Enchantment', manaCost: '{2}{U}',
        text: 'At the beginning of your upkeep, draw a card.'
    });
    assert.equal(features.get('tag:repeatable-pure-draw'), 1);
    assert.equal(features.has('tag:draw-engine'), false);
    assert.equal(features.has('tag:draw'), false);
});

test('ignores disabling entries that only affect opponents', () => {
    const features = featuresOf({
        typeLine: 'Enchantment',
        text: 'Artifacts and creatures your opponents control enter with a stun counter'
            + ' on them.'
    });
    assert.equal(features.has('drawback:entersDisabled'), false);
});

test('counts +1/+1 counters a creature enters with as part of its body', () => {
    const features = featuresOf({
        typeLine: 'Creature — Horror', manaCost: '{2}{G}', power: '0', toughness: '0',
        text: 'This creature enters with three +1/+1 counters on it.'
    });
    assert.equal(features.get('stat:power'), 3);
    assert.equal(features.get('stat:powerOverManaValue'), 0);
    assert.equal(features.get('stat:statsPerMana'), 2);
});

test('leaves the body unknown when it enters with X counters', () => {
    const features = featuresOf({
        typeLine: 'Creature — Hydra', manaCost: '{X}{G}', power: '0', toughness: '0',
        text: 'This creature enters with X +1/+1 counters on it.'
    });
    assert.equal(features.get('stat:power'), null);
});

test('nets discards against cards drawn', () => {
    const loot = featuresOf({ text: 'Draw five cards, then discard five cards.' });
    const filter = featuresOf({ text: 'Draw two cards, then discard a card.' });
    assert.equal(loot.has('amount:cardsDrawn'), false);
    assert.equal(filter.get('size:cardsDrawn'), 1);
});

test('scopes broad removal features to removal that hits creatures', () => {
    const narrow = featuresOf({
        typeLine: 'Creature — Bird', manaCost: '{2}{W}', power: '2', toughness: '2',
        text: 'Flying\nWhen this creature enters, exile target enchantment.'
    });
    const broad = featuresOf({
        typeLine: 'Instant', manaCost: '{2}{W}', text: 'Exile target creature.'
    });
    assert.equal(narrow.get('tag:removal-enchantment'), 1);
    assert.equal(narrow.has('tag:removal-exile'), false);
    assert.equal(narrow.has('tag:spot-removal'), false);
    assert.equal(narrow.has('rate:interactionPerMana'), false);
    assert.equal(broad.get('tag:removal-exile'), 1);
    assert.equal(broad.get('tag:spot-removal'), 1);
    assert.equal(broad.get('rate:interactionPerMana'), 1 / 3);
});
