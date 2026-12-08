import Effect from './Effect.js';
import PhraseList from '../phrases/PhraseList.js';

const CONTROLLER_UNTAP = 'untap during its controller\'s untap step';
const CAUSE_SACRIFICE = 'cause you to sacrifice or exile';
const CANT_ALTERNATIVES = [
    CAUSE_SACRIFICE,
    'cause their controller to search their library',
    'cause you to discard cards or sacrifice permanents',
    'venture into the dungeon more than once each turn',
    'look at booster packs',
    'play land cards from graveyards',
    'choose an untapped creature as this spell\'s target as you cast it',
    'cast spells or activate abilities of artifacts, creatures, or enchantments',
    'be (?:turned face up|removed from [^,.]+|beamed up(?: to cast a spell this way)?)',
    'be reduced(?: below \\d+)?',
    'become the monarch',
    'become suspected',
    'get additional poison counters',
    'activate abilities of artifacts, creatures, or enchantments',
    'play cards from (?:your|their) hand',
    'pay life to cast spells or to activate abilities that aren\'t mana abilities',
    'sacrifice (?:Treasure tokens|those creatures|creature tokens you control)',
    'change',
    'attack during (?:its|their) controller\'s next combat phase',
    'untap(?=$|[,.])',
    'be cast',
    'be regenerated',
    'phase in',
    'lose life',
    'enter the battlefield',
    'pay life or sacrifice nonland permanents to cast spells or activate abilities',
    'draw cards(?: or gain life)?',
    'draw more than one card each turn',
    'get counters',
    'play lands or cast spells from your hand',
    'have (?:[+−-][0-9]+/[+−-][0-9]+ )?counters put on (?:them|it)',
    'spend mana to cast (?:it|this spell)',
    'untap more than [^,.]+',
    'attack, block, or (?:crew Vehicles|transform)\\b',
    'attack or block',
    'attack',
    'block or be blocked',
    'block',
    'be blocked',
    'be attacked',
    'be goaded',
    'be you or a permanent you control',
    'be countered',
    'be copied',
    'be activated',
    'be the targets? of [^,.]+',
    'become untapped',
    CONTROLLER_UNTAP + '(?= and (?:can\'t |its activated abilities ))',
    'untap during [^,.]+',
    'transform',
    'be sacrificed',
    'cast (?:~|this spell) during your first, second, or third turns? of the game',
    'cast [^,.]+',
    'gain life',
    'lose the game',
    'win the game',
    'activate [^,.]+'
];
const CANT_QUALIFIERS = [
    'with more than (?:one|two|three|\\d+) creatures? this combat',
    'during your first, second, or third turns? of the game',
    'for having [^,.]+ life',
    'for the rest of (?:this|that) turn',
    'this turn',
    '(?:this|that) combat',
    'alone',
    'except by Krakens, Leviathans, Octopuses, and Serpents',
    'except by [^,.]+',
    'if it has already attacked this turn',
    'it has already attacked this turn',
    'by [^,.]+',
    'unless [^,.]+',
    'during [^,.]+',
    'more than [^,.]+'
];
const OBJECT_RESTRICTIONS = new Set([
    'attack', 'block', 'attack or block', CAUSE_SACRIFICE
]);
const OBJECT_QUALIFIER = new RegExp(`^(?:${CANT_QUALIFIERS.join('|')})`, 'i');
const UNBLOCKABLE = /^can't be blocked(?! by)(?![^.]*\bexcept\b)/i;
const NEXT_UNTAP = /^untap during [^,.]*\bnext\b/;
const RECURRING_UNTAP = new RegExp(
    `^${CONTROLLER_UNTAP}(?: (?:for as long as|unless) .+)?$`
);
const PROTECTED_ATTACK_TAX = new RegExp(
    '^(?:you(?: or planeswalkers you control)?|planeswalkers you control)'
        + ' unless (?:their|its) controller pays ', 'i'
);
const EXCEPT_BY = /\bexcept by (Krakens, Leviathans, Octopuses, and Serpents|[^,.]+)/i;
const COMBINED_COMBAT_BAN = /^attack(?: or block|, block, or )/;
const RESTRICTION_END = /^(?:$|and\b|,)/i;
const SPELL_CAST_BAN = new RegExp(
    '^cast (?:(?:noncreature|instant or sorcery|creature or planeswalker) )?spells'
        + '(?:(?: and| or) activate .+'
        + '| during (?:your turn|combat|that player\'s next turn)'
        + '| this turn| until (?:the end of )?your next turn)?$',
    'i'
);
const CANT = new RegExp(
    `^(?:can't|cannot|doesn't|don't) (${CANT_ALTERNATIVES.join('|')})`
        + `((?: (?:${CANT_QUALIFIERS.join('|')}))*)`,
    'i'
);
const OR_BLOCK = /^or block /i;

