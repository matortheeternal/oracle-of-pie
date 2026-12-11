import assert from 'node:assert/strict';
import test from 'node:test';
import {
    CANON_ABILITY_WORDS,
    Oracle,
    canonBatchRemindersFor,
    canonRemindersFor,
    canonTokenRemindersFor,
    detectReminderTemplate,
    inferMechanics,
    parseKeywordLineContext,
    renderReminderSegments,
    renderReminderTemplate
} from '../index.js';

test('detects and renders Ward for mana and imperative costs', () => {
    const context = parseKeywordLineContext('Ward', '{2}');
    const template = detectReminderTemplate(
        'Whenever this creature becomes the target of a spell or ability an opponent '
        + 'controls, counter it unless that player pays {2}.',
        context
    );
    assert.equal(
        template,
        'Whenever this creature becomes the target of a spell or ability an opponent '
        + 'controls, counter it unless that player {cost}.'
    );
    const sacrifice = parseKeywordLineContext('Ward', 'Sacrifice a creature');
    assert.equal(
        renderReminderTemplate(template, sacrifice),
        'Whenever this creature becomes the target of a spell or ability an opponent '
        + 'controls, counter it unless that player sacrifices a creature.'
    );
});

test('renders number placements for words, digits, multipliers, and mana symbols', () => {
    const mobilize = 'Create {number} tapped and attacking 1/1 red Warrior creature '
        + 'tokens. Sacrifice them at the beginning of the next end step.';
    assert.equal(
        renderReminderTemplate(mobilize, parseKeywordLineContext('Mobilize', '3')),
        'Create three tapped and attacking 1/1 red Warrior creature tokens. '
        + 'Sacrifice them at the beginning of the next end step.'
    );

    const custom = 'Exile {number} Relics from your graveyard.';
    assert.equal(
        renderReminderTemplate(custom, parseKeywordLineContext('Unearth', '4')),
        'Exile four Relics from your graveyard.'
    );

    const devour = 'As this enters, you may sacrifice any number of {type}. '
        + 'This creature enters with {number} that many +1/+1 counters on it.';
    assert.equal(
        renderReminderTemplate(devour, parseKeywordLineContext('Devour', 'artifact 2')),
        'As this enters, you may sacrifice any number of artifacts. '
        + 'This creature enters with twice that many +1/+1 counters on it.'
    );

    const firebending = 'Whenever this creature attacks, add {number}{R}.';
    assert.equal(
        renderReminderTemplate(firebending, parseKeywordLineContext('Firebending', '3')),
        'Whenever this creature attacks, add {R}{R}{R}.'
    );
    assert.equal(
        renderReminderTemplate(firebending, parseKeywordLineContext('Firebending', 'X')),
        'Whenever this creature attacks, add X {R}.'
    );
});

test('preserves mana symbols and supports legacy {parameter} marker', () => {
    const oracle = new Oracle({
        definitions: {
            keywords: [{
                name: 'Siphon',
                reminder: '{T}: Each opponent loses {parameter} life and you draw '
                    + '{parameter} cards.'
            }]
        }
    });
    const parsed = oracle.parseFace({ text: 'Siphon 2' });
    const keyword = parsed.text.abilities[0].keywords.keywords[0];
    const definition = oracle.definitions.keywords.definitionFor('siphon');
    assert.equal(
        definition.textFor(keyword),
        '{T}: Each opponent loses 2 life and you draw two cards.'
    );
});

test('renders highlighted segments and handles type articles', () => {
    const template = '{cost}, Discard this card: Search your library for a {type} card.';
    const result = renderReminderSegments(
        template,
        parseKeywordLineContext('Islandcycling', '{2}')
    );
    assert.equal(
        result.text,
        '{2}, Discard this card: Search your library for an Island card.'
    );
    assert.deepEqual(
        result.segments.filter(segment => segment.key).map(segment => segment.key),
        ['cost', 'type']
    );
});

