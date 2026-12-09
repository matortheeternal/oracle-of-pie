import fs from 'node:fs';
import zlib from 'node:zlib';
import readline from 'node:readline';

export default async function* jsonlGz(path) {
    const input = fs.createReadStream(path).pipe(zlib.createGunzip());
    const lines = readline.createInterface({ input, crlfDelay: Infinity });
    for await (const line of lines) if (line.trim()) yield JSON.parse(line);
}
