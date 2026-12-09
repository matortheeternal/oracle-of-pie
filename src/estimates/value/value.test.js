import assert from 'node:assert/strict';
import test from 'node:test';
import { Oracle } from '../../index.js';

const oracle = new Oracle();
const GATED_BOLT = 'If you control twenty or more artifacts, '
    + '~ deals 6 damage to any target.';

function parse(typeLine, manaCost, text) {
    return oracle.parseFace({ name: 'Probe Card', typeLine, manaCost, text });
}

function valueOf(parsed, feature) {
    return parsed.estimateFeatures.get(feature) ?? 0;
}

test('repeatable removal earns value for each expected use', () => {
    const parsed = parse('Artifact', '{1}', '{T}: Destroy target nonland permanent.');
    assert.equal(valueOf(parsed, 'value:interaction'), 3);
});

test('one-shot removal earns one use per mana', () => {
    const parsed = parse('Instant', '{1}{B}{B}', 'Destroy target creature.');
    assert.equal(valueOf(parsed, 'value:interaction'), 1 / 3);
});

test('a modal spell counts its best mode', () => {
    const text = 'Choose one —\n• Destroy target artifact.\n• Destroy target creature.';
    const parsed = parse('Sorcery', '{1}{B}', text);
    assert.equal(valueOf(parsed, 'value:interaction'), 1 / 2);
});

test('abilities that share the tap symbol count once', () => {
    const parsed = parse('Creature — Elf', '{G}', '{T}: Add {G}.\n{T}: Add {R}.');
    assert.equal(valueOf(parsed, 'value:mana'), 3);
});

test('a demanding condition removes most of the value', () => {
    const parsed = parse('Instant', '{R}', GATED_BOLT);
    assert.ok(valueOf(parsed, 'value:conditionLoss') > 0.9);
});

test('flags value beyond printed cards', () => {
    const parsed = parse('Artifact', '{1}', '{T}: Destroy target nonland permanent.');
    assert.deepEqual(parsed.canonFit.directions, ['above']);
});

test('flags an effect that is rarely active', () => {
    assert.deepEqual(parse('Instant', '{R}', GATED_BOLT).canonFit.directions, ['below']);
});

test('ordinary removal is canon-like', () => {
    const parsed = parse('Instant', '{1}{B}{B}', 'Destroy target creature.');
    assert.ok(parsed.canonFit.isCanonLike);
});

test('non-creature removal does not count as creature interaction value', () => {
    const parsed = parse('Instant', '{1}{G}', 'Destroy target artifact or enchantment.');
    assert.equal(valueOf(parsed, 'value:interaction'), 0);
});
