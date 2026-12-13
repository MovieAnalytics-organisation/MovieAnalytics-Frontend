import { apiRequest } from './api';
import type { Movie, Paginated, PipelineRun, AdminStats } from './types';

export type MovieChanges = {
  title?: string; releaseDate?: string; genres?: string[]; language?: string;
  voteAverage?: number; voteCount?: number; popularity?: number; posterPath?: string;
};

export const adminApi = {
  stats: () => apiRequest<AdminStats>('/admin/stats'),
  runs: (page = 1, limit = 20) =>
    apiRequest<Paginated<PipelineRun>>('/admin/pipeline/runs?page=' + page + '&limit=' + limit),
  run: (id: string) => apiRequest<PipelineRun>('/admin/pipeline/runs/' + encodeURIComponent(id)),
  start: () => apiRequest<{ id: string; status: string; startedAt: string }>('/admin/pipeline/run', { method: 'POST' }),
  startQuick: () => apiRequest<{ id: string; status: string; startedAt: string }>('/admin/pipeline/run/quick', { method: 'POST' }),
  movies: (page: number, q: string) => {
    const params = new URLSearchParams({ page: String(page), limit: '12' });
    if (q.trim()) params.set('q', q.trim());
    return apiRequest<Paginated<Movie>>('/movies?' + params);
  },
  createMovie: (data: MovieChanges & { tmdbId: number; title: string }) =>
    apiRequest<Movie>('/movies', { method: 'POST', body: JSON.stringify(data) }),
  updateMovie: (tmdbId: number, data: MovieChanges) =>
    apiRequest<Movie>('/movies/' + tmdbId, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteMovie: (tmdbId: number) => apiRequest<void>('/movies/' + tmdbId, { method: 'DELETE' }),
};
