import { searchGlobalDirectory } from '../../../server/worldDirectory';

interface PagesFunctionContext {
  request: Request;
}

/**
 * Cloudflare Pages Function: GET /api/universities/search
 * The world directory is bundled with this function at deploy time, so the
 * endpoint can search the full dataset without a separate Express server.
 */
export const onRequestGet = ({ request }: PagesFunctionContext): Response => {
  const url = new URL(request.url);
  const query = url.searchParams;
  const numberParam = (key: string, fallback: number) => {
    const raw = query.get(key);
    if (raw === null || raw.trim() === '') return fallback;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  const result = searchGlobalDirectory({
    q: query.get('q') ?? '',
    country: query.get('country') ?? 'all',
    budget: query.get('budget') ?? 'all',
    scholarship: query.get('scholarship') ?? 'all',
    offset: Math.max(0, Math.floor(numberParam('offset', 0))),
    limit: Math.min(50, Math.max(1, Math.floor(numberParam('limit', 12)))),
  });

  return Response.json(result, {
    headers: {
      'Cache-Control': 'public, max-age=30, s-maxage=60',
      'X-UniVerse-Directory-Count': String(result.totalDirectoryCount),
    },
  });
};
