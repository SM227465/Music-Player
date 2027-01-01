/** Anything a home shelf or the top searches can show. */
export interface FeedItem {
  id: string;
  type: string;
  title?: string;
  name?: string;
  subtitle?: string;
  followers?: string;
  url: string;
  image: string;
}

export interface HomeShelf {
  key: string;
  title: string;
  items: FeedItem[];
}
