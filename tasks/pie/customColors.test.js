import assert from 'node:assert/strict';
import test from 'node:test';
import { CardColors, ColorTiers, Oracle, PieInspector } from '../../src/index.js';

function face(text, colors, manaCost = '') {
    const parsed = new Oracle().parseFace({
        name: 'Custom color test', text, typeLine: 'Instant'
    });
    return [{ parsed, colors: new CardColors({ colors, manaCost }) }];
}

function flagsFor(inspectionId, overrides, faces) {
    const inspector = new PieInspector({ overrides });
    return inspector.inspect(faces)
        .filter(flag => flag.attribution.inspection.id === inspectionId);
}

test('unconfigured custom colors are left unjudged in monocolor and gold cards', () => {
    const silverRemoval = face('Destroy target creature.', ['I'], '{1}{I}');
    const goldRemoval = face('Destroy target creature.', ['U', 'I'], '{U}{I}');
    assert.deepEqual(flagsFor('destroy-creature', {}, silverRemoval), []);
    assert.deepEqual(flagsFor('destroy-creature', {}, goldRemoval), []);
});

test('configured custom color tiers are judged in monocolor and gold cards', () => {
    const silverRemoval = face('Destroy target creature.', ['I'], '{1}{I}');
    const goldRemoval = face('Destroy target creature.', ['U', 'I'], '{U}{I}');
    const disallowed = { 'destroy-creature': { tiers: { I: 'none' } } };
    const allowed = { 'destroy-creature': { tiers: { I: 'primary' } } };

    const monoFlags = flagsFor('destroy-creature', disallowed, silverRemoval);
    assert.deepEqual(monoFlags.map(flag => flag.offending), [['I']]);
    assert.deepEqual(monoFlags.map(flag => flag.severity), ['warning']);
    assert.deepEqual(flagsFor('destroy-creature', allowed, silverRemoval), []);

    const goldFlags = flagsFor('destroy-creature', disallowed, goldRemoval);
    assert.deepEqual(goldFlags.map(flag => flag.offending), [['U', 'I']]);
    assert.deepEqual(flagsFor('destroy-creature', allowed, goldRemoval), []);
});

test('custom hybrid mana costs judge each payment option', () => {
    const hybridRemoval = face('Destroy target creature.', ['U', 'I'], '{U/I}');
    assert.equal(hybridRemoval[0].colors.isHybrid, true);
    assert.deepEqual(
        hybridRemoval[0].colors.paymentOptions.map(option => option.colors),
        [['U'], ['I']]
    );

    const unconfigured = flagsFor('destroy-creature', {}, hybridRemoval);
    assert.deepEqual(unconfigured.map(flag => flag.offending), [['U']]);

    const silverBreak = flagsFor('destroy-creature', {
        'destroy-creature': { tiers: { I: 'none' } }
    }, hybridRemoval);
    assert.deepEqual(silverBreak.map(flag => flag.offending), [['U', 'I']]);
});

test('custom color phyrexian costs stay monocolor', () => {
    const colors = new CardColors({ colors: ['I'], manaCost: '{I/P}' });
    assert.equal(colors.isMonocolored, true);
    assert.equal(colors.isHybrid, false);
});

test('ColorTiers preserves custom colors through loosening and serialization', () => {
    const base = ColorTiers.fromNames({ W: 'none', I: 'none' }, 'base');
    const floor = ColorTiers.fromNames({ I: 'secondary' }, 'floor');
    const combined = base.loosenedBy(floor);
    assert.equal(combined.tierOf('I').name, 'secondary');
    assert.equal(combined.sourceOf('I'), 'floor');
    assert.equal(combined.toJSON().I, 'secondary');
});
