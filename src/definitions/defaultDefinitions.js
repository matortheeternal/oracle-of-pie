const TYPECYCLING = /(?<type>[a-z]+(?: land)?)cycling/;

const EXPLORE_WORDING = /explores?/;
const INCUBATE_WORDING = /incubates?/;
const CONNIVE_WORDING = /connives?/;
const AMASS_WORDING = /amass(?:es)? (?<type>[A-Z][a-z]+)/;
const DISCOVER_WORDING = /discovers?/;
const ENDURE_WORDING = /endures?/;
const GOAD_WORDING = /goad [^,.]+/;
const TRANSFORM_WORDING = /transform [^,.]+/;
const CONVERT_WORDING = /convert (?:~|it\b|them\b|this [a-z]+)/;
const REGENERATE_WORDING = /regenerates?/;
const EXERT_WORDING = /exert [^,.]+/;
const SUSPECT_WORDING = /suspect [^,.]+/;
const BEHOLD_WORDING = /beholds?/;
const ADAPT_WORDING = /adapts?/;
const CLASH_WORDING = /clash(?:es)?/;
const EMPOWER_WORDING = /empower (?:~|[A-Z][a-z]+)/;
const AIRBEND_WORDING = /airbend [^,.]+/;
const WATERBEND_WORDING = /waterbend \{[^,.]+/;

const INVESTIGATE_WORDING = /investigates?/;

const MANIFEST_DREAD_WORDING = /manifests? dread/;

const MANIFEST_WORDING = /manifests?/;

const CLOAK_WORDING = /cloaks?/;

const BLIGHT_WORDING = /blights?/;
const ASSIMILATE_WORDING = /assimilates?/;
const DETAIN_WORDING = /detains?/;
const PLOT_WORDING = /plots?/;
const SCRY_WORDING = /(?:scry|scries)/;

export const DEFAULT_DEFINITIONS = {
    keywords: [
        {
            name: 'Battle cry',
            reminder: 'Whenever this creature attacks, each other attacking creature '
                + 'gets +1/+0 until end of turn.'
        },
        {
            name: 'Blitz',
            reminder: 'If you cast this spell for its blitz cost, it gains haste and '
                + '"When this creature dies, draw a card." Sacrifice it at the beginning '
                + 'of the next end step.'
        },
        {
            name: 'Cycling',
            reminder: '{parameter}, Discard this card: Draw a card.'
        },
        {
            name: 'Firebending',
            reminder: 'Whenever this creature attacks, add {parameter} {R}. This mana '
                + 'lasts until end of combat.'
        },
        {
            name: 'Gift',
            reminder: 'You may promise an opponent a gift as you cast this spell.'
        },
        {
            name: 'Typecycling',
            pattern: TYPECYCLING,
            reminder: '{parameter}, Discard this card: Search your library for a {type} '
                + 'card, reveal it, put it into your hand, then shuffle.'
        }
    ],
    actions: [
        { name: 'Scry', pattern: SCRY_WORDING },
        { name: 'Surveil' },
        {
            name: 'Investigate',
            pattern: INVESTIGATE_WORDING,
            reminder: 'Create a Clue token.'
        },
        { name: 'Proliferate' },
        { name: 'Explore', pattern: EXPLORE_WORDING },
        {
            name: 'Connive',
            pattern: CONNIVE_WORDING,
            reminder: 'Draw a card, then discard a card. If you discarded a nonland '
                + 'card, put a +1/+1 counter on this creature.'
        },
        { name: 'Populate' },
        { name: 'Learn' },
        { name: 'Assimilate', pattern: ASSIMILATE_WORDING },
        { name: 'Detain', pattern: DETAIN_WORDING },
        { name: 'Plot', pattern: PLOT_WORDING },
        { name: 'Harness' },
        {
            name: 'Amass',
            pattern: AMASS_WORDING,
            reminder: 'Put {parameter} +1/+1 counters on an Army you control. '
                + 'If you don\'t control one, create a 0/0 Army creature token first.'
        },
        { name: 'Adapt', pattern: ADAPT_WORDING },
        { name: 'Clash', pattern: CLASH_WORDING },
        { name: 'Bolster' },
        { name: 'Support' },
        { name: 'Incubate', pattern: INCUBATE_WORDING },
        {
            name: 'Discover',
            pattern: DISCOVER_WORDING,
            findsRandomCard: true,
            reminder: 'Exile cards from the top of your library until you exile a '
                + 'nonland card with mana value {parameter} or less. Cast it without '
                + 'paying its mana cost or put it into your hand. Put the rest on the '
                + 'bottom of your library in a random order.'
        },
        { name: 'Seek' },
        { name: 'Endure', pattern: ENDURE_WORDING },
        { name: 'Manifest dread', pattern: MANIFEST_DREAD_WORDING },
        { name: 'Manifest', pattern: MANIFEST_WORDING },
        { name: 'Cloak', pattern: CLOAK_WORDING },
        { name: 'Venture into the dungeon', special: true },
        { name: 'The Ring tempts you', special: true },
        { name: 'Become the monarch', special: true },
        { name: 'Take the initiative', special: true },
        { name: 'Goad', pattern: GOAD_WORDING },
        { name: 'Transform', pattern: TRANSFORM_WORDING, special: true },
        { name: 'Convert', pattern: CONVERT_WORDING, special: true },
        { name: 'Regenerate', pattern: REGENERATE_WORDING },
        { name: 'Time travel' },
        { name: 'Forage' },
        { name: 'Collect evidence' },
        { name: 'Exert', pattern: EXERT_WORDING },
        { name: 'Suspect', pattern: SUSPECT_WORDING },
        { name: 'Earthbend' },
        { name: 'Monstrosity' },
        { name: 'Blight', pattern: BLIGHT_WORDING },
        { name: 'Behold', pattern: BEHOLD_WORDING },
        {
            name: 'Recruit',
            reminder: 'Draw a card, then discard a card. If you discarded a nonland '
                + 'card, create a 1/1 white Human Soldier creature token.'
        },
        { name: 'Empower', pattern: EMPOWER_WORDING },
        { name: 'Airbend', pattern: AIRBEND_WORDING },
        { name: 'Waterbend', pattern: WATERBEND_WORDING },
        { name: 'Fateseal' },
        { name: 'Face a villainous choice', special: true }
    ],
    tokens: [
        {
            name: 'Clue',
            typeLine: 'Token Artifact — Clue',
            reminder: '{2}, Sacrifice this token: Draw a card.'
        },
        {
            name: 'Food',
            typeLine: 'Token Artifact — Food',
            reminder: '{2}, {T}, Sacrifice this token: You gain 3 life.'
        },
        {
            name: 'Treasure',
            typeLine: 'Token Artifact — Treasure',
            reminder: '{T}, Sacrifice this token: Add one mana of any color.'
        },
        {
            name: 'Powerstone',
            typeLine: 'Token Artifact — Powerstone',
            reminder: '{T}: Add {C}. This mana can\'t be spent to cast a '
                + 'nonartifact spell.'
        },
        {
            name: 'Gold',
            typeLine: 'Token Artifact — Gold',
            reminder: 'Sacrifice this token: Add one mana of any color.'
        },
        {
            name: 'Lander',
            typeLine: 'Token Artifact — Lander',
            reminder: '{2}, {T}, Sacrifice this token: Search your library for a basic '
                + 'land card, put it onto the battlefield tapped, then shuffle.'
        },
        {
            name: 'Blood',
            typeLine: 'Token Artifact — Blood',
            reminder: '{1}, {T}, Discard a card, Sacrifice this token: Draw a card.'
        },
        {
            name: 'Map',
            typeLine: 'Token Artifact — Map',
            reminder: '{1}, {T}, Sacrifice this token: Target creature you control '
                + 'explores. Activate only as a sorcery.'
        },
        {
            name: 'Junk',
            typeLine: 'Token Artifact — Junk',
            reminder: '{T}, Sacrifice this token: Exile the top card of your library. '
                + 'You may play that card this turn. Activate only as a sorcery.'
        },
        {
            name: 'Mutagen',
            typeLine: 'Token Artifact — Mutagen',
            reminder: '{1}, {T}, Sacrifice this token: Put a +1/+1 counter on target '
                + 'creature. Activate only as a sorcery.'
        },
        {
            name: 'Shard',
            typeLine: 'Token Enchantment — Shard',
            reminder: '{2}, Sacrifice this token: Scry 1, then draw a card.'
        },
        {
            name: 'Incubator',
            typeLine: 'Token Artifact — Incubator',
            reminder: '{2}: Transform this token.'
        },
        {
            name: 'Walker',
            typeLine: 'Token Creature — Zombie',
            reminder: ''
        },
        {
            name: 'Cursed Role',
            typeLine: 'Token Enchantment — Aura Role',
            reminder: 'Enchanted creature has base power and toughness 1/1.'
        },
        {
            name: 'Monster Role',
            typeLine: 'Token Enchantment — Aura Role',
            reminder: 'Enchanted creature gets +1/+1 and has trample.'
        },
        {
            name: 'Royal Role',
            typeLine: 'Token Enchantment — Aura Role',
            reminder: 'Enchanted creature gets +1/+1 and has ward {1}.'
        },
        {
            name: 'Sorcerer Role',
            typeLine: 'Token Enchantment — Aura Role',
            reminder: 'Enchanted creature gets +1/+1 and has "Whenever this creature '
                + 'attacks, scry 1."'
        },
        {
            name: 'Virtuous Role',
            typeLine: 'Token Enchantment — Aura Role',
            reminder: 'Enchanted creature gets +1/+1 for each enchantment you control.'
        },
        {
            name: 'Wicked Role',
            typeLine: 'Token Enchantment — Aura Role',
            reminder: 'Enchanted creature gets +1/+1. When this token is put into a '
                + 'graveyard, each opponent loses 1 life.'
        },
        {
            name: 'Young Hero Role',
            typeLine: 'Token Enchantment — Aura Role',
            reminder: 'Enchanted creature has "Whenever this creature attacks, if its '
                + 'toughness is 3 or less, put a +1/+1 counter on it."'
        }
    ],
    noncreatureSubtypes: [
        'Food', 'Treasure', 'Clue', 'Blood', 'Map', 'Powerstone', 'Gold', 'Incubator',
        'Junk', 'Lander', 'Mutagen', 'Shard', 'Equipment', 'Vehicle', 'Fortification',
        'Contraption', 'Attraction',
        'Bobblehead', 'Communicator', 'Aura', 'Saga', 'Shrine', 'Class', 'Room',
        'Case', 'Curse', 'Role', 'Background', 'Cartouche', 'Rune', 'Plan',
        'Adventure', 'Lesson', 'Omen', 'Siege', 'Plains', 'Island', 'Swamp',
        'Mountain', 'Forest', 'Desert', 'Gate', 'Cave', 'Sphere', 'Town', 'Lair',
        'Locus', 'Mine', 'Tower', 'Power-Plant', 'Urza\'s', 'Planet', 'Realm',
        'Spacecraft'
    ],
    batchWords: ['historic', 'outlaw', 'modified', 'party']
};
