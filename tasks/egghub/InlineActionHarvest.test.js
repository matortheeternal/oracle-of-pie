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

test('harvests inline actions after cost commas, pronouns, and To-reminders', () => {
    const harvest = new InlineActionHarvest(new Oracle());
    const reminder = 'To entertain, a player sacrifices a nonland permanent, '
        + 'discards a card, or exiles four cards from their graveyard.';
    harvest.addLine(
        `As an additional cost to cast this spell, entertain. (${reminder})`, 'One'
    );
    harvest.addLine(
        `When this creature enters, it deals 3 damage unless they entertain. `
        + `(${reminder})`, 'Two'
    );
    harvest.addLine(
        `Whenever a player entertains, create a 2/1 red Devil creature token. `
        + `(${reminder})`, 'Three'
    );
    const [entertain] = harvest.definitions;
    assert.equal(entertain.name, 'Entertain');
    assert.equal(entertain.cards, 3);
    assert.equal(entertain.reminder, reminder);
});

test('harvests typed numbered actions with {type} and {number} placeholders', () => {
    const harvest = new InlineActionHarvest(new Oracle());
    harvest.addLine(
        'When this creature enters, hybridize Bird 1. Then put a flying counter on '
        + 'the hybridized creature. (You may put a +1/+1 counter on a creature. '
        + 'It\'s also a Bird. If you don\'t, create a 0/0 green and blue Bird Mutant '
        + 'creature token with those counters on it.)', 'One'
    );
    harvest.addLine(
        '{5}: Hybridize Ox 2. (You may put two +1/+1 counters on a creature. '
        + 'It\'s also an Ox. If you don\'t, create a 0/0 green and blue Ox Mutant '
        + 'creature token with those counters on it.)', 'Two'
    );
    const [hybridize] = harvest.definitions;
    assert.equal(hybridize.name, 'Hybridize');
    assert.equal(hybridize.cards, 2);
    assert.ok(hybridize.reminders.some(text => text.includes('{number} +1/+1 counters')));
    assert.ok(hybridize.reminders.some(text => text.includes('a +1/+1 counter')));
    assert.ok(hybridize.reminders.every(text => text.includes('a {type}.')));
});

test('harvests triggered event actions with declarative reminders', () => {
    const harvest = new InlineActionHarvest(new Oracle());
    const surge3 = 'You spellsurge 3 as you spend your third total mana to cast '
        + 'instant and sorcery spells during a turn.';
    harvest.addLine(`Whenever you spellsurge 3, draw a card. (${surge3})`, 'One');
    harvest.addLine(`Whenever you spellsurge 3, scry 1. (${surge3})`, 'Two');
    const [spellsurge] = harvest.definitions;
    assert.equal(spellsurge.name, 'Spellsurge 3');
    assert.equal(spellsurge.reminder, surge3);
    assert.equal(spellsurge.cards, 2);
});