test('harvests separate singular variant for counted nouns and merges digit-only', () => {
    const grindCards = [
        { name: 'Card A',
            faces: [{ rulesText: 'Grind 2 (Target player mills two cards.)' }] },
        { name: 'Card B',
            faces: [{ rulesText: 'Grind 1 (Target player mills a card.)' }] }
    ];
    const grind = inferMechanics(grindCards).keywords[0];
    assert.equal(grind.name, 'Grind');
    assert.deepEqual(grind.reminders, [
        'Target player mills {number} cards.',
        'Target player mills a card.'
    ]);
    assert.deepEqual(grind.reminderForms, {
        'Target player mills a card.': 'singular'
    });

    const siphonCards = [
        { name: 'Card C',
            faces: [{ rulesText: 'Siphon 2 (Each opponent loses 2 life.)' }] },
        { name: 'Card D',
            faces: [{ rulesText: 'Siphon 1 (Each opponent loses 1 life.)' }] }
    ];
    const siphon = inferMechanics(siphonCards).keywords[0];
    assert.equal(siphon.name, 'Siphon');
    assert.equal(siphon.reminder, 'Each opponent loses {number} life.');
    assert.equal(siphon.reminders, undefined);
    assert.equal(siphon.reminderForms, undefined);
});

test('generalizes {self} when a keyword appears on multiple permanent types', () => {
    const cards = [
        { name: 'Creature A', faces: [{
            typeLine: 'Creature — Ooze',
            rulesText: 'Transfuse (Whenever another creature enters, you may move '
                + 'a counter from this creature onto it.)'
        }] },
        { name: 'Artifact B', faces: [{
            typeLine: 'Artifact',
            rulesText: 'Transfuse (Whenever another creature enters, you may move '
                + 'a counter from this artifact onto it.)'
        }] },
        { name: 'Enchantment C', faces: [{
            typeLine: 'Enchantment',
            rulesText: 'Transfuse (Whenever another creature enters, you may move '
                + 'a counter from this enchantment onto it.)'
        }] }
    ];
    const [transfuse] = inferMechanics(cards).keywords;
    assert.equal(transfuse.name, 'Transfuse');
    assert.equal(
        transfuse.reminder,
        'Whenever another creature enters, you may move a counter from '
        + 'this {self} onto it.'
    );
    assert.equal(transfuse.reminders, undefined);
});

test('harvests object-taking keyword actions and custom token reminders', () => {
    const archiveReminder = 'Exile a noncreature card from your graveyard. '
        + 'You may play it on a later turn.';
    const cards = [
        { name: 'Card A', faces: [{
            rulesText: `When this creature enters, archive a noncreature card. `
                + `(${archiveReminder})`
        }] },
        { name: 'Card B', faces: [{
            rulesText: `Archive up to two noncreature cards. `
                + `(To archive, ${archiveReminder[0].toLowerCase()}`
                + `${archiveReminder.slice(1)})`
        }] },
        { name: 'Card C', faces: [{
            rulesText: 'Create an Ichor token. '
                + '(It\'s an artifact with "{T}: Add one mana of any color.")'
        }] },
        { name: 'Card D', faces: [{
            rulesText: 'Create two Ichor tokens. '
                + '(They are artifacts with "{T}: Add one mana of any color.")'
        }] }
    ];
    const { actions, tokens } = inferMechanics(cards);
    assert.equal(actions.length, 1);
    assert.equal(actions[0].name, 'Archive');
    assert.equal(actions[0].takesObject, true);
    assert.equal(actions[0].reminders.length, 2);
    assert.deepEqual(actions[0].reminderTypes, {
        [archiveReminder]: 'standalone',
        [`To archive, ${archiveReminder[0].toLowerCase()}`
            + `${archiveReminder.slice(1)}`]: 'inline'
    });

    assert.equal(tokens.length, 1);
    assert.equal(tokens[0].name, 'Ichor');
    assert.equal(tokens[0].typeLine, 'Token Artifact — Ichor');
    assert.deepEqual(tokens[0].reminderForms, {
        'It\'s an artifact with "{T}: Add one mana of any color."': 'singular'
    });
});

test('normalizes curly quotes and extra spaces when harvesting reminders', () => {
    const cards = [
        { name: 'Card A', faces: [{
            rulesText: 'Create an Ichor token. '
                + '(It\u2019s an artifact  with \u201C{T}: Add {C}.\u201D)'
        }] },
        { name: 'Card B', faces: [{
            rulesText: 'Create an Ichor token. '
                + '(It\'s an artifact with "{T}: Add {C}.")'
        }] }
    ];
    const [ichor] = inferMechanics(cards).tokens;
    assert.equal(ichor.reminder, 'It\'s an artifact with "{T}: Add {C}."');
    assert.equal(ichor.reminders, undefined);
});

