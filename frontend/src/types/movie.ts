export interface Movie {
  id: number;
  title: string;
  description: string | null;
  durationMinutes: number;
  genre: string | null;
  actors: string | null;
  posterUrl: string | null;
  trailerUrl: string | null;
  releaseDate: string | null;
  language: string | null;
  director: string | null;
  certification: string | null;
  rating: number | null;
  active: boolean;
  createdAt: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}
