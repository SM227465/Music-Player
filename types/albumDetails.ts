import { ArtistsGroup, Image, Song } from './searchSong';

export interface AlbumDetail {
  id: string;
  name: string;
  description: string;
  year: number | null;
  type: string;
  language: string;
  songCount: number | null;
  url: string;
  artists: ArtistsGroup;
  image: Image[];
  songs: Song[];
}
