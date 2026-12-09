# oracle-of-pie

A JavaScript library for building Magic: The Gathering card-design tools. It parses Oracle
text into a semantic tree, then uses that tree to suggest Scryfall tags and flag possible
color-pie bends and breaks. Suggestions and flags cite the card text that triggered them.
Color-pie flags cite the applicable policy and include printed examples when available.

## Quick start

Install with `npm install oracle-of-pie mana-scribe`. mana-scribe is a peer
dependency, so oracle-of-pie shares your app's copy and sees any symbols you
register with it. The library uses ES modules and requires
Node.js 22 or later. It can read printed and custom cards. Use `isFullyRecognized`
to check whether the parser understood the whole face.

```js
import { Oracle, PieInspector, CardColors } from 'oracle-of-pie';

const parsed = new Oracle().parseFace({
    name: 'Sudden Downpour',
    typeLine: 'Instant',
    text: 'Destroy target creature with flying. You gain 2 life.'
});

const tags = parsed.tags;
const fullyRecognized = parsed.isFullyRecognized;
const colors = CardColors.fromManaCost('{1}{U}');
const flags = new PieInspector().inspect([{ parsed, colors }]);
```

Configure custom keywords and token definitions, supply tag queries, or customize
inspections in the [project reference](https://github.com/matortheeternal/oracle-of-pie/blob/master/docs/reference.md).

For sources that wrap rules text mid-sentence, create an instance with
`new Oracle({ repairLineWraps: true })`. Repair is off by default and applies to
`parseText` and `parseFace` when enabled. Importers can also call
`prepareText(text)` to apply the option while retaining the original text.

## Power and play-style estimates

`parseFace` and `parseCard` results estimate a card's Limited win rate (`winRate`) and the
speed of the decks that play it (`speed`), each with the features that moved the estimate.
The models are small linear models trained on 17lands Premier Draft data for 36 sets.
`canonFit` separately flags designs that fall outside printed Magic: value per mana beyond
almost every printed card, or effects whose conditions leave them inactive most of the
time. See [Estimates](https://github.com/matortheeternal/oracle-of-pie/blob/master/docs/reference.md#estimates) and
[Canon fit](https://github.com/matortheeternal/oracle-of-pie/blob/master/docs/reference.md#canon-fit).

## Corpus results

The parser fully recognized **100% of the 17,677 modern cards** in the November
2026 evaluation corpus.

- [Scryfall tag coverage](https://github.com/matortheeternal/oracle-of-pie/blob/master/docs/tag-coverage.md)

## Keywords and color-pie inspections

- [Default keyword list](https://github.com/matortheeternal/oracle-of-pie/blob/master/src/defaultKeywords.js) combines built-in keywords with
  the [printed keyword catalog](https://github.com/matortheeternal/oracle-of-pie/blob/master/src/pie/keywordCanon.json).
- [Color-pie inspections and exceptions](https://github.com/matortheeternal/oracle-of-pie/blob/master/docs/pie-inspections.md) lists the
  inspections by category, including keyword inspections.
- [Inspection catalog API](https://github.com/matortheeternal/oracle-of-pie/blob/master/docs/reference.md#inspection-catalog) provides the
  current list and its inspection metadata to applications.

## Development

- `npm run ast -- "Card Name"` inspects a card's parse tree.
- `npm run evaluate` measures tag precision, recall, and parser recognition.
- `npm run pie` builds canon profiles and runs color-pie inspections.
- `npm run lint` and `npm run ast-fixtures` check code and parser behavior.

GitHub Actions runs lint, unit tests, AST fixtures, and a package smoke test on
Node.js 22 and 24. These checks use the repository's fixtures and need no
Scryfall downloads. See the [project reference](https://github.com/matortheeternal/oracle-of-pie/blob/master/docs/reference.md#development)
for the separate corpus setup, review workflows, and full command list.
