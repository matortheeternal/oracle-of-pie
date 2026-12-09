import fs from 'node:fs';
import zlib from 'node:zlib';
import readline from 'node:readline';

const QUOTE = '"';
const SEPARATOR = ',';

function splitQuoted(line) {
    const cells = [];
    let cell = '';
    let quoted = false;
    for (const char of line) {
        if (char === QUOTE) {
            quoted = !quoted;
            continue;
        }
        if (char === SEPARATOR && !quoted) {
            cells.push(cell);
            cell = '';
            continue;
        }
        cell += char;
    }
    cells.push(cell);
    return cells;
}

function splitLine(line) {
    return line.includes(QUOTE) ? splitQuoted(line) : line.split(SEPARATOR);
}

export default async function* csvRows(path) {
    const input = fs.createReadStream(path).pipe(zlib.createGunzip());
    const lines = readline.createInterface({ input, crlfDelay: Infinity });
    for await (const line of lines) if (line) yield splitLine(line);
}
