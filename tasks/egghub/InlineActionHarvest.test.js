import assert from 'node:assert/strict';
import test from 'node:test';
import { Oracle } from '../../src/index.js';
import InlineActionHarvest from '../../src/inference/InlineActionHarvest.js';

const CRYSTALLIZE = 'Put a +1/+1 counter on a creature you control or create a Treasure';

test('harvests a repeated inline action and expands reminderless uses', () => {
    const harvest = new InlineActionHarvest(new Oracle());
    harvest.addLine(`When this creature enters, crystallize. (${CRYSTALLIZE}.)`, 'One');
    harvest.addLine(`Crystallize. (${CRYSTALLIZE} token.)`, 'Two');
    const actions = harvest.definitions;
    assert.deepEqual(actions.map(action => action.name), ['Crystallize']);
    const oracle = new Oracle({ definitions: { actions } });
    const parsed = oracle.parseText('When this creature enters, crystallize.');
    assert.equal(parsed.isRecognized, true);
    const expanded = [...parsed.walk()].filter(([, context]) => context.expansion);
    assert.ok(expanded.some(([node]) => node.constructor.name === 'PutCountersEffect'));
    assert.ok(expanded.some(([node]) => node.constructor.name === 'CreateTokenEffect'));
});

test('rejects contradictory inline reminders', () => {
    const harvest = new InlineActionHarvest(new Oracle());
    harvest.addLine('Crystallize. (Draw a card.)', 'One');
    harvest.addLine('Crystallize. (Draw a card.)', 'Two');
    harvest.addLine('Crystallize. (Create a Treasure token.)', 'Three');
    assert.deepEqual(harvest.definitions, []);
});

test('ignores card types and activated ability reminders', () => {
    const harvest = new InlineActionHarvest(new Oracle());
    for (const name of ['One', 'Two']) {
        harvest.addLine('Destroy target artifact or enchantment. (Draw a card.)', name);
        harvest.addLine('Reincarnate. ({R}: Draw a card.)', name);
    }
    assert.deepEqual(harvest.definitions, []);
});

test('never harvests core Magic verbs as custom actions', () => {
    const harvest = new InlineActionHarvest(new Oracle());
    for (const name of ['One', 'Two']) {
        harvest.addLine('Add a card from your bestiary. (Draw a card.)', name);
        harvest.addLine('Discard. (Exile the top card of your library.)', name);
        harvest.addLine('Return. (Exile this card.)', name);
    }
    assert.deepEqual(harvest.definitions, []);
});

const SUPPRESS = 'look at the top {count} cards of target player\'s library and choose '
    + 'one. Put that card on top of their library and the rest into their graveyard.';
const SUPPRESS_TEMPLATE = `To {keyword}, ${SUPPRESS.replace('{count}', '{number}')}`;

function suppressLine(prefix, amount, count) {
    const reminder = `To suppress ${amount}, ${SUPPRESS.replace('{count}', count)}`;
    return `${prefix}suppress ${amount}. (${reminder})`;
}

test('harvests a numbered action and templates its amount', () => {
    const harvest = new InlineActionHarvest(new Oracle());
    harvest.addLine(suppressLine('Target player loses 2 life. ', 4, 'four'), 'One');
    harvest.addLine(suppressLine('- ', 2, 'two'), 'Two');
    harvest.addLine(suppressLine('When this creature enters, ', 'X', 'X')
        .replace('X.', 'X, where X is its power.'), 'Three');
    const [suppress] = harvest.definitions;
    assert.equal(suppress.name, 'Suppress');
    assert.equal(suppress.reminder, SUPPRESS_TEMPLATE);
    assert.equal(suppress.cards, 3);
    const oracle = new Oracle({ definitions: { actions: [suppress] } });
    assert.equal(oracle.parseText('Draw a card, then suppress 3.').isRecognized, true);
});

test('tolerates a rare stale reminder wording', () => {
    const harvest = new InlineActionHarvest(new Oracle());
    for (const name of ['One', 'Two', 'Three', 'Four', 'Five'])
        harvest.addLine(suppressLine('', 2, 'two'), name);
    harvest.addLine('suppress 2. (Look at the top two cards of target player\'s '
        + 'library. Put one of them into their graveyard.)', 'Six');
    const [suppress] = harvest.definitions;
    assert.equal(suppress.reminder, SUPPRESS_TEMPLATE);
    assert.equal(suppress.reminders, undefined);
});

test('does not fold objects or repetitions into multi-word action names', () => {
    const harvest = new InlineActionHarvest(new Oracle());
    for (const name of ['One', 'Two']) {
        harvest.addLine('Torment target player. '
            + '(They lose 3 life unless they discard a card.)', name);
        harvest.addLine('Chronicle twice. (Draw a card, then discard a card.)', name);
        harvest.addLine('Aetherize scion of storms. (To aetherize, create a token '
            + 'that\'s a copy of it, then exile that token.)', name);
    }
    const names = harvest.definitions.map(action => action.name);
    assert.equal(names.some(name => name.includes(' ')), false);
});
