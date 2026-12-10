import assert from 'node:assert/strict';
import test from 'node:test';
import OwnedStep from './OwnedStep.js';

function ownedStep(text) {
    const match = OwnedStep.match(null, text);
    return new OwnedStep(null, match, text);
}

test('reads the turn owner from scoped owned steps', () => {
    assert.equal(ownedStep('each upkeep on your turn').turnOwner, 'your');
    assert.equal(
        ownedStep('the end step of enchanted creature\'s controller').turnOwner,
        'enchanted creature\'s controller'
    );
    assert.equal(ownedStep('each opponent\'s upkeep').turnOwner, 'each opponent\'s');
    assert.equal(ownedStep('the next end step').turnOwner, null);
});
