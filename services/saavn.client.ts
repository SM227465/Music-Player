import axios from 'axios';

import { Language } from '@/configs/languages';
import { AlbumResult } from '@/types/albumSearch';
import { ArtistResult } from '@/types/artistSearch';
import { FeedItem, HomeShelf } from '@/types/feed';
import { Image } from '@/types/searchSong';
import { decodeHtmlEntities } from '@/utils/htmlDecode';

/**
 * JioSaavn's own API, called from the phone like its website does. Results follow the
 * listener's country; the public API's server sits elsewhere and misses most international songs.
 */
const API_URL = 'https://www.jiosaavn.com/api.php';

export interface Page<T> {
  items: T[];
  hasMore: boolean;
}

interface RawArtist {
  id: string;
  name: string;
  role?: string;
  image?: string;
  perma_url?: string;
}

interface RawItem {
  id: string;
  title: string;
  type: string;
  image?: string;
  perma_url?: string;
  year?: string;
  language?: string;
  explicit_content?: string;
  subtitle?: string;
  count?: number;
  more_info?: { artistMap?: { primary_artists?: RawArtist[]; artists?: RawArtist[] } | [] };
}

interface RawHome {
  modules?: Record<string, { source?: string; title?: string; position?: number }>;
  [source: string]: unknown;
}

interface RawResults<T> {
  total?: number;
  start?: number;
  results?: T[];
}

export interface RawSuggestions {
  topquery?: { data?: RawItem[] };
  songs?: { data?: RawItem[] };
  albums?: { data?: RawItem[] };
  artists?: { data?: RawItem[] };
}

async function call<T>(name: string, params: Record<string, string | number>, language?: Language): Promise<T> {
  const { data } = await axios.get(API_URL, {
    params: { __call: name, _format: 'json', _marker: 0, api_version: 4, ctx: 'web6dot0', ...params },
    timeout: 8000,
    // JioSaavn reads the language from a cookie. Without credentials, saved cookies can't replace it.
    ...(language && { headers: { Cookie: `L=${language}` }, withCredentials: false }),
  });
  if (!data || typeof data !== 'object' || data.error) throw new Error(`JioSaavn ${name} failed`);
  return data as T;
}

const images = (url = ''): Image[] => ['50x50', '150x150', '500x500'].map((quality) => ({ quality, url: url.replace(/(50x50|150x150)/, quality) }));

const toArtist = (artist: RawArtist): ArtistResult => ({
  id: artist.id,
  name: artist.name,
  role: artist.role ?? '',
  image: images(artist.image),
  type: 'artist',
  url: artist.perma_url ?? '',
});

function toAlbum(item: RawItem): AlbumResult {
  const map = item.more_info?.artistMap;
  const artists = (map && !Array.isArray(map) ? (map.primary_artists ?? []) : []).map(toArtist);
  return {
    id: item.id,
    name: item.title,
    description: '',
    url: item.perma_url ?? '',
    year: Number(item.year) || 0,
    type: 'album',
    playCount: null,
    language: item.language ?? '',
    explicitContent: item.explicit_content === '1',
    artists: { primary: artists, featured: [], all: artists },
    image: images(item.image),
  };
}

export const toFeedItem = (item: RawItem): FeedItem => ({
  id: item.id,
  type: item.type,
  title: decodeHtmlEntities(item.title),
  url: item.perma_url ?? '',
  image: item.image ?? '',
});

/** A home item with a line under its title: the artists, the follower count or the number of songs. */
function toHomeItem(item: RawItem): FeedItem {
  const map = item.more_info?.artistMap;
  const artists = map && !Array.isArray(map) ? (map.primary_artists?.length ? map.primary_artists : (map.artists ?? [])) : [];
  const names = [...new Set(artists.map((artist) => artist.name?.trim()).filter(Boolean))].slice(0, 3).join(', ');
  return { ...toFeedItem(item), subtitle: decodeHtmlEntities(names || item.subtitle || (item.count ? `${item.count} songs` : '')) };
}

const PAGE_SIZE = 20;