export default class CantEffect extends Effect {
    static get pattern() {
        return CANT;
    }

    parseArguments(match) {
        this.restriction = match[1].toLowerCase();
        this.qualifier = match[2].trim().toLowerCase() || null;
        this.exceptionText = match[0].match(EXCEPT_BY)?.[1] ?? null;
        this.excepted = this.parseExcepted();
        this.objects = this.consumeRestrictedObjects();
        this.objectQualifier = this.objects ? this.consumeObjectQualifier() : null;
        this.blockingTargets = this.consumeBlockingTargets();
    }

    consumeBlockingTargets() {
        if (this.restriction !== 'attack' || !this.objects) return null;
        const start = this.remainingStr;
        if (!this.consumeText(OR_BLOCK)) return null;
        const targets = this.consume([PhraseList]);
        if (!targets?.isRecognized) this.remainingStr = start;
        return targets?.isRecognized ? targets : null;
    }

    consumeRestrictedObjects() {
        if (!OBJECT_RESTRICTIONS.has(this.restriction) || this.qualifier) return null;
        return this.consume([PhraseList]);
    }

    consumeObjectQualifier() {
        return this.consumeText(OBJECT_QUALIFIER)?.[0].toLowerCase() ?? null;
    }

    parseExcepted() {
        if (!this.exceptionText || !PhraseList.match(this.scribe, this.exceptionText))
            return null;
        const list = PhraseList.parse(this.scribe, [''], this.exceptionText);
        return list.remainingStr.trim() ? null : list;
    }

    get parts() {
        return [this.excepted, this.objects, this.blockingTargets].filter(Boolean);
    }

    get exceptedBy() {
        return this.excepted?.phrases ?? [];
    }

    get makesUnblockable() {
        return UNBLOCKABLE.test(this.raw);
    }

    get preventsAttacking() {
        return this.restriction === 'attack' || this.preventsAttackingAndBlocking;
    }

    get preventsBlocking() {
        return this.restriction === 'block' || this.preventsAttackingAndBlocking;
    }

    get preventsAttackingAndBlocking() {
        if (this.blockingTargets) return true;
        return COMBINED_COMBAT_BAN.test(this.restriction);
    }

    get isDirectBan() {
        return !this.objects
            && (this.qualifier === null || this.qualifier === 'this turn')
            && RESTRICTION_END.test(this.remainingStr);
    }

    get preventsNextUntap() {
        return NEXT_UNTAP.test(this.restriction);
    }

    get preventsRecurringUntap() {
        if (this.duration?.isTemporary) return false;
        return this.restriction === 'become untapped'
            || RECURRING_UNTAP.test(this.restriction);
    }

    get taxesAttacksOnController() {
        const restricted = `${this.objects?.raw ?? ''} ${this.objectQualifier ?? ''}`;
        return this.restriction === 'attack'
            && PROTECTED_ATTACK_TAX.test(restricted.trim());
    }

    get preventsSpellcasting() {
        return SPELL_CAST_BAN.test(this.restriction);
    }
}
