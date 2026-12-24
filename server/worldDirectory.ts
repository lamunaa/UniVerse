import worldRowsJson from '../data/world_universities.json';
import {
  buildDirectoryStoreFromRows,
  searchDirectoryStore,
  type CompactWorldRow,
  type SearchDirectoryParams,
} from '../src/utils/worldDirectoryCore';

const STORE = buildDirectoryStoreFromRows(worldRowsJson as CompactWorldRow[]);

export type { SearchDirectoryParams };

export function searchGlobalDirectory(params: SearchDirectoryParams) {
  return searchDirectoryStore(STORE, params);
}
