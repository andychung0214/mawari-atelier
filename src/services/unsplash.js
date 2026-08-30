const API_ROOT = 'https://api.unsplash.com';
const UTM = 'utm_source=mawari_atelier&utm_medium=referral';

export class UnsplashError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = 'UnsplashError';
    this.status = status;
  }
}

function withUtm(url) {
  if (!url) return '';
  const parsed = new URL(url);
  parsed.searchParams.set('utm_source', 'mawari_atelier');
  parsed.searchParams.set('utm_medium', 'referral');
  return parsed.toString();
}

export function buildSearchUrl({ query, page = 1, perPage = 12 }) {
  const url = new URL('/search/photos', API_ROOT);
  url.searchParams.set('query', String(query ?? '').trim());
  url.searchParams.set('page', String(Math.max(1, Math.trunc(page))));
  url.searchParams.set('per_page', String(Math.min(30, Math.max(1, Math.trunc(perPage)))));
  url.searchParams.set('orientation', 'portrait');
  url.searchParams.set('content_filter', 'high');
  return url.toString();
}

export function mapUnsplashError(status) {
  if (status === 401) return 'Access Key 無效，請確認後再試一次。';
  if (status === 403) return '此 Access Key 沒有執行搜尋的權限。';
  if (status === 429) return 'Unsplash 請求次數已達上限，請稍後再試。';
  if (status >= 500) return 'Unsplash 服務暫時無法使用，請稍後再試。';
  return '無法取得 Unsplash 圖片，請檢查網路後重試。';
}

export function normalizeUnsplashResponse(payload, category) {
  if (!payload || !Array.isArray(payload.results)) return [];
  return payload.results.flatMap((photo) => {
    if (!photo?.id || !photo.urls?.small || !photo.user?.name || !photo.user?.links?.html || !photo.links?.html || !photo.links?.download_location) {
      return [];
    }
    return [{
      id: `unsplash-${photo.id}`,
      name: photo.alt_description || 'Unsplash 單品',
      category,
      source: 'unsplash',
      thumbnailUrl: photo.urls.small,
      imageUrl: photo.urls.regular || photo.urls.small,
      attribution: {
        photographer: photo.user.name,
        photographerUrl: withUtm(photo.user.links.html),
        photoUrl: withUtm(photo.links.html),
        providerUrl: `https://unsplash.com/?${UTM}`
      },
      downloadLocation: photo.links.download_location
    }];
  });
}

function requestHeaders(accessKey) {
  return {
    Authorization: `Client-ID ${accessKey}`,
    'Accept-Version': 'v1'
  };
}

export async function searchUnsplash({
  fetchImpl = globalThis.fetch,
  accessKey,
  query,
  category,
  page = 1,
  signal
}) {
  if (!String(accessKey ?? '').trim()) {
    throw new UnsplashError('請先輸入 Unsplash Access Key。', 401);
  }
  if (!String(query ?? '').trim()) {
    throw new UnsplashError('請輸入想搜尋的服飾。');
  }
  let response;
  try {
    response = await fetchImpl(buildSearchUrl({ query, page, perPage: 12 }), {
      headers: requestHeaders(accessKey),
      signal
    });
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    throw new UnsplashError('網路連線中斷，請確認連線後重試。');
  }
  if (!response.ok) throw new UnsplashError(mapUnsplashError(response.status), response.status);
  try {
    return normalizeUnsplashResponse(await response.json(), category);
  } catch {
    throw new UnsplashError('Unsplash 回傳了無法解析的資料。');
  }
}

export async function trackUnsplashDownload({
  fetchImpl = globalThis.fetch,
  accessKey,
  downloadLocation
}) {
  if (!accessKey || !downloadLocation) return { ok: false };
  try {
    const response = await fetchImpl(downloadLocation, { headers: requestHeaders(accessKey) });
    return { ok: response.ok };
  } catch {
    return { ok: false };
  }
}

export function createLatestRequestGuard() {
  let latest = 0;
  return {
    begin() {
      latest += 1;
      return latest;
    },
    isLatest(id) {
      return id === latest;
    }
  };
}
