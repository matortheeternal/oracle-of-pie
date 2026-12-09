import path from 'node:path';
import csvRows from './csvRows.js';
import GameAggregate from './GameAggregate.js';
import { writeJson } from '../shared/files.js';
import { PATHS } from '../shared/paths.js';

const [source, outDir = PATHS.estimateGames] = process.argv.slice(2);
const USAGE = 'usage: npm run estimate-games -- <game_data_public.SET.EVENT.csv.gz>';
if (!source) throw new Error(USAGE);

let aggregate = null;
for await (const row of csvRows(source)) {
    if (!aggregate) {
        aggregate = new GameAggregate(row);
        continue;
    }
    aggregate.add(row);
}
const outPath = path.join(outDir, `${aggregate.expansion}.json`);
writeJson(outPath, aggregate);
const { expansion, all: { total: { games }, cards } } = aggregate;
const cardCount = Object.keys(cards).length;
console.log(expansion, games, 'games', cardCount, 'cards ->', outPath);
