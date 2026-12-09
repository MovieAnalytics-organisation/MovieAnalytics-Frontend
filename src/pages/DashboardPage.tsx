import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, PointElement,
  Tooltip, Legend, Title,
} from 'chart.js';
import type { ChartOptions } from 'chart.js';
import { Bar, Scatter } from 'react-chartjs-2';
import { apiRequest } from '../services/api';

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, Tooltip, Legend, Title);

type Kpis = {
  totalMovies: number; ratedMovies: number; averageRating: number | null;
  mostRepresentedGenre: string | null; topRatedLanguage: string | null;
  updatedAt?: string; parameters?: { minVotes?: number; minRating?: number };
};
type Genre = { genre: string; movieCount: number; averageRating: number | null; ratedMovieCount: number; minVotes: number };
type Language = { language: string; movieCount: number; wellRatedCount: number; percentage: number };
type Popularity = {
  minVotes: number; correlation: { pearson: number | null; spearman: number | null; n: number };
  data: Array<{ tmdbId: number; title: string; popularity: number; voteAverage: number }>;
  updatedAt?: string;
};
type DataResponse<T> = { data: T; updatedAt?: string };
const baseOptions = {
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { labels: { color: '#e2e8f0' } } },
  scales: {
    x: { ticks: { color: '#aebdd2' } },
    y: { beginAtZero: true, ticks: { color: '#aebdd2' } },
  },
} satisfies ChartOptions<'bar'>;

