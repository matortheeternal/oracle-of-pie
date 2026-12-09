import Effect from './Effect.js';
import Expansion from '../definitions/Expansion.js';
import { NUMBER_PATTERN } from '../values/numberWords.js';
import PhraseList from '../phrases/PhraseList.js';
import PlayerPhrase from '../phrases/PlayerPhrase.js';

const REPEATED = '(?:that many|(?:up to )?\\w+) times';
const REPEAT = '(?: (?<repetitions>twice|again|once for each [^,.]+|'
    + REPEATED + '|times))?';
const AMOUNT = `(?: (?<amount>${NUMBER_PATTERN})\\b(?! (?:of|number of) ))?`;
export const ACTION_AMOUNT = AMOUNT + REPEAT;

const TRANSFORM_SELF = /^transform (?:~|this\b|it\b)/i;
const LIBRARY_OWNER = `your|their|that player's|target opponent's`;
const LIBRARY_TOP = new RegExp(
    `^the top (?:\\w+ )?cards? of (?:${LIBRARY_OWNER}) library\\b`, 'i'
);
const WITH_PLAYER = /^with /i;
const SCRY_ADJUSTMENT = new RegExp(`^that many cards plus ${NUMBER_PATTERN}\\b`, 'i');
const TAKES_OBJECT = new Set([
    'assimilate', 'behold', 'detain', 'plot', 'manifest', 'cloak', 'harness', 'regenerate'
]);
const SCALING = new RegExp(
    '^(?:a number of times equal to [^,.]+|additional time|for'
        + ' the same value)\\b', 'i'
);
const OBJECT_QUANTITY = /^equal to [^,.]+/i;
const ARTICLE = /^an?$/i;
const WITHOUT_COUNTERS = new RegExp(
    '^as though (?:it|they) had no \\+1/\\+1 counters? on (?:it|them)\\b', 'i'
);

export default class KeywordActionEffect extends Effect {
    static match(scribe, str) {
        return str.match(scribe.actionPattern);
    }

    get expansions() {
        this.cachedExpansions ??= this.definition.hasReminder
            ? [Expansion.of(this.scribe, this.definition, this)]
            : [];
        return this.cachedExpansions;
    }

    parseArguments(match) {
        this.actionText = match[1];
        this.amountText = match.groups.amount ?? null;
        this.repetitions = match.groups.repetitions ?? null;
        this.definition = this.scribe.definitions.actions.definitionFor(this.actionText);
        this.action = this.definition.key;
        this.restoreObjectArticle();
        this.objectText = this.consumeText(LIBRARY_TOP)?.[0] ?? null;
        this.readScryAmount();
        this.objects = this.shouldReadObjects() ? this.consume([PhraseList]) : null;
        this.clashOpponent = this.readClashOpponent();
        this.scaling = this.consumeText(SCALING)?.[0]
            ?? this.consumeText(OBJECT_QUANTITY)?.[0] ?? null;
        this.ignoresExistingCounters = this.action === 'adapt'
            && Boolean(this.consumeText(WITHOUT_COUNTERS));
    }

    restoreObjectArticle() {
        if (!ARTICLE.test(this.amountText ?? '')) return;
        const object = `${this.amountText} ${this.remainingStr.trimStart()}`;
        if (!PhraseList.match(this.scribe, object)) return;
        this.remainingStr = object;
        this.amountText = null;
    }

    shouldReadObjects() {
        if (TAKES_OBJECT.has(this.action) || this.definition.takesObject) return true;
        if (this.amountText !== null || this.objectText || !this.remainingStr)
            return false;
        return Boolean(PhraseList.match(this.scribe, this.remainingStr));
    }

    readClashOpponent() {
        if (this.action !== 'clash' || !this.consumeText(WITH_PLAYER)) return null;
        return this.consume([PlayerPhrase]);
    }

    readScryAmount() {
        if (this.action !== 'scry' || this.amountText !== null) return;
        this.amountText = this.consumeText(SCRY_ADJUSTMENT)?.[0] ?? null;
    }

    get parameters() {
        return this.definition.valuesFor(this);
    }

    get isKeywordAction() {
        return true;
    }

    get isComplete() {
        return this.action !== 'regenerate' || Boolean(this.objects);
    }

    get parts() {
        return [this.objects, this.clashOpponent].filter(Boolean);
    }

    get findsRandomCard() {
        return this.definition.findsRandomCard;
    }

    get consumesSource() {
        return TRANSFORM_SELF.test(this.actionText);
    }
}
