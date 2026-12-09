import { obtenirToken } from './api';

export type Movie = {
  tmdbId: number;
  title: string;
  genres?: string[];
  language?: string | null;
  releaseDate?: string | null;
  year?: number | null;
  voteAverage?: number | null;
  voteCount?: number | null;
  popularity?: number | null;
  posterPath?: string | null;
  overview?: string | null;
  updatedAt?: string | null;
};

export type Paginated<T> = {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number; updatedAt?: string | null };
};

export type Profile = {
  id: string; email: string; role: 'user' | 'admin'; createdAt?: string;
};

export type PipelineRun = {
  id: string;
  type?: string;
  trigger: 'scheduled' | 'manual';
  status: 'running' | 'succeeded' | 'failed';
  startedAt: string;
  endedAt?: string | null;
  durationMs?: number | null;
  counts?: { fetched: number; inserted: number; updated: number; rejected: number } | null;
  errorMessages?: string[];
};

export type AdminStats = {
  totalRuns: number;
  successRuns: number;
  failedRuns: number;
  successRate: number | null;
  averageDurationMs: number | null;
  lastRun: PipelineRun | null;
};

export type FilmKpis = {
  totalMovies: number;
  ratedMovies?: number;
  averageRating: number | null;
  mostRepresentedGenre: string | null;
  topRatedLanguage: string | null;
  updatedAt?: string | null;
  parameters?: { minVotes?: number; minRating?: number };
};

export type GenreStats = {
  genre: string;
  movieCount: number;
  averageRating?: number | null;
  medianRating?: number | null;
  ratedMovieCount?: number;
  minVotes?: number;
};

export type LanguageStats = {
  language: string;
  movieCount: number;
  wellRatedCount: number;
  percentage: number;
};

export type PopularityStats = {
  genre: string | null;
  correlation: { pearson: number | null; spearman: number | null; n: number };
  data: Array<{ tmdbId: number; title: string; popularity: number; voteAverage: number }>;
  minVotes: number;
  updatedAt?: string | null;
};

export function hasAdminToken() { return Boolean(obtenirToken()); }

export function formatDate(value: string | null | undefined): string {
  if (!value) return 'Non disponible';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? 'Non disponible' : d.toLocaleString('fr-CA');
}

export function apiError(error: unknown): string {
  return error instanceof Error ? error.message : 'Erreur inconnue';
}
