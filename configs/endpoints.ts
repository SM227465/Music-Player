export const DEFAULT_ASSISTANCE_API = 'https://jiosaavn-scraper.onrender.com/api/jiosaavn';
export const DEFAULT_BASE_API = 'https://saavn.sumit.co/api';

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
