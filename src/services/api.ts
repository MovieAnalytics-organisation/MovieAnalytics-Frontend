const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1').replace(/\/$/, '');
export const TOKEN_KEY = 'movie_token';

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}
export function enregistrerToken(token: string): void {
  sessionStorage.setItem(TOKEN_KEY, token);
  window.dispatchEvent(new Event('movie-auth-change'));
}
export function obtenirToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY);
}
export function supprimerToken(): void {
  sessionStorage.removeItem(TOKEN_KEY);
  window.dispatchEvent(new Event('movie-auth-change'));
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body !== undefined && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  const token = obtenirToken();
  if (token) headers.set('Authorization', 'Bearer ' + token);
  let response: Response;
  try {
    response = await fetch(API_URL + path, { ...options, headers });
  } catch {
    throw new ApiError(0, 'Impossible de joindre le backend. Vérifiez que NestJS est démarré et que VITE_API_URL est correcte.');
  }
  if (!response.ok) {
    let detail = 'Requête refusée par le serveur.';
    try {
      const body: { detail?: string; message?: string | string[]; title?: string } = await response.json();
      detail = body.detail || (Array.isArray(body.message) ? body.message.join(', ') : body.message) || body.title || detail;
    } catch { /* HTTP sans corps JSON */ }
    if (response.status === 401) detail = 'Session expirée ou authentification requise. Veuillez vous reconnecter.';
    if (response.status === 403) detail = 'Accès réservé à un administrateur.';
    if (response.status === 409 && !detail) detail = 'Un traitement est déjà en cours.';
    throw new ApiError(response.status, detail);
  }
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  return text ? JSON.parse(text) as T : undefined as T;
}

export type ApiPage<T> = {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number; updatedAt?: string | null };
};
export type CurrentUser = { id: string; email: string; role: 'user' | 'admin'; createdAt: string };
export type Movie = {
  tmdbId: number; title: string; genres?: string[]; language?: string | null;
  releaseDate?: string | null; year?: number | null; voteAverage?: number | null;
  voteCount?: number | null; popularity?: number | null; posterPath?: string | null;
  overview?: string | null; director?: string | null; runtime?: number | null; updatedAt?: string;
};
export type MoviePayload = {
  title: string; genres?: string[]; language?: string; releaseDate?: string;
  voteAverage?: number; voteCount?: number; popularity?: number; posterPath?: string;
};
export const formatNombre = (value: number | null | undefined): string =>
  value == null ? '—' : value.toLocaleString('fr-CA');
export const formatDate = (value: string | null | undefined): string => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('fr-CA');
};
