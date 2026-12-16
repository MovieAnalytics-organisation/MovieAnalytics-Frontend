import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { apiRequest, obtenirToken } from '../services/api';
import type { Movie, Paginated } from '../services/types';
import { apiError, formatDate } from '../services/types';
import './admin.css';

type MovieForm = {
  tmdbId: string;
  title: string;
  releaseDate: string;
  genres: string;
  language: string;
  voteAverage: string;
  voteCount: string;
  popularity: string;
  posterPath: string;
};
const empty: MovieForm = { tmdbId: '', title: '', releaseDate: '', genres: '', language: '', voteAverage: '', voteCount: '', popularity: '', posterPath: '' };

const genres = ['Action', 'Aventure', 'Animation', 'Comédie', 'Documentaire', 'Drame', 'Horreur', 'Science-Fiction', 'Thriller'];

export default function AdminMoviesPage() {
  const navigate = useNavigate();
  const [authorized, setAuthorized] = useState(false);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [genre, setGenre] = useState('');
  const [form, setForm] = useState<MovieForm>(empty);
  const [editing, setEditing] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function verify() {
      if (!obtenirToken()) { navigate('/login', { replace: true }); return; }
      try {
        const me = await apiRequest<{ role: string }>('/users/me');
        if (!active) return;
        if (me.role !== 'admin') navigate('/', { replace: true });
        else setAuthorized(true);
      } catch { if (active) navigate('/login', { replace: true }); }
    }
    void verify();
    return () => { active = false; };
  }, [navigate]);

  useEffect(() => {
    if (!authorized) return;
    let active = true;
    const params = new URLSearchParams({ page: String(page), limit: '10' });
    if (submitted) params.set('q', submitted);
    if (genre) params.set('genre', genre);
    apiRequest<Paginated<Movie>>('/movies?' + params)
      .then(response => {
        if (!active) return;
        setMovies(response.data);
        setTotalPages(Math.max(1, response.meta.totalPages));
        setUpdatedAt(response.meta.updatedAt ?? null);
        setError('');
      }).catch(err => { if (active) setError('Chargement impossible : ' + apiError(err)); });
    return () => { active = false; };
  }, [authorized, page, submitted, genre, reload]);

  function startEdit(movie: Movie) {
    setEditing(movie.tmdbId);
    setForm({
      tmdbId: String(movie.tmdbId),
      title: movie.title,
      releaseDate: movie.releaseDate?.slice(0, 10) ?? '',
      genres: movie.genres?.join(', ') ?? '',
      language: movie.language ?? '',
      voteAverage: movie.voteAverage == null ? '' : String(movie.voteAverage),
      voteCount: movie.voteCount == null ? '' : String(movie.voteCount),
      popularity: movie.popularity == null ? '' : String(movie.popularity),
      posterPath: movie.posterPath ?? '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function resetForm() { setEditing(null); setForm(empty); }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(''); setMessage(''); setBusy(true);
    const body: Record<string, string | number | string[]> = { title: form.title.trim() };
    if (form.releaseDate) body.releaseDate = form.releaseDate;
    if (form.genres.trim()) body.genres = form.genres.split(',').map(v => v.trim()).filter(Boolean);
    if (form.language) body.language = form.language.toLowerCase();
    if (form.voteAverage !== '') body.voteAverage = Number(form.voteAverage);
    if (form.voteCount !== '') body.voteCount = Number(form.voteCount);
    if (form.popularity !== '') body.popularity = Number(form.popularity);
    if (form.posterPath) body.posterPath = form.posterPath;
    try {
      if (editing === null) {
        body.tmdbId = Number(form.tmdbId);
        await apiRequest('/movies', { method: 'POST', body: JSON.stringify(body) });
        setMessage('Film créé avec succès.');
      } else {
        await apiRequest('/movies/' + editing, { method: 'PATCH', body: JSON.stringify(body) });
        setMessage('Film mis à jour avec succès.');
      }
      resetForm(); setReload(v => v + 1);
    } catch (err) { setError('Enregistrement impossible : ' + apiError(err)); }
    finally { setBusy(false); }
  }

  async function remove(movie: Movie) {
    if (!window.confirm('Supprimer définitivement « ' + movie.title + ' » ?')) return;
    setBusy(true); setError(''); setMessage('');
    try {
      await apiRequest('/movies/' + movie.tmdbId, { method: 'DELETE' });
      setMessage('Film supprimé.');
      if (movies.length === 1 && page > 1) setPage(page - 1);
      else setReload(v => v + 1);
    } catch (err) { setError('Suppression impossible : ' + apiError(err)); }
    finally { setBusy(false); }
  }

  if (!authorized) return <main className="admin-container"><p>Vérification de l'accès administrateur…</p></main>;

  return (
    <main className="admin-container">
      <div className="admin-heading"><div><span className="eyebrow">MOVIEANALYTICS / ADMIN</span><h1>Gestion des films</h1><p>Ajouter, corriger ou supprimer des films dans la couche Silver.</p></div><Link className="admin-secondary-button" to="/admin">← Pipeline et statistiques</Link></div>
      {error && <p className="admin-alert" role="alert">{error}</p>}
      {message && <p className="admin-success" role="status">{message} Les analyses Gold doivent être recalculées après modification.</p>}
      <section className="admin-card">
        <h2>{editing === null ? 'Ajouter un film' : 'Modifier le film ' + editing}</h2>
        <form onSubmit={submit} className="admin-form">
          <label>Identifiant TMDB<input type="number" required min={1} disabled={editing !== null} value={form.tmdbId} onChange={e => setForm({ ...form, tmdbId: e.target.value })} /></label>
          <label>Titre<input required maxLength={200} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></label>
          <label>Date de sortie<input type="date" value={form.releaseDate} onChange={e => setForm({ ...form, releaseDate: e.target.value })} /></label>
          <label>Genres séparés par des virgules<input value={form.genres} onChange={e => setForm({ ...form, genres: e.target.value })} /></label>
          <label>Code langue ISO (2 lettres)<input pattern="[a-z]{2}" maxLength={2} placeholder="fr" value={form.language} onChange={e => setForm({ ...form, language: e.target.value.toLowerCase() })} /></label>
          <label>Note / 10<input type="number" min={0} max={10} step="any" value={form.voteAverage} onChange={e => setForm({ ...form, voteAverage: e.target.value })} /></label>
          <label>Nombre de votes<input type="number" min={0} step={1} value={form.voteCount} onChange={e => setForm({ ...form, voteCount: e.target.value })} /></label>
          <label>Popularité<input type="number" min={0} step="any" value={form.popularity} onChange={e => setForm({ ...form, popularity: e.target.value })} /></label>
          <label>Chemin d'affiche TMDB<input maxLength={200} value={form.posterPath} onChange={e => setForm({ ...form, posterPath: e.target.value })} /></label>
          <div className="admin-actions"><button type="submit" className="admin-primary-button" disabled={busy}>{busy ? 'Enregistrement…' : editing === null ? 'Ajouter le film' : 'Enregistrer les changements'}</button><button type="button" className="admin-secondary-button" onClick={resetForm}>Effacer</button></div>
        </form>
      </section>
      <section className="admin-card">
        <div className="admin-section-heading"><div><h2>Catalogue</h2><p>Dernière mise à jour : {formatDate(updatedAt)}</p></div></div>
        <form className="admin-search" onSubmit={e => { e.preventDefault(); setPage(1); setSubmitted(query.trim()); }}>
          <input aria-label="Rechercher un film" placeholder="Rechercher un titre..." value={query} onChange={e => setQuery(e.target.value)} />
          <select aria-label="Filtrer par genre" value={genre} onChange={e => { setGenre(e.target.value); setPage(1); }}>
            <option value="">Tous les genres</option>
            {genres.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
          <button type="submit" className="admin-secondary-button">Rechercher</button>
        </form>
        <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>ID</th><th>Titre</th><th>Genres</th><th>Note</th><th>Actions</th></tr></thead><tbody>{movies.map(movie => <tr key={movie.tmdbId}><td>{movie.tmdbId}</td><td><Link to={'/movies/' + movie.tmdbId}>{movie.title}</Link></td><td>{movie.genres?.join(', ') || '—'}</td><td>{movie.voteAverage?.toFixed(1) ?? '—'}</td><td><button className="admin-link-button" type="button" onClick={() => startEdit(movie)}>Modifier</button><button className="admin-link-button admin-danger" disabled={busy} type="button" onClick={() => void remove(movie)}>Supprimer</button></td></tr>)}</tbody></table>{!movies.length && <p>Aucun film trouvé.</p>}</div>
        <div className="admin-pagination"><button disabled={page === 1} onClick={() => setPage(page - 1)}>Précédent</button><span>Page {page} / {totalPages}</span><button disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Suivant</button></div>
      </section>
    </main>
  );
}