test('harvests multi-part parameters, prefixed abilities, and companion actions', () => {
    const cards = [
        { name: 'Ritual A', faces: [{
            rulesText: 'Ritual 3 — {U}{U} (Sacrifice creatures with mana value 3 or '
                + 'more and pay {U}{U}.)'
        }] },
        { name: 'Fusion A', faces: [{
            rulesText: 'Fusion {6}{B}{R} — A Zombie and a Dragon (Cast from outside '
                + 'the game by sacrificing the noted creatures.)'
        }] },
        { name: 'Rune A', faces: [{
            rulesText: 'Caryll Rune — Gets +3/+3. (Enchanted creature gains this.)'
        }] },
        { name: 'Rune B', faces: [{
            rulesText: 'Caryll Rune — Gets +2/+2. (Enchanted creature gains this.)'
        }] },
        { name: 'The Protagonist + Choose Your Protagonist', faces: [{
            typeLine: '', rulesText: 'Your protagonist has ward {1}.'
        }] },
        { name: 'Hero A', faces: [{
            typeLine: 'Creature', rulesText: 'When ~ enters, choose your protagonist.'
        }] },
        { name: 'Hero B', faces: [{
            typeLine: 'Creature', rulesText: 'When ~ enters, choose your protagonist.'
        }] }
    ];
    const { keywords, actions } = inferMechanics(cards);
    const byName = new Map(keywords.map(k => [k.name, k]));
    assert.equal(
        byName.get('Ritual').reminder,
        'Sacrifice creatures with mana value {number} or more and {cost}.'
    );
    assert.ok(byName.has('Fusion'));
    assert.ok(byName.has('Caryll Rune'));
    const protagonist = actions.find(a => a.name === 'Choose your protagonist');
    assert.ok(protagonist);
    assert.equal(protagonist.special, true);
    assert.equal(protagonist.linkedCard, 'The Protagonist + Choose Your Protagonist');
});

test('harvests custom ability words while ignoring canon ones', () => {
    const cards = [
        { name: 'Mage A', faces: [{
            rulesText: 'Spellcraft — Whenever you cast a spell, scry 1.'
        }] },
        { name: 'Mage B', faces: [{
            rulesText: 'Spellcraft — Whenever you cast a spell, draw a card.'
        }] },
        { name: 'Land A', faces: [{
            rulesText: 'Landfall — Whenever a land enters, gain 1 life.'
        }] },
        { name: 'Land B', faces: [{
            rulesText: 'Landfall — Whenever a land enters, draw a card.'
        }] }
    ];
    const { abilityWords } = inferMechanics(cards);
    assert.deepEqual(abilityWords, [{ name: 'Spellcraft' }]);
});

test('harvests custom batching terms while ignoring canon ones', () => {
    const cards = [
        { name: 'Sage', faces: [{
            rulesText: 'Whenever you cast a relic spell, draw a card. '
                + '(Artifacts, Enchantments, and Sagas are relics.)'
        }] },
        { name: 'Scholar', faces: [{
            rulesText: 'Whenever you cast a historic spell, draw a card. '
                + '(Artifacts, legendaries, and Sagas are historic.)'
        }] }
    ];
    const { batchTerms } = inferMechanics(cards);
    assert.deepEqual(batchTerms, [{
        name: 'Relic',
        reminder: 'Artifacts, Enchantments, and Sagas are relics.'
    }]);
});

test('provides canon reminder templates via canonRemindersFor', () => {
    assert.ok(canonRemindersFor('flying').reminders[0].includes('{self}'));
    assert.ok(canonRemindersFor('ward').reminders[0].includes('{cost}'));
    assert.ok(canonRemindersFor('islandcycling').reminders[0].includes('{type}'));
    assert.ok(CANON_ABILITY_WORDS.includes('Landfall'));
    assert.ok(CANON_ABILITY_WORDS.includes('Delirium'));
    assert.ok(canonTokenRemindersFor('treasure').reminders.some(r =>
        r.startsWith('It\'s an artifact')));
    assert.ok(canonTokenRemindersFor('clue').reminders.some(r =>
        r.startsWith('They\'re artifacts')));
    assert.equal(
        canonBatchRemindersFor('historic').reminders[0],
        'Artifacts, legendaries, and Sagas are historic.'
    );
    assert.deepEqual(
        canonRemindersFor('exhaust').reminders,
        ['Activate each exhaust ability only once.']
    );
});