async function search<T, R>(name: string, query: string, page: number, map: (raw: T) => R): Promise<Page<R>> {
  const data = await call<RawResults<T>>(name, { q: query, p: page, n: PAGE_SIZE });
  const results = data.results ?? [];
  return { items: results.map(map), hasMore: results.length > 0 && page * PAGE_SIZE < (data.total ?? 0) };
}

export const saavnClient = {
  async homeShelves(language: Language): Promise<HomeShelf[]> {
    const home = await call<RawHome>('webapi.getLaunchData', {}, language);
    const modules = Object.entries(home.modules ?? {}).sort(([, a], [, b]) => (a.position ?? 0) - (b.position ?? 0));
    return modules.flatMap(([name, module]) => {
      const key = module.source ?? name;
      const raw = home[key];
      // "What's hot in <city>" goes by the network's address, which is often another city.
      if (!Array.isArray(raw) || key === 'city_mod') return [];
      // Artist stations carry the artist's ID, so they can open the artist's page.
      const isArtists = key === 'artist_recos';
      const items = (raw as RawItem[])
        .filter((item) => item.id && item.title && item.perma_url)
        .slice(0, PAGE_SIZE)
        .map((item) => toHomeItem(isArtists ? { ...item, type: 'artist', subtitle: '' } : item));
      return items.length > 0 ? [{ key, title: isArtists ? 'Popular artists' : decodeHtmlEntities(module.title ?? key), items }] : [];
    });
  },

  suggestions: (query: string) => call<RawSuggestions>('autocomplete.get', { query }),

  /** IDs only: the public API turns them into playable songs. */
  songIds: (query: string, page: number) => search<RawItem, string>('search.getResults', query, page, (song) => song.id),
  albums: (query: string, page: number) => search('search.getAlbumResults', query, page, toAlbum),
  playlists: (query: string, page: number) => search('search.getPlaylistResults', query, page, toFeedItem),

  async artists(query: string, page: number): Promise<Page<ArtistResult>> {
    const { items, hasMore } = await search('search.getArtistResults', query, page, toArtist);
    // Misspelled and combined credits have no photo. Keep them only when there is nothing better.
    const known = items.filter((artist) => !artist.image[0].url.includes('artist-default'));
    return { items: known.length > 0 ? known : items, hasMore };
  },

  /** What JioSaavn's radio plays after a song. Throws when it has no station for it. */
  async similarSongIds(songId: string): Promise<string[]> {
    const ctx = 'android'; // radio only answers this client
    const { stationid } = await call<{ stationid?: string }>('webradio.createEntityStation', { ctx, entity_id: JSON.stringify([songId]), entity_type: 'queue' });
    if (!stationid) throw new Error('No station for this song');
    const tracks = await call<Record<string, { song?: RawItem } | string>>('webradio.getSong', { ctx, stationid, k: PAGE_SIZE });
    return Object.values(tracks).flatMap((track) => (typeof track === 'object' && track.song ? track.song.id : []));
  },

  async artistSongIds(artistId: string, page: number, category: string, sortOrder: string): Promise<Page<string>> {
    const data = await call<{ topSongs?: { songs?: RawItem[]; last_page?: boolean } }>('artist.getArtistMoreSong', { artistId, page, category, sort_order: sortOrder });
    const songs = data.topSongs?.songs ?? [];
    return { items: songs.map((song) => song.id), hasMore: songs.length > 0 && !data.topSongs?.last_page };
  },

  async artistAlbums(artistId: string, page: number, category: string, sortOrder: string): Promise<Page<AlbumResult>> {
    const data = await call<{ topAlbums?: { albums?: RawItem[]; last_page?: boolean } }>('artist.getArtistMoreAlbum', { artistId, page, category, sort_order: sortOrder });
    const albums = data.topAlbums?.albums ?? [];
    return { items: albums.map(toAlbum), hasMore: albums.length > 0 && !data.topAlbums?.last_page };
  },
};

/** Uses the second source when the first fails, for example in a browser, which blocks calls to JioSaavn. */
export async function withFallback<T>(first: () => Promise<T>, second: () => Promise<T>): Promise<T> {
  try {
    return await first();
  } catch {
    return second();
  }
}