export default function DashboardPage() {
  const [kpis, setKpis] = useState<Kpis | null>(null);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [languages, setLanguages] = useState<Language[]>([]);
  const [popularity, setPopularity] = useState<Popularity | null>(null);
  const [genre, setGenre] = useState('');
  const [langue, setLangue] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [chartError, setChartError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [nextKpis, nextGenres, nextLanguages] = await Promise.all([
          apiRequest<Kpis>('/stats/kpis'),
          apiRequest<DataResponse<Genre[]>>('/stats/genres?sortBy=movieCount'),
          apiRequest<DataResponse<Language[]>>('/stats/languages?sortBy=wellRatedCount&limit=30'),
        ]);
        if (active) {
          setKpis(nextKpis);
          setGenres(nextGenres.data);
          setLanguages(nextLanguages.data);
          setError('');
        }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Impossible de charger les statistiques.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setChartError('');
    const params = new URLSearchParams();
    if (genre) params.set('genre', genre);
    const query = params.size ? '?' + params.toString() : '';
    apiRequest<Popularity>('/stats/popularity-rating' + query)
      .then(result => { if (active) setPopularity(result); })
      .catch(e => { if (active) { setPopularity(null); setChartError(e instanceof Error ? e.message : 'Nuage indisponible.'); } });
    return () => { active = false; };
  }, [genre]);

  const shownLanguages = langue ? languages.filter(l => l.language === langue) : languages.slice(0, 10);
  const distribution = genres.slice(0, 12);
  const ratings = [...genres].filter(g => g.averageRating !== null && g.ratedMovieCount > 0)
    .sort((a, b) => (b.averageRating ?? 0) - (a.averageRating ?? 0)).slice(0, 12);
  const languageNames = new Intl.DisplayNames(['fr'], { type: 'language' });
  const formatDate = (value?: string) => value ? new Date(value).toLocaleString('fr-CA') : 'Non disponible';

  return (
    <main className="dashboard">
      <section className="hero">
        <span className="eyebrow">MOVIEANALYTICS · DONNÉES RÉELLES</span>
        <h1>Le cinéma raconté<br /><span>par les données.</span></h1>
        <p>Analyses du catalogue TMDB, calculées par le pipeline Bronze → Silver → Gold.</p>
        <div className="hero-actions"><Link className="btn-primary" to="/catalogue">Explorer les films →</Link><a className="btn-secondary" href="#analyses">Voir les analyses</a></div>
      </section>
      <section className="dashboard-section" aria-label="Indicateurs">
        <div className="section-heading"><div><h2>Vue d’ensemble</h2><p>Résultats des collections Gold du backend.</p></div><span className="section-tag">Dernière mise à jour : {formatDate(kpis?.updatedAt)}</span></div>
        {loading && <p>Chargement des statistiques…</p>}
        {error && <p className="simple-error" role="alert">{error}. Vérifie que le backend fonctionne et que le pipeline Gold a été exécuté.</p>}
        {kpis && <div className="kpi-grid">
          <article className="kpi-card"><span className="kpi-icon">🎬</span><h3>Films analysés</h3><div className="kpi-value">{kpis.totalMovies.toLocaleString('fr-CA')}</div><p>Films présents dans Silver</p></article>
          <article className="kpi-card"><span className="kpi-icon">⭐</span><h3>Note moyenne</h3><div className="kpi-value">{kpis.averageRating == null ? '—' : kpis.averageRating.toFixed(2) + '/10'}</div><p>{kpis.ratedMovies.toLocaleString('fr-CA')} films admissibles</p></article>
          <article className="kpi-card"><span className="kpi-icon">🏆</span><h3>Genre dominant</h3><div className="kpi-value">{kpis.mostRepresentedGenre ?? '—'}</div><p>Genre le plus représenté</p></article>
        </div>}
      </section>
      <section id="analyses" className="dashboard-section">
        <div className="section-heading"><div><h2>Les quatre questions d’analyse</h2><p>Graphiques calculés par le backend, sans films fictifs.</p></div></div>
        <div className="filtres">
          <label htmlFor="filtre-genre">Genre (Q4)
            <select id="filtre-genre" value={genre} onChange={e => setGenre(e.target.value)}><option value="">Tous les genres</option>{genres.map(g => <option key={g.genre} value={g.genre}>{g.genre}</option>)}</select>
          </label>
          <label htmlFor="filtre-langue">Langue (Q2)
            <select id="filtre-langue" value={langue} onChange={e => setLangue(e.target.value)}><option value="">Toutes les langues</option>{languages.map(l => <option key={l.language} value={l.language}>{languageNames.of(l.language) ?? l.language} ({l.language})</option>)}</select>
          </label>
          <button className="bouton-reinitialiser" type="button" onClick={() => { setGenre(''); setLangue(''); }}>Réinitialiser</button>
        </div>
        <p className="resultat-filtres">Les filtres s’appliquent seulement aux graphiques indiqués. Les seuils de votes sont précalculés dans Gold et ne sont pas modifiables depuis ces routes.</p>
        <div className="charts-grid">
          <article className="chart-card"><h3>Q1 — Répartition des genres</h3><p>Nombre de films par genre (un film peut appartenir à plusieurs genres).</p><div className="movie-chart"><Bar options={baseOptions} data={{labels:distribution.map(g => g.genre),datasets:[{label:'Films',data:distribution.map(g => g.movieCount),backgroundColor:'#20c9b0'}]}} /></div></article>
          <article className="chart-card"><h3>Q2 — Films bien notés par langue</h3><p>Effectifs par langue. Les proportions reflètent le calcul Gold actuellement disponible.</p><div className="movie-chart"><Bar options={baseOptions} data={{labels:shownLanguages.map(l => l.language.toUpperCase()),datasets:[{label:'Films bien notés',data:shownLanguages.map(l => l.wellRatedCount),backgroundColor:'#20c9b0'}]}} /></div></article>
          <article className="chart-card"><h3>Q3 — Notes moyennes par genre</h3><p>Films avec au moins {ratings[0]?.minVotes ?? 100} votes selon les paramètres Gold.</p><div className="movie-chart"><Bar options={{...baseOptions,scales:{...baseOptions.scales,y:{...baseOptions.scales.y,max:10}}}} data={{labels:ratings.map(g => g.genre),datasets:[{label:'Moyenne sur 10',data:ratings.map(g => g.averageRating),backgroundColor:'#60a5fa'}]}} /></div></article>
          <article className="chart-card"><h3>Q4 — Popularité et note</h3><p>Nuage de points fourni par Gold; coefficients calculés sur l’ensemble des films admissibles.</p>{chartError && <p className="simple-error">{chartError}</p>}
            {popularity && <><div className="movie-chart"><Scatter options={{responsive:true,maintainAspectRatio:false,scales:{x:{title:{display:true,text:'Popularité',color:'#aebdd2'},ticks:{color:'#aebdd2'}},y:{min:0,max:10,title:{display:true,text:'Note / 10',color:'#aebdd2'},ticks:{color:'#aebdd2'}}}}} data={{datasets:[{label:'Films',data:popularity.data.map(p => ({x:p.popularity,y:p.voteAverage})),backgroundColor:'#20c9b0',pointRadius:2}]}} /></div><p>Pearson : <strong>{popularity.correlation.pearson?.toFixed(3) ?? '—'}</strong> · Spearman : <strong>{popularity.correlation.spearman?.toFixed(3) ?? '—'}</strong> · n = {popularity.correlation.n.toLocaleString('fr-CA')}</p></>}
          </article>
        </div>
      </section>
    </main>
  );
}
