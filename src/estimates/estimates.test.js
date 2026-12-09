import assert from 'node:assert/strict';
import test from 'node:test';
import { Oracle } from '../index.js';
import CardEstimate from './CardEstimate.js';
import estimateModelFor from './predictors/index.js';

const oracle = new Oracle();

function speedOf(face) {
    return oracle.parseFace(face).speed;
}

const TEST_MODEL = estimateModelFor({
    type: 'linear',
    intercept: 1,
    weights: {
        'tag:example': { weight: 2, mean: 0.5 },
        'stat:power': { weight: 1, mean: 2 }
    }
});

test('reads mana value and printed stats from face input', () => {
    const { printed } = oracle.parseFace({
        typeLine: 'Creature — Bear', manaCost: '{1}{G}', power: '2', toughness: '*'
    }).card;
    assert.equal(printed.manaValue, 2);
    assert.equal(printed.powerValue, 2);
    assert.equal(printed.toughnessValue, null);
});

test('leaves mana value unknown without a mana cost', () => {
    assert.equal(oracle.parseFace({ typeLine: 'Instant' }).card.printed.manaValue, null);
});

test('scores each weight relative to its mean', () => {
    const features = new Map([['tag:example', 1], ['stat:power', 4]]);
    assert.equal(new CardEstimate(features, TEST_MODEL).value, 1 + 2 * 0.5 + 1 * 2);
});

test('treats an unknown stat as typical and an absent feature as zero', () => {
    const features = new Map([['stat:power', null]]);
    assert.equal(new CardEstimate(features, TEST_MODEL).value, 1 + 2 * -0.5);
});

test('lists present factors by impact', () => {
    const features = new Map([['tag:example', 1], ['stat:power', 5]]);
    const { factors } = new CardEstimate(features, TEST_MODEL);
    const names = factors.map(factor => factor.feature);
    assert.deepEqual(names, ['stat:power', 'tag:example']);
});

test('rates an aggressive creature faster than a defensive one', () => {
    const raider = speedOf({
        typeLine: 'Creature — Goblin', manaCost: '{1}{R}', power: '3', toughness: '1',
        text: 'Haste\nWhenever ~ attacks, it deals 1 damage to each opponent.'
    });
    const wall = speedOf({
        typeLine: 'Creature — Wall', manaCost: '{1}{U}', power: '0', toughness: '5',
        text: 'Defender\nWhen ~ enters, draw a card, then discard a card.'
    });
    assert.ok(raider.value < wall.value);
});

test('scores a creature without printed stats', () => {
    const speed = speedOf({ typeLine: 'Creature — Goblin', text: 'Haste' });
    assert.equal(typeof speed.value, 'number');
    assert.ok(!speed.factors.some(factor => factor.feature.startsWith('stat:')));
});

test('reads colors from the mana cost when printed colors are missing', () => {
    const face = { typeLine: 'Instant', manaCost: '{1}{R}', text: 'Draw a card.' };
    const features = oracle.parseFace(face).estimateFeatures;
    assert.equal(features.get('color:R'), 1);
    assert.equal(features.get('color:U'), 0);
});

test('reads rarity from face input', () => {
    const face = {
        typeLine: 'Instant', manaCost: '{R}', rarity: 'Mythic', text: 'Draw a card.'
    };
    const features = oracle.parseFace(face).estimateFeatures;
    assert.equal(features.get('rarity:mythic'), 1);
    assert.equal(features.get('rarity:common'), 0);
});

test('estimates win rate alongside speed', () => {
    const face = { typeLine: 'Sorcery', manaCost: '{2}{B}', text: 'Draw two cards.' };
    const parsed = oracle.parseFace(face);
    assert.equal(typeof parsed.winRate.value, 'number');
    assert.equal(typeof parsed.speed.value, 'number');
});

test('ignores rarity when estimating win rate', () => {
    const face = { typeLine: 'Sorcery', manaCost: '{2}{B}', text: 'Draw two cards.' };
    const common = oracle.parseFace({ ...face, rarity: 'Common' }).winRate;
    const mythic = oracle.parseFace({ ...face, rarity: 'Mythic' }).winRate;
    assert.equal(common.value, mythic.value);
    assert.ok(!mythic.factors.some(factor => factor.feature.startsWith('rarity:')));
});

test('does not rate noncreature lands', () => {
    const speed = speedOf({ typeLine: 'Land', text: '{T}: Add {G}.' });
    assert.equal(speed.value, null);
    assert.deepEqual(speed.factors, []);
});
