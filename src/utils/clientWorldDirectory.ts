import {
  buildDirectoryStoreFromRows,
  searchDirectoryStore,
  type CompactWorldRow,
  type DirectoryStore,
  type SearchDirectoryParams,
  type SearchDirectoryResult,
} from './worldDirectoryCore';

let cachedStore: DirectoryStore | null = null;
let loadingPromise: Promise<DirectoryStore | null> | null = null;
let serverSearchApiAvailable: boolean | null = null;
let serverPhotoApiAvailable: boolean | null = null;

export function isServerSearchApiAvailable(): boolean {
  return serverSearchApiAvailable !== false;
}

export function markServerSearchApiUnavailable(): void {
  serverSearchApiAvailable = false;
}

export function markServerSearchApiAvailable(): void {
  serverSearchApiAvailable = true;
}

export function isServerPhotoApiAvailable(): boolean {
  return serverPhotoApiAvailable !== false;
}

export function markServerPhotoApiUnavailable(): void {
  serverPhotoApiAvailable = false;
}

export function isJsonResponse(res: Response): boolean {
  const contentType = res.headers.get('content-type') || '';
  return contentType.toLowerCase().includes('application/json');
}

export async function loadClientWorldDirectory(): Promise<DirectoryStore | null> {
  if (cachedStore) return cachedStore;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    try {
      const res = await fetch('/data/world_universities.json');
      if (!res.ok || !isJsonResponse(res)) {
        return null;
      }
      const rows = (await res.json()) as CompactWorldRow[];
      if (!Array.isArray(rows) || rows.length === 0) {
        return null;
      }
      cachedStore = buildDirectoryStoreFromRows(rows);
      return cachedStore;
    } catch {
      return null;
    } finally {
      loadingPromise = null;
    }
  })();

  return loadingPromise;
}

export async function searchClientWorldDirectory(
  params: SearchDirectoryParams
): Promise<SearchDirectoryResult | null> {
  const store = await loadClientWorldDirectory();
  if (!store) return null;
  return searchDirectoryStore(store, params);
}
