import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Bar, Scatter } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, PointElement, Tooltip, Legend } from 'chart.js';
import { apiRequest } from '../services/api';
import { formatDate, apiError } from '../services/types';
import type { FilmKpis, GenreStats, LanguageStats, PopularityStats } from '../services/types';

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, Tooltip, Legend);
const chartOptions = { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: '#e2e8f0' } } }, scales: { x: { ticks: { color: '#94a3b8' } }, y: { beginAtZero: true, ticks: { color: '#94a3b8' } } } };
const barColors = ['#20c9b0', '#6792e8'];

export default function DashboardPage() {
  const [kpis, setKpis] = useState<FilmKpis | null>(null);
  const [genres, setGenres] = useState<GenreStats[]>([]);
  const [languages, setLanguages] = useState<LanguageStats[]>([]);
  const [popularity, setPopularity] = useState<PopularityStats | null>(null);
  const [genreFilter, setGenreFilter] = useState('');
  const [minMovies, setMinMovies] = useState(100);
  const [languageSort, setLanguageSort] = useState('wellRatedCount');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true); setError('');
    Promise.all([
      apiRequest<FilmKpis>('/stats/kpis'),
      apiRequest<{ data: GenreStats[] }>('/stats/genres?sortBy=movieCount'),
      apiRequest<{ data: LanguageStats[] }>('/stats/languages?sortBy=' + languageSort + '&minMovies=' + minMovies + '&limit=10'),
      apiRequest<PopularityStats>('/stats/popularity-rating' + (genreFilter ? '?genre=' + encodeURIComponent(genreFilter) : '')),
    ]).then(([k, g, l, p]) => {
      if (!active) return;
      setKpis(k); setGenres(g.data); setLanguages(l.data); setPopularity(p);
    }).catch((err: unknown) => { if (active) setError(apiError(err)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [genreFilter, languageSort, minMovies]);

  const topGenres = [...genres].sort((a, b) => b.movieCount - a.movieCount).slice(0, 12);
  const ratedGenres = [...genres].filter(x => x.averageRating != null).sort((a, b) => (b.averageRating ?? 0) - (a.averageRating ?? 0)).slice(0, 12);
  const points = (popularity?.data ?? []).slice(0, 2000).filter(p => Number.isFinite(p.popularity) && Number.isFinite(p.voteAverage));
  const maxPopularity = Math.max(0, ...points.map(p => p.popularity));

  return (
    <main className="dashboard">
      <section className="hero">
        <span className="eyebrow">MOVIEANALYTICS · DONNÉES RÉELLES</span>
        <h1>Le cinéma raconté<br /><span>par les données.</span></h1>
        <p>Explorez les données de films collectées et analysées par le pipeline MongoDB Bronze → Silver → Gold.</p>
        <div className="hero-actions"><Link to="/catalogue" className="btn-primary">Explorer le catalogue</Link><a href="#analyses" className="btn-secondary">Voir les analyses</a></div>
      </section>

      <section className="dashboard-section">
        <div className="section-heading"><div><h2>Vue d'ensemble du catalogue</h2><p>Indicateurs Gold calculés par pandas et NumPy.</p></div><span className="section-tag">Mise à jour : {formatDate(kpis?.updatedAt)}</span></div>
        {loading && <p role="status">Chargement des statistiques…</p>}
        {error && <p role="alert" className="simple-error">Impossible de charger les données Gold : {error}. Vérifiez que le backend et le pipeline sont disponibles.</p>}
        {!loading && !error && kpis && <div className="kpi-grid">
          <article className="kpi-card"><span className="kpi-icon">🎬</span><h3>Films analysés</h3><div className="kpi-value">{kpis.totalMovies.toLocaleString('fr-CA')}</div><p>Films dans Silver</p></article>
          <article className="kpi-card"><span className="kpi-icon">⭐</span><h3>Note moyenne</h3><div className="kpi-value">{kpis.averageRating == null ? '—' : kpis.averageRating.toFixed(2) + '/10'}</div><p>Films admissibles : {(kpis.ratedMovies ?? 0).toLocaleString('fr-CA')}</p></article>
          <article className="kpi-card"><span className="kpi-icon">🏆</span><h3>Genre dominant</h3><div className="kpi-value">{kpis.mostRepresentedGenre ?? '—'}</div><p>Langue la mieux notée : {kpis.topRatedLanguage ?? '—'}</p></article>
        </div>}
      </section>

      <section id="analyses" className="dashboard-section">
        <div className="section-heading"><div><h2>Quatre questions d'analyse</h2><p>Résultats précalculés par le backend, sans transférer la collection complète au navigateur.</p></div></div>
        <div className="filtres">
          <label htmlFor="genre">Genre (Q4)<select id="genre" value={genreFilter} onChange={e => setGenreFilter(e.target.value)}><option value="">Tous les genres</option>{genres.map(g => <option key={g.genre} value={g.genre}>{g.genre}</option>)}</select></label>
          <label htmlFor="langues">Classement des langues (Q2)<select id="langues" value={languageSort} onChange={e => setLanguageSort(e.target.value)}><option value="wellRatedCount">Films bien notés</option><option value="percentage">Pourcentage</option><option value="movieCount">Nombre total</option></select></label>
          <label htmlFor="minimum">Films minimum par langue (Q2)<select id="minimum" value={minMovies} onChange={e => setMinMovies(Number(e.target.value))}><option value={0}>Aucun minimum</option><option value={50}>50 films</option><option value={100}>100 films</option><option value={500}>500 films</option></select></label>
          <button className="bouton-reinitialiser" onClick={() => { setGenreFilter(''); setLanguageSort('wellRatedCount'); setMinMovies(100); }}>Réinitialiser</button>
        </div>
        <p className="resultat-filtres">Les filtres agissent uniquement sur les graphiques indiqués. Les seuils de votes des calculs Gold sont fixés par le pipeline (généralement 100 votes pour Q3 et Q4), et ne sont pas recalculés dans le navigateur.</p>
        {!loading && !error && <div className="charts-grid">
          <article className="chart-card"><h3>Q1 · Genres les plus représentés</h3><p>Nombre de films par genre dans Silver.</p><div className="chart-canvas">{topGenres.length ? <Bar data={{labels:topGenres.map(g => g.genre),datasets:[{label:'Films',data:topGenres.map(g => g.movieCount),backgroundColor:barColors[0]}]}} options={chartOptions} /> : <p>Pas de données Gold.</p>}</div></article>
          <article className="chart-card"><h3>Q2 · Langues des films bien notés</h3><p>Nombre de films bien notés par langue. Le pourcentage est aussi disponible dans les données Gold.</p><div className="chart-canvas">{languages.length ? <Bar data={{labels:languages.map(l => l.language),datasets:[{label:'Films bien notés',data:languages.map(l => l.wellRatedCount),backgroundColor:barColors[0]}]}} options={chartOptions} /> : <p>Aucune langue admissible.</p>}</div></article>
          <article className="chart-card"><h3>Q3 · Meilleures notes par genre</h3><p>Note moyenne des films admissibles (sur 10).</p><div className="chart-canvas">{ratedGenres.length ? <Bar data={{labels:ratedGenres.map(g => g.genre),datasets:[{label:'Moyenne /10',data:ratedGenres.map(g => g.averageRating ?? 0),backgroundColor:barColors[1]}]}} options={{...chartOptions,scales:{...chartOptions.scales,y:{...chartOptions.scales.y,max:10}}}} /> : <p>Pas de données Gold.</p>}</div></article>
          <article className="chart-card"><h3>Q4 · Popularité et note</h3><p>Corrélation calculée côté backend sur {popularity?.correlation.n.toLocaleString('fr-CA') ?? '—'} films.</p><p>Pearson : <strong>{popularity?.correlation.pearson?.toFixed(3) ?? '—'}</strong> · Spearman : <strong>{popularity?.correlation.spearman?.toFixed(3) ?? '—'}</strong></p><div className="chart-canvas">{points.length ? <Scatter data={{datasets:[{label:'Films échantillonnés',data:points.map(p => ({x:p.popularity,y:p.voteAverage})),pointRadius:2,backgroundColor:barColors[0]}]}} options={{...chartOptions,scales:{x:{type:'linear',min:0,max:Math.ceil(maxPopularity)||1,ticks:{color:'#94a3b8'}},y:{min:0,max:10,ticks:{color:'#94a3b8'}}}}} /> : <p>Aucun point.</p>}</div></article>
        </div>}
      </section>
    </main>
  );
}
