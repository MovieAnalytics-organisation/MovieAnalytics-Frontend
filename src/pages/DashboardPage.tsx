import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Bar, Scatter } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, PointElement, Tooltip, Legend } from 'chart.js';
import type { ChartOptions } from 'chart.js';
import { apiRequest } from '../services/api';
import type { FilmKpis, GenreStats, LanguageStats, PopularityStats } from '../services/types';
import { apiError, formatDate } from '../services/types';

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, Tooltip, Legend);

const barOptions: ChartOptions<'bar'> = {
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { labels: { color: '#dce9f6' } } },
  scales: { x: { ticks: { color: '#b9cbdc' } }, y: { beginAtZero: true, ticks: { color: '#b9cbdc' } } },
};

const scatterOptions: ChartOptions<'scatter'> = {
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { labels: { color: '#dce9f6' } } },
  scales: {
    x: { type: 'linear', title: { display: true, text: 'Popularité TMDB', color: '#b9cbdc' }, ticks: { color: '#b9cbdc' } },
    y: { type: 'linear', min: 0, max: 10, title: { display: true, text: 'Note / 10', color: '#b9cbdc' }, ticks: { color: '#b9cbdc' } },
  },
};

export default function DashboardPage() {
  const [kpis, setKpis] = useState<FilmKpis | null>(null);
  const [genres, setGenres] = useState<GenreStats[]>([]);
  const [languages, setLanguages] = useState<LanguageStats[]>([]);
  const [genreOptions, setGenreOptions] = useState<GenreStats[]>([]);
  const [languageOptions, setLanguageOptions] = useState<LanguageStats[]>([]);
  const [popularity, setPopularity] = useState<PopularityStats | null>(null);
  const [genreFilter, setGenreFilter] = useState('');
  const [languageFilter, setLanguageFilter] = useState('');
  const [minMovies, setMinMovies] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => { if (active) setLoading(true); });
    
    let filters = '?minMovies=' + minMovies;

    if (genreFilter) {
      filters = filters + '&genre=' + encodeURIComponent(genreFilter);
    }

    if (languageFilter) {
      filters = filters + '&language=' + encodeURIComponent(languageFilter);
    }
    
    Promise.all([
      apiRequest<FilmKpis>('/stats/kpis' + filters),
      apiRequest<{ data: GenreStats[]; updatedAt: string }>('/stats/genres' + filters + '&sortBy=movieCount'),
      apiRequest<{ data: LanguageStats[]; updatedAt: string }>('/stats/languages' + filters + '&sortBy=wellRatedCount&limit=200'),
    ]).then(([a, b, c]) => {
      if (active) { setKpis(a); setGenres(b.data); setLanguages(c.data); setError(''); }
    }).catch(e => { if (active) setError('Statistiques indisponibles : ' + apiError(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [minMovies, genreFilter, languageFilter]);

  useEffect(() => {
    apiRequest<{ data: GenreStats[] }>('/stats/genres?sortBy=movieCount')
      .then(result => setGenreOptions(result.data))
      .catch(e => setError(apiError(e)));

    apiRequest<{ data: LanguageStats[] }>('/stats/languages?limit=200&minMovies=' + minMovies)
      .then(result => setLanguageOptions(result.data))
      .catch(e => setError(apiError(e)));
  }, [minMovies]);

  useEffect(() => {
    let active = true;
    let path = '/stats/popularity-rating?minMovies=' + minMovies;
    if (genreFilter) {
      path = path + '&genre=' + encodeURIComponent(genreFilter);
    }

    if (languageFilter) {
      path = path + '&language=' + encodeURIComponent(languageFilter);
    }

    apiRequest<PopularityStats>(path)
      .then(data => { if (active) setPopularity(data); })
      .catch(() => { if (active) setPopularity(null); });

    return () => { active = false; };
  }, [minMovies, genreFilter, languageFilter]);

  const shownLanguages = languages.slice(0, 12);
  const kpiCards = [
    { label: 'Films analysés', value: kpis?.totalMovies?.toLocaleString('fr-CA') ?? '—', icon: '🎬', sub: 'Catalogue Silver' },
    { label: 'Films avec assez de votes', value: kpis?.ratedMovies?.toLocaleString('fr-CA') ?? '—', icon: '📊', sub: 'Seuil du pipeline Gold' },
    { label: 'Note moyenne', value: kpis?.averageRating == null ? '—' : kpis.averageRating.toFixed(2) + ' / 10', icon: '⭐', sub: 'Films admissibles' },
  ];
  const distribution = genres.slice(0, 12);
  const topRatings = [...genres].filter(g => typeof g.averageRating === 'number').sort((a, b) => (b.averageRating ?? 0) - (a.averageRating ?? 0)).slice(0, 12);
  const q1 = { labels: distribution.map(g => g.genre), datasets: [{ label: 'Nombre de films', data: distribution.map(g => g.movieCount), backgroundColor: '#20c9b0', borderRadius: 5 }] };
  const q2 = { labels: shownLanguages.map(l => l.language.toUpperCase()), datasets: [{ label: 'Films bien notés', data: shownLanguages.map(l => l.wellRatedCount), backgroundColor: '#20c9b0', borderRadius: 5 }, { label: 'Part (%)', data: shownLanguages.map(l => l.percentage), backgroundColor: '#71839c', borderRadius: 5 }] };
  const q3 = { labels: topRatings.map(g => g.genre), datasets: [{ label: 'Note moyenne / 10', data: topRatings.map(g => g.averageRating ?? 0), backgroundColor: '#20c9b0', borderRadius: 5 }] };
  const q4 = { datasets: [{ label: 'Films échantillonnés', data: (popularity?.data ?? []).map(f => ({ x: f.popularity, y: f.voteAverage })), backgroundColor: '#20c9b0', pointRadius: 2, pointHoverRadius: 5 }] };

  return (
    <main className="dashboard">
      <section className="hero">
        <span className="eyebrow">MOVIEANALYTICS</span>
        <h1>Le cinéma raconté<br /><span>par les données.</span></h1>
        <p>Découvrez les films, les genres, les langues et les relations entre popularité et notes à partir des données de MongoDB.</p>
        <div className="hero-actions"><Link to="/catalogue" className="btn-primary">Explorer les films →</Link><a href="#analyses" className="btn-secondary">Voir les analyses</a></div>
      </section>
      {error && <p role="alert" className="simple-error">{error}</p>}
      <section className="dashboard-section">
        <div className="section-heading"><div><h2>Indicateurs du cinéma</h2><p>Résultats fournis par le backend NestJS.</p></div><span className="section-tag">Mise à jour : {formatDate(kpis?.updatedAt)}</span></div>
        <div className="filtres">
          <label htmlFor="q4-genre">Genre<select id="q4-genre" value={genreFilter} onChange={e => setGenreFilter(e.target.value)}><option value="">Tous les genres</option> {genreOptions.map(g => <option value={g.genre} key={g.genre}>{g.genre}</option>)}</select></label>
          <label htmlFor="q2-language">Langue<select id="q2-language" value={languageFilter} onChange={e => setLanguageFilter(e.target.value)}><option value="">Toutes les langues</option>{languageOptions.map(l => <option key={l.language} value={l.language}>{l.language}</option>)}</select></label>
          <label htmlFor="q2-minmovies">Films minimum par langue<select id="q2-minmovies" value={minMovies} onChange={e => { setMinMovies(Number(e.target.value)); setLanguageFilter(''); }}><option value={0}>Tous les effectifs</option><option value={50}>50 films</option><option value={100}>100 films</option><option value={500}>500 films</option></select></label>
        </div>
        {loading ? <p>Chargement des statistiques…</p> : <div className="kpi-grid">{kpiCards.map(k => <article className="kpi-card" key={k.label}><span className="kpi-icon">{k.icon}</span><h3>{k.label}</h3><div className="kpi-value">{k.value}</div><p>{k.sub}</p></article>)}</div>}
        {kpis && <p>Genre dominant : <strong>{kpis.mostRepresentedGenre ?? '—'}</strong> · Langue la mieux notée : <strong>{kpis.topRatedLanguage ?? '—'}</strong></p>}
      </section> 
      <section id="analyses" className="dashboard-section">
        <div className="section-heading"><div><h2>Quatre questions d'analyse</h2><p>Q1 à Q4, à partir des collections Gold. Les seuils de votes sont ceux calculés par le pipeline.</p></div></div>
        <p className="resultat-filtres">Les filtres s'appliquent aux indicateurs et aux quatre graphiques. Q3 et Q4 utilisent le seuil de 100 votes.</p>
        <div className="charts-grid">
          <article className="chart-card"><h3>Q1 — Distribution des genres</h3><p>Nombre de films par genre (un film peut avoir plusieurs genres).</p><div style={{ height: 280 }}>{distribution.length ? <Bar data={q1} options={barOptions} /> : <p>Aucune donnée.</p>}</div></article>
          <article className="chart-card"><h3>Q2 — Langues les mieux notées</h3><p>Nombre de films bien notés et pourcentage publié dans Gold.</p><div style={{ height: 280 }}>{shownLanguages.length ? <Bar data={q2} options={barOptions} /> : <p>Aucune donnée.</p>}</div><small>Films ayant une note minimale de 7/10 et au moins 50 votes.</small></article>
          <article className="chart-card"><h3>Q3 — Notes moyennes par genre</h3><p>Genres classés par note moyenne sur 10.</p><div style={{ height: 280 }}>{topRatings.length ? <Bar data={q3} options={{ ...barOptions, scales: { x: barOptions.scales?.x, y: { min: 0, max: 10, ticks: { color: '#b9cbdc' } } } }} /> : <p>Aucune donnée.</p>}</div></article>
          <article className="chart-card"><h3>Q4 — Popularité et note</h3><p>Pearson : <strong>{popularity?.correlation.pearson?.toFixed(3) ?? '—'}</strong> · Spearman : <strong>{popularity?.correlation.spearman?.toFixed(3) ?? '—'}</strong> · n = {popularity?.correlation.n.toLocaleString('fr-CA') ?? '—'}</p><div style={{ height: 280 }}>{popularity?.data.length ? <Scatter data={q4} options={scatterOptions} /> : <p>Aucune donnée pour ces filtres.</p>}</div><small> Relation entre la popularité et la note des films sélectionnés.</small></article>
        </div>
      </section>
    </main>
  );
}
