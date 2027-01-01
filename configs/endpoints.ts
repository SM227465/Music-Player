export const DEFAULT_ASSISTANCE_API = 'https://jiosaavn-scraper.onrender.com/api/jiosaavn';
/** Our copy of https://github.com/sumitkolhe/jiosaavn-api, with its own daily limit. */
export const DEFAULT_BASE_API = 'https://jiosaavn-api.sm227465.workers.dev/api';
/** The author's copy. Everyone shares its daily limit. */
const PUBLIC_BASE_API = 'https://saavn.sumit.co/api';

/** The same API at another address, for when `base` is down or over its limit. None for an address someone typed in. */
export function backupFor(base?: string): string | undefined {
  if (base === DEFAULT_BASE_API) return PUBLIC_BASE_API;
  if (base === PUBLIC_BASE_API) return DEFAULT_BASE_API;
  return undefined;
}

const clean = (url: string | undefined, fallback: string) => url?.trim().replace(/\/+$/, '') || fallback;

/** API base URLs, overridable from Profile > API endpoints. */
export const apiEndpoints = {
  assistance: DEFAULT_ASSISTANCE_API,
  base: DEFAULT_BASE_API,
  apply(config: { assistanceApiUrl?: string; baseApiUrl?: string }) {
    apiEndpoints.assistance = clean(config.assistanceApiUrl, DEFAULT_ASSISTANCE_API);
    apiEndpoints.base = clean(config.baseApiUrl, DEFAULT_BASE_API);
  },
};
