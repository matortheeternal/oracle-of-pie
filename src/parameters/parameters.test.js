import assert from 'node:assert/strict';
import test from 'node:test';
import {
    CostParameter,
    NumberParameter,
    Oracle,
    PowerToughnessParameter,
    QualityParameter,
    TypeParameter,
    parseParameters
} from '../index.js';

function keywordFrom(text) {
    const parsed = new Oracle().parseFace({ text });
    return parsed.text.abilities[0].keywords.keywords[0];
}

test('parses typed parameters for multi-slot keywords', () => {
    const suspend = keywordFrom('Suspend 3—{1}{U}');
    assert.equal(suspend.typedParameters.length, 2);
    assert(suspend.typedParameters[0].parameter instanceof NumberParameter);
    assert.equal(suspend.typedParameters[0].parameter.value, 3);
    assert(suspend.typedParameters[1].parameter instanceof CostParameter);
    assert.equal(suspend.typedParameters[1].parameter.raw, '{1}{U}');

    const prototype = keywordFrom('Prototype {1}{W} — 2/2');
    assert.equal(prototype.typedParameters.length, 2);
    assert(prototype.typedParameters[0].parameter instanceof CostParameter);
    assert.equal(prototype.manaParameter, '{1}{W}');
    assert(prototype.typedParameters[1].parameter instanceof PowerToughnessParameter);
    assert.equal(prototype.typedParameters[1].parameter.raw, '2/2');
});

test('parses imperative ward costs and quality lists as typed parameters', () => {
    const ward = keywordFrom('Ward—Sacrifice a creature.');
    assert.equal(ward.typedParameters.length, 1);
    assert(ward.typedParameters[0].parameter instanceof CostParameter);
    assert.equal(ward.typedParameters[0].parameter.thirdPerson, 'sacrifices a creature');

    const protection = keywordFrom('Protection from white, from blue, and from black');
    assert.equal(protection.typedParameters.length, 1);
    assert(protection.typedParameters[0].parameter instanceof QualityParameter);
    assert.equal(
        protection.typedParameters[0].parameter.disjunction,
        'white, blue, or black'
    );
});

test('parses type + number and type + cost combinations', () => {
    const devour = keywordFrom('Devour artifact 2');
    assert.equal(devour.typedParameters.length, 2);
    assert(devour.typedParameters[0].parameter instanceof TypeParameter);
    assert.equal(devour.typedParameters[0].parameter.plural, 'artifacts');
    assert(devour.typedParameters[1].parameter instanceof NumberParameter);

    const equip = keywordFrom('Equip legendary creature {2}');
    assert.equal(equip.typedParameters.length, 2);
    assert(equip.typedParameters[0].parameter instanceof TypeParameter);
    assert(equip.typedParameters[1].parameter instanceof CostParameter);
});

test('parseParameters handles standalone keyword parameter lines', () => {
    const { parameters, remaining } = parseParameters('Orcs 3');
    assert.equal(remaining, '');
    assert.equal(parameters.length, 2);
    assert.equal(parameters[0].key, 'type');
    assert.equal(parameters[0].parameter.singular, 'Orc');
    assert.equal(parameters[1].key, 'number');
    assert.equal(parameters[1].parameter.word, 'three');
});
