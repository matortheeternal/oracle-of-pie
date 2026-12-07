import { ActivationCost } from 'mana-scribe';
import Node from '../core/Node.js';
import { TypeParameter, parseParameters } from '../parameters/index.js';

const MANA_PARAMETER = /^\{[^}]+\}(?:\{[^}]+\})*$/;
const NAMED_PARTNER = / with$/;
const LEADING_SEPARATOR = /^(?:\s*—\s*|\s+|(?=\{))/;
const EQUIP_ALTERNATIVE = /^ or (\{[^}]+\}(?:\{[^}]+\})*)/;
const TYPE_SPECIFIC = /^(?<type>artifact|creature|enchantment) (offering|landwalk)\b/i;

function trimConsumed(source, remainingLength) {
    const consumed = source.slice(0, source.length - remainingLength);
    return consumed.replace(LEADING_SEPARATOR, '').trim();
}

export default class Keyword extends Node {
    static match(scribe, str) {
        return str.match(scribe.keywordPattern) ?? this.matchTypeSpecific(scribe, str);
    }

    static matchTypeSpecific(scribe, str) {
        const match = str.match(TYPE_SPECIFIC);
        if (!match || !scribe.isKeyword(match[2])) return null;
        return [match[0], match[2], match.groups.type];
    }

    constructor(scribe, match, str) {
        super(scribe, match, str);
        this.name = match[1].toLowerCase();
        this.typedParameters = [];
        this.readParameter(match[2]);
        this.alternativeEquipCost = this.readAlternativeEquipCost();
    }

    readParameter(defaultParameter) {
        const definition = this.scribe.definitions.keywords.definitionFor(this.name);
        const configured = definition?.parameterPattern;
        if (configured) return this.readConfiguredParameter(configured);
        this.readTypedParameters(defaultParameter);
    }

    readTypedParameters(defaultParameter) {
        const source = this.remainingStr;
        const { parameters, remaining } = parseParameters(source, {
            strict: true,
            keywordName: this.name
        });
        if (!parameters.length) {
            this.applyDefaultParameter(defaultParameter);
            return;
        }
        this.typedParameters = parameters;
        this.remainingStr = remaining;
        this.parameter = trimConsumed(source, remaining.length) || null;
    }

    applyDefaultParameter(defaultParameter) {
        this.parameter = defaultParameter ?? null;
        if (!defaultParameter) return;
        this.typedParameters = [
            { key: 'type', parameter: new TypeParameter(defaultParameter) }
        ];
    }

    readConfiguredParameter(pattern) {
        const parameter = this.remainingStr.match(pattern);
        this.parameters = parameter?.groups ?? null;
        this.parameter = this.parameters?.cost ?? parameter?.[1] ?? null;
        if (parameter?.[0])
            this.remainingStr = this.remainingStr.slice(parameter[0].length);
    }

    readAlternativeEquipCost() {
        if (this.name !== 'equip' || !this.hasManaParameter) return null;
        const alternative = this.remainingStr.match(EQUIP_ALTERNATIVE);
        if (!alternative) return null;
        this.remainingStr = this.remainingStr.slice(alternative[0].length);
        return alternative[1];
    }

    get takesName() {
        return NAMED_PARTNER.test(this.name);
    }

    get manaParameter() {
        const first = this.typedParameters[0]?.parameter;
        if (first?.isMana) return first.raw;
        return MANA_PARAMETER.test(this.parameter ?? '') ? this.parameter : null;
    }

    get hasManaParameter() {
        return Boolean(this.manaParameter);
    }

    get manaColors() {
        if (!this.manaParameter) return [];
        return ActivationCost.parse(this.manaParameter).colors;
    }
}
