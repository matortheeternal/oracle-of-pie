# Project reference

[Back to the README](../README.md)

## How a card is read

`Oracle.parseFace` parses a face's text into a tree: abilities contain sentences, sentences contain
effects, effects contain phrases (the objects and players they act on), and phrases carry modifiers
("with flying", "you control"). Keywords, keyword actions and tokens that have definitions attach
their parsed reminder text as an Expansion child.

`ParsedCard.walk()` visits every node depth-first and yields `[node, context]`. The context is a
plain object each layer extends: `card`, `ability`, `abilities`, `sentence`, `condition`,
`delayedTrigger`, `parentEffect`, `effectDuration`, `granted`, `temporaryGrant`, `expansion`,
`origin`, `definitionOnly`, `forOpponent`. Tags and inspections skip nodes an opponent performs.

Two node classes are exported for applications that walk the tree themselves: `Keyword` (a keyword
ability; `name` is its lowercase name) and `KeywordActionEffect` (a keyword action such as scry or
investigate; `action` is its key). Other node types are internal; match them with a
[query](#queries) `kind` instead.

```js
import { Keyword } from 'oracle-of-pie';

const keywords = [...parsed.walk()].map(([node]) => node)
    .filter(node => node instanceof Keyword).map(node => node.name);
```

## Configuration

### Oracle

```js
new Oracle({ keywords, definitions, tags })
```

- `keywords`: keyword names the parser recognizes as keyword abilities and in "with/without …"
  phrases. Defaults to `DEFAULT_KEYWORDS`, which includes every keyword ability in the keyword
  canon (below); pass the full list to replace it.
- `definitions`: rules vocabulary, added to the defaults and overriding them by name (below).
- `tags`: tag specs, added to the default tags and overriding them by tag name (below).

### Definitions

```js
new Oracle({ definitions: {
    keywords: [
        { name: 'Siphon', reminder: 'Whenever this creature attacks, each opponent loses {parameter} life.' },
        { name: 'Typecycling', pattern: /(?<type>[a-z]+)cycling/, reminder: '... a {type} card ...' }
    ],
    actions: [
        { name: 'Investigate', reminder: 'Create a Clue token.' },
        { name: 'Discover', pattern: /discovers?/, findsRandomCard: true, reminder: '...' },
        { name: 'Goad', pattern: /goad [^,.]+/ }
    ],
    tokens: [{ name: 'Lantern', typeLine: 'Token Artifact — Lantern', reminder: '{1}, Sacrifice this token: Scry 2.' }],
    noncreatureSubtypes: ['Gizmo'],
    batchWords: ['lucky']
} });
```

- `keywords`: a name and reminder text. `pattern` makes one definition cover a family of names;
  its named groups fill `{placeholders}` in the reminder, and `{parameter}` is the keyword's
  parameter (`Ward {2}` → `{2}`).
- `actions`: keyword actions such as scry or investigate. Every action the parser recognizes is
  one of these; there is no other list. `pattern` gives the action's full wording when it is more
  than its name: third-person forms (`connives?`) or a following object (`goad [^,.]+`); its
  named groups fill placeholders. `reminder` is optional; without one the action is recognized but
  not expanded. `{parameter}` is the action's amount (`Amass 2` → `2`). `findsRandomCard` marks
  actions that replace an object with a random card, for the random-replacement pie exception.
- `tokens`: predefined tokens such as Clue or Treasure, with their type line and ability text.
- `noncreatureSubtypes`: subtypes that are not creature types. A bare subtype such as "target
  Gizmo" is read as a creature unless declared here. The defaults list the noncreature subtypes
  canon card text refers to; declare a project's new artifact, enchantment or land subtypes.
- `batchWords`: lowercase adjectives that qualify objects the way `historic` or `outlaw` do
  ("target lucky creature"). Undeclared ones leave the phrase unrecognized, though their negation
  ("nonlucky") is always read as an excluded qualifier.

Creature subtypes need no declaration: any capitalized word in an object phrase that isn't a card
type is read as a subtype.

### Queries

Tags, pie inspections and exceptions all match with the same query objects. Each key/value pair
becomes a predicate; the value's shape picks its meaning:

| Write | Meaning |
|---|---|
| `kind: 'DestroyEffect'` or a list | the node's class or a superclass is one of these |
| `isTargeted: true` | the property or getter, read as a boolean, equals this |
| `hasType: 'creature'` | calls a method with the value, or compares a value (list values match when they include it) |
| `name: /regex/` | the string matches |
| `colors: ['W', 'U']` | the value is one of these |
| `delayedTrigger: null` | the value is absent |
| `phrases: { … }` | the child (or any item of a child list) matches the nested query |
| `any: [ … ]`, `not: { … }` | or, not |
| `card: { … }`, `context: { … }` | match the card or the walk context instead of the node |
| `tag: 'removal-creature'` | the node earns that tag |
| `effectOrder: [ … ]` | the sentence's effects appear in this order |

The first key of a query decides which nodes it applies to: a node without that key simply
doesn't match. Any later key the admitted node doesn't have throws a `QueryError`, so misspelled
keys fail on first use instead of silently never matching. Keys under `context` are not checked
yet.

Useful generic properties include `requiresKeyword: 'flying'` on objects ("creature with flying";
works for any keyword the oracle knows, including joined lists such as "with flying or reach"),
`hasType`, `hasQualifier`, `hasKeyword`, the exclusions `excludesType`, `excludesSubtype` and
`excludesQualifier` ("nonland", "non-Dragon", "nonhistoric"; `hasType` respects them, so a
"nonland permanent" is not a land), and on restrictions `exceptedBy`, the objects named in
"can't be blocked except by …". Wordings the phrase parser can't fully read leave `exceptedBy`
empty and keep the raw `exceptionText`.

New predicate kinds are classes in evaluators/predicates/ registered in order in its index.

### Tags

```js
new Oracle({ tags: [{ tag: 'bounce-to-library',
    match: { kind: 'ReturnEffect', destination: 'library', phrases: { isOpposingObject: true } } }] });
```

Every tag's query is tested against every node; the first match records the tag with its
sentence as evidence. Tags may build on other tags with `tag:`. A spec with `family` instead of
`tag` (such as `gives-{keyword}`) produces one tag per keyword its `keywords` property names.

Scryfall's tags form a hierarchy, and a few tags have aliases. These helpers take and return
arrays of tag names:

- `canonicalTag(tag)`: the canonical name for an alias, otherwise the tag itself.
- `equivalentTags(tags)`: the tags plus their aliases and canonical names.
- `effectiveTags(tags)`: the equivalent tags plus every broader tag they imply.
- `specificTags(tags)`: canonical tags, without any tag another listed tag already implies.
- `inheritedTagSources(tags, { includeAssigned })`: a `Map` from each implied broader tag to the
  listed tags that imply it. Broader tags already listed are left out unless `includeAssigned`
  is true.

### Estimates

```js
const parsed = new Oracle().parseFace({
    name: 'Goblin Raider', typeLine: 'Creature — Goblin', manaCost: '{1}{R}',
    power: '3', toughness: '1', rarity: 'common', text: 'Haste'
});
parsed.speed.value;   // negative: plays in faster decks
parsed.winRate.value; // games-in-hand win rate against the set average, in points
parsed.speed.factors; // [{ feature: 'color:R', value: 1, contribution: -0.17 }, ...]
```

`parseFace` accepts a face's `manaCost` (brace or bare form), `power`, `toughness` and
`rarity`. Pass printed stats as strings; values such as `*` count as unknown. `card.printed`
exposes `manaValue`, `powerValue`, `toughnessValue`, `rarity` and the mana cost's `colors`,
each `null` when unknown. Estimates use the face's `colors` when given, otherwise the mana
cost's colors. Missing inputs count as typical, so estimates work without them, with some
loss in accuracy.

```js
const card = new Oracle().parseCard({ layout: 'adventure', faces: [creature, adventure] });
card.winRate.value; // counts the adventure spell as well as the creature
```

`parseCard` takes a card's Scryfall `layout` and its faces, each in `parseFace` form, and
exposes the same `speed` and `winRate` for the whole card. Adventure, split and prepare
cards are rated as two spells: the main face supplies the body, types and color, and the
other faces add their effects. Other layouts are rated by their front face.

Each estimate has a `value` and `factors`: the card's features that moved the value, most
influential first, each contribution relative to a typical card. Linear models credit each
feature with its weight; tree models credit features with their Shapley values, so in both
the contributions add up to the value's distance from a typical card. Noncreature lands are not
rated; their `value` is `null`. The weights in `estimates/models/` are generated by
`npm run estimates` from 17lands Premier Draft data for 36 sets, using only features that
appear across several sets. Scores below are rank correlations with each set held out: 1
orders cards exactly as observed, 0 is unrelated.

- `ParsedCard.speed` estimates the deck style a card is played in: the change in game
  length, in turns, for Limited decks that include it. Negative is aggressive, positive is
  controlling; nine in ten corpus cards fall between -0.40 and +0.32. It scores
  0.73 across all cards and 0.67 within a single color: given two cards from a set it has
  not seen, it orders them correctly about three times in four. Reprints played in two sets
  correlate at 0.67 with themselves, so text alone cannot explain much more than about 0.8.
  Use it as one input to archetype rules rather than as a classifier.
- `ParsedCard.winRate` estimates power level: the card's games-in-hand win rate minus the
  set average, in percentage points; nine in ten corpus cards fall between -3.2 and +3.7.
  It does not use color or rarity, so it judges the design rather than the color's usual
  strength or rarity slot. It scores 0.49 per card. Averaged over each color's
  mono-colored cards, it ranks a held-out set's colors at 0.34 and names the weakest color
  36% of the time, against 20% by chance. It compresses differences, so compare colors by
  rank rather than by the size of the gap.

### Canon fit

```js
const parsed = new Oracle().parseFace({
    name: 'Overpowered Artifact', typeLine: 'Legendary Artifact', manaCost: '{1}',
    text: '{T}: Destroy target nonland permanent.'
});
parsed.canonFit.isCanonLike; // false
parsed.canonFit.flags;       // [{ kind: 'aboveCanon', direction: 'above',
                             //    feature: 'value:interaction', value: 3, edge: 2, ... }]
```

The estimates are trained on printed cards, so a design far outside anything printed can
look ordinary to them. `canonFit` checks for that separately, using only the printed
cards themselves. It measures each card's removal, card draw and mana per mana spent, and
its body per mana. A repeatable ability counts as three uses, and abilities that share
the tap symbol, loyalty or a modal choice count once. Each measure is compared with every
rated card in the corpus:

- `aboveCanon` (direction `above`): a measure beyond what 99.5% of printed cards reach.
  The flag gives the measure, the card's value, the canon `edge` and the printed cards
  with the highest values (`peers`).
- `mostlyInactive` (direction `below`): conditions remove at least 80% of the card's
  measured value. Conditions such as "if you control twenty or more artifacts", "exactly
  13 life" and "power 13 or greater" count as harder the larger their number.

`isCanonLike` is `true` when there are no flags; `directions` lists the flagged
directions. Noncreature lands have no flags. About 0.3% of printed cards are flagged
`aboveCanon`, mostly melded cards and token makers without a mana cost.

### Pie inspections

```js
new PieInspector({ profiles, inspections, disabled: ['gain-life'] })
```

An inspection is one kind of color pie break:

```js
{ id: 'destroy-creature', title: 'Destroys creatures', group: 'Removal',
  match: { kind: 'DestroyEffect', phrases: { isOpposingObject: true } },
  cites: 'Destroy target creature',
  atLeast: { W: 'tertiary' },
  allowedWherever: 'loot',
  exceptions: [ … ] }
```

- `match` or `tagInspection({ id, tag })`: what the inspection looks for. The first matching node
  on each face is judged.
- Tiers per color (`primary`, `secondary`, `tertiary`, `none`) come from layers, each loosening
  the last: canon frequency (pie/canonTierTable.js, generated by `npm run pie`), the
  cited Mechanical Color Pie line (`cites`), a hand-written floor (`atLeast`), and another
  inspection's canon tiers (`allowedWherever`). `citationOmits` lists colors the cited line
  doesn't raise, for lines that overstate a color. `tiers` replaces all of them.
- `exceptions`: `{ condition, colors, cites }`, where `condition` names a pie condition
  (pie/conditions). A condition has an ID, a title, a query, and the inspection groups or IDs it
  makes sense for; the `creature-type` condition also takes a `subtype`. An exception's query is
  tested against the node the inspection matched; every matching exception makes each color in
  its `colors` primary, so those colors are allowed in that case. Exception order doesn't matter.
  The optional `cites` names the Mechanical Color Pie line the exception comes from and is
  reported with the flag; it does not change the colors. An exception written inline as
  `{ id, title, match, colors }` uses its own query instead of a condition.

`new PieInspector({ overrides })` applies project settings keyed by inspection ID:
`{ disabled: true }` skips the inspection, `tiers: { W: 'primary' }` replaces individual
effective tiers, and `exceptions` replaces the default exception list. Exceptions naming an
unknown condition are skipped with a warning.

The match is attributed to colors: the face's mana cost, colored mana in the ability's cost and
enclosing abilities, and kicker or "if {U}{U} was spent" conditions. A color policy judges
monocolored, gold and hybrid cards (each way a hybrid cost can be paid): tertiary colors bend and
none breaks. Flags report the matched text and its range, the citation and exception that
applied, and for each card color its tier and the layer that chose it (`tiers: { B: { tier:
'secondary', source: 'MCP Haste' } }`).

`inspectionsUsedBy(cards)` returns the inspections that match at least one of the given cards
(each an array of faces), for showing only the inspections a project exercises.

An inspection's optional `mentions` text skips faces whose text doesn't contain it, so the
inspection's query never walks them. Use it only when every match must name that text.

### Inspection catalog

Import the catalog from the npm dependency at build or registration time. The package
subpath can be bundled for the browser and runs offline.

```js
import { getInspectionCatalog } from 'oracle-of-pie/inspection-catalog';

const catalog = getInspectionCatalog();
```

The result is a plain object with `schemaVersion: 3`, `conditions`, and `inspections` in
registry order. Each condition has an `id`, a `title`, and a `parameter` naming the extra
field its exceptions carry (`subtype` for `creature-type`, otherwise `null`).

Each inspection includes its ID, title, group, optional subgroup (represented by `null`),
description, five default color tiers, the IDs of the `conditions` that make sense for it,
ordered `exceptions`, a `cards` phrase naming the cards it matches (such as
`cards that counter spells`), a `scryfall` search query, and an `example` template. Tier values are
`primary`, `secondary`, `tertiary`, and `none`. Each exception is
`{ condition, subtype?, title, colors }` with `colors` in WUBRG order, the same shape
`PieInspector` accepts in `overrides`. The example template is `{ typeLine, text }`: a main
card type and rules text the inspection matches, for an editor to give a name, mana cost and
stats and render in whichever color it wants to show. Keyword examples use the keyword's most
common printed line without colored mana. The function takes no arguments and returns a fresh
object on each call. Catalog generation does not read project cards or evaluate inspections.
A build can serialize the catalog with `JSON.stringify(catalog)` for offline delivery.

#### Future card evaluation

A shared input could carry a stable card ID, its name and layout, and an ordered
array of faces. Each face would include name, type line, brace-form mana cost, Oracle
text, printed colors, and optional color indicator, power, toughness, and loyalty.
Keep printed stats as strings so values such as `*` survive normalization. Preserve
face boundaries and keep printed colors, mana-cost colors, and color identity distinct.

The Scryfall adapter can map `card_faces ?? [card]` and the existing snake-case face
fields. Card Magician can map `front` and `back`, combining type fields and normalizing
mana symbols and name macros as the custom project adapter already does. Keep both
adapters at the input boundary. Oracle can then derive the parser's face count from
the face array and apply a consistent color policy. This is a proposed evaluation
input and is separate from the catalog's example format.


### Keyword inspections

Every keyword ability gets an inspection in the Keywords group that matches having, gaining or
giving it, or putting its counters. Each carries metadata for presenting about two hundred of
them:

- `keyword`: the keyword name.
- `subgroup`: `Evergreen` for the keywords the Mechanical Color Pie rates (cited, with their
  exceptions); `Returning` for keywords printed in at least three sets; `Set mechanics` for the
  rest.
- `canonCount`: how many canon cards the tiers were drawn from.

Keyword tiers come from `KEYWORD_CANON`, exported from the package and generated by
`npm run keyword-canon` from every English, non-digital first printing in a canon set type, using Scryfall's keyword
list. Keyword actions and ability words are left out: a keyword counts as an ability when most
of the cards listing it print it as an ability line. A keyword takes the colors of the faces
that print it. Tiers use the canon frequency thresholds, except that any color with a
monocolored printing is at least tertiary; a keyword with no monocolored printing counts every
colored printing instead.

`keywordInspections({ climbing: tiers })` builds keyword inspections from a project's own tiers.

`KEYWORD_CANON` maps each lowercase keyword to `canonCards`, `sets`, `tiers` (a tier name per
color letter) and an `example` face.

## Development

The research tasks in tasks/ measure the library against printed cards and against reviewed
verdicts. Install with `npm install`, download Scryfall's `default-cards` and `oracle-tags` bulk
files into the repository root, then build the corpus of cards printed since 2016. Older cards
count only when reprinted in an expansion or core set, since those reprints are chosen for
current play:

    npm run corpus -- default-cards-*.jsonl.gz oracle-tags-*.jsonl.gz

Generated data goes to data/ and queues/; review verdicts and baselines are kept in reviews/.

| Command | Does |
|---|---|
| `npm run evaluate` | Tags the corpus (`data/predictions.json`) and prints per-tag precision and recall against Scryfall, including parent tags. The tagging summary counts trigger events as read, partial (a known event with text or a phrase it could not read) or unsupported; each card's counts are in its `events` field. |
| `npm run compare-corpus` | Saves and compares corpus outputs. See [Comparing corpus runs](#comparing-corpus-runs). |
| `npm run diagnose -- spans [n]` | Most common text the parser did not recognize. |
| `npm run diagnose -- fps\|fns <tag> [n]` | Sample of false positives or false negatives for a tag. |
| `npm run gaps [n]` | Unrecognized text grouped into shapes, ranked by how many cards each alone keeps from full recognition, plus gap families by parser context and the most common opaque effects. Text a trigger event could not read is labeled `unread <Event> text`, or `unsupported trigger event` when no event pattern matched. Full data in `data/gap-report.json`. |
| `npm run queues` | Builds the custom-card queue from the projects in `reviews/projects.json` and the Scryfall disagreement queues. Run `evaluate` first. |
| `npm run gap-workbench` | Serves the local gap workbench and AST explorer at http://127.0.0.1:5178/gaps and /ast. |
| `npm run verdicts` | Re-tags every reviewed card and fails if a verdict no longer holds. Disagreements listed in `reviews/known-disagreements.json` are reported as `known`; `-- --accept-known` records the current set. |
| `npm run report` | Per-tag precision from automatic agreement plus review verdicts. |
| `npm run pie` | Builds per-inspection color profiles and the canon tier table from the modern corpus, then reports how many printed cards each inspection flags. |
| `npm run pie-gate` | Estimates the wrong-flag rate per color policy from the reviewed `printed-*-pie-flags` queues and checks it against the targets in [SUCCESS.md](../SUCCESS.md). |
| `npm run pie-verdicts` | Re-inspects every reviewed pie flag and fails if a verdict changed or regressed; `-- --accept` records the baseline. |
| `npm run ast -- "Card Name"` | Prints one corpus card's parse tree as JSON, with its tags, Scryfall tags and pie flags (the data behind the workbench's `/ast` page). The name is exact and case-insensitive; on a miss it lists cards whose names contain it. Needs `data/corpus.json`. |
| `npm run ast-fixtures` | Parses the cards in `tasks/ast/fixtures/` and compares each tree with its expected structure. Fails on regressions and on `pending` markers that now pass. |
| `npm run keyword-canon` | Rebuilds `src/pie/keywordCanon.json` from the `default-cards` dump. |
| `npm run estimate-games -- <file>` | Aggregates a 17lands `game_data_public.<SET>.<event>.csv.gz` file into per-card game lengths, wins and games in hand for all decks and for two-color decks, in `data/estimates/games/<SET>.json`. Files from 2021 sets are tar archives; extract them first with `tar -xzOf <file> \| gzip > game.plain.csv.gz`. |
| `npm run estimate-cards -- default-cards-*.jsonl.gz` | Collects Scryfall printings for drafted cards the corpus lacks (planeswalkers, older reprints, bonus sheets) into `data/estimates/cards.json`, and each drafted card's rarity in the set it was drafted from into `data/estimates/rarities.json`. Run after `estimate-games`. |
| `npm run estimates [-- speed\|winRate] [--quick] [--trainer=linear\|tree\|blend\|residual]` | Fits each estimate model (default: all) from every set in `data/estimates/games/`. Prints rank correlations with each set held out (all cards, within mono-color, cards never seen in training, without printed stats, and how well the mean of each color's cards ranks the colors), plus split-half label reliability; `--quick` skips them. `--trainer` overrides the metric's model type: ridge regression, gradient-boosted trees, an even blend of the two, or trees fitted to the ridge model's residuals. Writes `src/estimates/models/<metric>.json`, `data/estimates/<metric>-report.json` and the model's estimate percentiles in `data/estimates/<metric>-distribution.json`. New metrics are classes in tasks/estimates/metrics/ registered in its index; new trainers are classes in tasks/estimates/training/ registered in its index. |
| `npm run canon-value` | Measures removal, card draw and mana per mana and body per mana for every rated corpus card, and writes their percentiles to `src/estimates/canon/canonValueRanges.json` for `canonFit`. Run after `corpus`, or after changing how value is measured. |
| `npm run estimate-extremes [-- speed\|winRate]` | Rates the synthetic cards in `tasks/estimates/extremeCards.yaml`, whose power is not in doubt, and reports each one's percentile against the corpus and whether it falls in its expected band (top, weak or bottom), with the factors behind it and any `canonFit` flags. Counts a card as recognized when its estimate is in band or `canonFit` flags it in the band's direction. Run after `estimates`. |
| `npm run lint` | Lints src/ and tasks/. |

### Comparing corpus runs

For a before-and-after comparison, run `npm run evaluate` and `npm run pie`, then
`npm run compare-corpus -- save before`. After the change, rerun both research commands and
use `npm run compare-corpus -- compare before`. A bare name saves under
`data/baselines/<name>.json`. You can also give a relative or absolute file path. Saving
requires a new file.

Use the same corpus and Scryfall tag taxonomy for both runs. The comparison checks their
fingerprint and prediction card IDs. Rerun both producers so outputs reflect current code
and inputs. The report covers recognition, event coverage, tag assignments and evidence,
exact TP/FP/FN counts and precision and recall, pie flag decisions and evidence, profiles,
and generated canon tiers. Tag regressions include lower precision or recall, fewer true
positives, or more false positives or negatives on a previously scored tag. Flag evidence
changes are listed separately when decisions match for a card and inspection.

The report shows up to five examples per section. Add `--all` to show every changed entry.
A successful save or comparison exits 0, including when the report finds regressions.
Invalid commands, missing or incompatible files, and mismatched inputs exit 1. For held
reviews, run `npm run verdicts` and `npm run pie-verdicts` separately before and after the
change, using their default read-only modes.

Canon card colors come from mana costs, or a face's color indicator when it has no cost, so
devoid cards count in their cost's colors.

### AST fixtures

Each fixture in `tasks/ast/fixtures/` is a YAML file with a card's `name`, `typeLine` and
`text`, and an `expect` tree describing the structure the parser should produce. The card is
parsed with a default `Oracle`, independent of the corpus.

```yaml
expect:
  kind: CardText
  children:
    - kind: KeywordAbility
      pending: The ability should hold its keyword nodes directly.
      children:
        - kind: Keyword
          name: flying
        - kind: Keyword
          name: vigilance
```

`kind` must equal the node's class name; leave it out when only the properties matter. Every
other key is a node property or getter (`children`, `linkedEffects` and `resolved` included),
compared exactly; lists must have the same length. Properties not listed are ignored.
Fixtures describe the correct structure, not the current output: a `pending` reason on a node
covers mismatches in that node and below it, down to the next `pending`. Mismatches outside any
pending node fail the task, and so does a pending node that now matches, so its marker is
removed in the change that fixes it.

### Custom card review

### Scoring against intent

Scryfall's tags are the reference, but they are irregular, so `evaluate` also scores against
adjudicated gold: Scryfall's tags corrected by decisions.

- Review verdicts on the Scryfall queues settle single cards. A suggestion confirmed in
  `scryfall-suggested-not-tagged` is added; a Scryfall tag rejected in
  `scryfall-tagged-not-suggested` is removed.
- Tag policies in `tasks/tags/policies/` settle whole classes of cards. An `ExtraTagPolicy`
  explains a tag we predict that Scryfall lacks when the node that earned it matches the
  policy's query; an `OmittedTagPolicy` explains a Scryfall tag we deliberately do not predict.
  `evaluate` counts the disagreements each policy explains, and `data/predictions.json`
  records them per card under `explained`.

Each policy lists example cards, and `npm run policies` checks that they still follow it, so a
decision is a regression test as well as a scoring rule. To record a new decision, add a policy
with its examples to the registry in `tasks/tags/policies/index.js`.

The custom-card queues read Card Magician projects (`.cmproj` with YAML card files), listed by
name and folder in `reviews/projects.json`. This file is local to each checkout; copy
`reviews/projects.example.json` to start one. Without it, tasks skip custom cards. Custom cards are parsed with their project's custom
keywords. Keywords the parser does not already know are harvested from reminder-text lines such
as `Grind (Whenever this creature deals combat damage, …)` and from reference entries such as
`*Barrier [cost]*: …`; a parameter like `{2}` or `[cost]` becomes `{parameter}`. A project can
override the harvest with a `customKeywords` list, matched by name:

```yaml
customKeywords:
  - name: Rush
    reminder: You may cast this spell for {parameter} less.
  - name: Escort
    disabled: true
  - name: Climbing
    tiers: { W: secondary, U: primary, B: tertiary, R: none, G: none }
```

A keyword with `tiers` gets a keyword inspection judged like the built-in ones; an omitted color
counts as `none`. `npm run queues` writes each project's keywords to `data/custom-keywords.json`.

### Suggested mechanics for Card Magician

Run `inferMechanics(cards)` from `oracle-of-pie` on one project's cards. Supply
`{ name, faces: [{ rulesText }] }` for each card. The result contains `keywords`
and `actions` with their suggested reminders, plus a `tokens` dictionary inferred
from token cards in the same project. Include their `typeLine` and any known
`aliases` on each token face. The dictionary lets the parser link a short token
name to its card without having to infer the token's rules. Keywords also get
`reminderTypes`, mapping each reminder to where it was printed: `static` beside
the keyword itself, `granted` after a singular grant such as "target creature
gains", or `anthem` after a plural grant such as "creatures you control have".
Reminders seen only in reference entries have no type. For debugging,
`inferMechanics(cards, { includeEvidence: true })` includes supporting card counts,
examples, and keyword reminder variant counts.

A Card Magician integration can offer a **Scan set** button in project settings,
show the suggestions and let the designer accept, edit,
or dismiss each one. Run a preview with the accepted definitions before saving
them in the project. The review tasks read `customKeywords`,
`customKeywordActions`, and `customTokens` from the `.cmproj`.
For example:

```yaml
customKeywordActions:
  - name: crystallize
    reminder: Put a +1/+1 counter on a creature you control or create a Treasure token.
```

The inference API recognizes reminder-backed patterns. Parameterized mechanics
such as Fusion, custom events, or mechanics with several linked rules may need
a set-specific definition in code. Card Magician's Custom Mechanics settings run
this inference from their Autodetect button.

The Oracle’s Bakery reads snapshots of the generated JSONL queues and exports
reviewer feedback. Add adjudicated decisions to `reviews/<queue>.jsonl`; the
latest decision per item wins. Pending
suggestions alternate across tags, starting with tags that have the fewest verdicts; tags with 20
or more verdicts and none wrong come last. Custom card suggestions skip tags already on the card,
and a parent tag is not suggested when a child tag you have not rejected already implies it.

## References

ReferenceResolver links each back-reference to the nearest earlier compatible phrase within one
ability (Saga chapters share a scope; quoted abilities get their own). ExileEffect.isTemporary reads
those links.

`ParsedCard.tagMatches` maps each suggested tag to the `{ node, context }` that earned it.
