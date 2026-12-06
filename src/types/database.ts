export type MovieStatus = 'ongoing' | 'completed';
export type AspectRatio = '16:9' | '9:16';

export const MOVIE_GENRES = [
  'Tất cả',
  'Hài hước',
  'Kinh dị',
  'Viễn tưởng',
  'Drama AI',
  'Hành động',
  'Hoạt hình AI',
  'Khác',
] as const;

export type MovieGenre = (typeof MOVIE_GENRES)[number];

export interface Movie {
  id: string;
  title: string;
  slug: string;
  description: string;
  genre: string;
  status: MovieStatus;
  aspect_ratio: AspectRatio;
  poster_url: string | null;
  banner_url: string | null;
  is_featured: boolean;
  views: number;
  likes: number;
  created_at: string;
  updated_at: string;
}

export interface MovieWithEpisodeCount extends Movie {
  episode_count: number;
}

export interface Episode {
  id: string;
  movie_id: string;
  episode_number: number;
  title: string;
  description: string;
  video_url: string;
  duration: string | null;
  views: number;
  created_at: string;
  updated_at: string;
}

export interface MovieDetail extends Movie {
  episodes: Episode[];
}
