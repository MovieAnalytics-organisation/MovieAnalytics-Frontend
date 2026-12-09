const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1').replace(/\/$/, '');

export const TOKEN_KEY = 'movie_token';

export function enregistrerToken(token: string) {
  sessionStorage.setItem(TOKEN_KEY, token);
  window.dispatchEvent(new Event('movie-auth-changed'));
}

export function obtenirToken() {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function supprimerToken() {
  sessionStorage.removeItem(TOKEN_KEY);
  window.dispatchEvent(new Event('movie-auth-changed'));
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  const token = obtenirToken();
  if (token) headers.set('Authorization', 'Bearer ' + token);
  const response = await fetch(API_URL + path, { ...options, headers });
  if (!response.ok) {
    let message = 'Erreur HTTP ' + response.status;
    try {
      const problem = (await response.json()) as { detail?: string; message?: string | string[]; title?: string };
      message = problem.detail || (Array.isArray(problem.message) ? problem.message.join(', ') : problem.message) || problem.title || message;
    } catch { /* réponse non JSON */ }
    throw new ApiError(response.status, message);
  }
  if (response.status === 204) return undefined as T;
  const body = await response.text();
  return body ? JSON.parse(body) as T : undefined as T;
}
