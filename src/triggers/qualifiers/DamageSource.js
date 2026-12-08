import Parser from '../../core/Parser.js';
import { PHRASE_PARSERS } from '../../phrases/index.js';

const BY = /^by /i;

function readSource(scribe, str) {
    const parser = new Parser(scribe, null, '');
    return parser.parseNext(str.slice(str.match(BY)[0].length), PHRASE_PARSERS);
}

export default class DamageSource extends Parser {
    static match(scribe, str) {
        if (!BY.test(str)) return null;
        const source = readSource(scribe, str);
        if (!source?.isRecognized) return null;
        const text = str.slice(0, str.length - source.remainingStr.length);
        return Object.assign([text], { source });
    }

    constructor(scribe, match, str) {
        super(scribe, match, str);
        this.source = match.source;
    }

    get children() {
        return [this.source];
    }
}
