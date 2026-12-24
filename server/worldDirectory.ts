import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  buildDirectoryStoreFromRows,
  searchDirectoryStore,
  type CompactWorldRow,
  type SearchDirectoryParams,
} from '../src/utils/worldDirectoryCore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function loadServerWorldRows(): CompactWorldRow[] {
  const dataPath = path.resolve(__dirname, '../data/world_universities.json');
  try {
    const raw = fs.readFileSync(dataPath, 'utf8');
    return JSON.parse(raw) as CompactWorldRow[];
  } catch (err) {
    console.warn('Could not load data/world_universities.json:', err);
    return [];
  }
}

const STORE = buildDirectoryStoreFromRows(loadServerWorldRows());

export type { SearchDirectoryParams };

export function searchGlobalDirectory(params: SearchDirectoryParams) {
  return searchDirectoryStore(STORE, params);
}
