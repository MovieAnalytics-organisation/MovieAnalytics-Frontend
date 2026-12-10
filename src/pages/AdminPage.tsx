import { useEffect, useState } from 'react';
import { Bar, Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement, PointElement, Tooltip, Legend } from 'chart.js';
import type { ChartOptions } from 'chart.js';
import { apiRequest, obtenirToken } from '../services/api';
import type { AdminStats, Paginated, PipelineRun } from '../services/types';
import { apiError, formatDate } from '../services/types';
import { Link, useNavigate } from 'react-router';
import './admin.css';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Tooltip, Legend);

const options: ChartOptions<'bar'> = {
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { labels: { color: '#d9e6f1' } } },
  scales: { x: { ticks: { color: '#c1cede' } }, y: { beginAtZero: true, ticks: { color: '#c1cede' } } },
};

const lineOptions: ChartOptions<'line'> = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { labels: { color: '#d9e6f1' } } },
  scales: { x: { ticks: { color: '#c1cede' } }, y: { beginAtZero: true, ticks: { color: '#c1cede' } } },
};

type Status = 'all' | 'running' | 'succeeded' | 'failed';
const number = (value: number | null | undefined) =>
  typeof value === 'number' ? value.toLocaleString('fr-CA') : '—';

function buildDailySeries(runs: PipelineRun[]) {
  const daily = new Map<string, { succeeded: number; failed: number }>();
  runs.forEach(run => {
    const date = run.startedAt?.slice(0, 10);
    if (!date) return;
    const entry = daily.get(date) ?? { succeeded: 0, failed: 0 };
    if (run.status === 'succeeded') entry.succeeded++;
    if (run.status === 'failed') entry.failed++;
    daily.set(date, entry);
  });
  return [...daily].sort(([a], [b]) => a.localeCompare(b)).slice(-10);
}

export default function AdminPage() {
  const navigate = useNavigate();
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [runs, setRuns] = useState<PipelineRun[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [filter, setFilter] = useState<Status>('all');
  const [selected, setSelected] = useState<PipelineRun | null>(null);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    async function check() {
      if (!obtenirToken()) { navigate('/login', { replace: true }); return; }
      try {
        const me = await apiRequest<{ role: string }>('/users/me');
        if (!active) return;
        if (me.role !== 'admin') { navigate('/', { replace: true }); return; }
        setAuthorized(true);
      } catch {
        if (active) navigate('/login', { replace: true });
      } finally { if (active) setLoading(false); }
    }
    void check();
    return () => { active = false; };
  }, [navigate]);

  useEffect(() => {
    if (!authorized) return;
    let active = true;
    const load = async () => {
      const params = new URLSearchParams({ page: String(page), limit: '50' });
      if (filter !== 'all') params.set('status', filter);
      try {
        const [summary, history] = await Promise.all([
          apiRequest<AdminStats>('/admin/stats'),
          apiRequest<Paginated<PipelineRun>>('/admin/pipeline/runs?' + params),
        ]);
        if (active) {
          setStats(summary);
          setRuns(history.data);
          setPages(Math.max(1, history.meta.totalPages));
          setError('');
        }
      } catch (err) { if (active) setError('Impossible de récupérer les statistiques : ' + apiError(err)); }
    };
    void load();
    const interval = window.setInterval(() => { void load(); }, 10000);
    return () => { active = false; window.clearInterval(interval); };
  }, [authorized, page, filter]);

  const launch = async () => {
    if (starting || runs.some(run => run.status === 'running')) return;
    setStarting(true); setError(''); setNotice('');
    try {
      await apiRequest('/admin/pipeline/run', { method: 'POST' });
      setNotice('Pipeline démarré. Actualisation automatique toutes les 10 secondes.');
      const [summary, history] = await Promise.all([
        apiRequest<AdminStats>('/admin/stats'),
        apiRequest<Paginated<PipelineRun>>('/admin/pipeline/runs?page=1&limit=50'),
      ]);
      setStats(summary); setRuns(history.data); setFilter('all'); setPage(1);
    } catch (err) { setError('Lancement impossible : ' + apiError(err)); }
    finally { setStarting(false); }
  };

  const daily = buildDailySeries(runs);
  const completed = runs.filter(r => r.durationMs != null && r.status !== 'running').slice().reverse();
  const volumeRuns = runs.filter(r => r.counts != null).slice().reverse();
  const throughput = {
    labels: daily.map(([date]) => date.slice(5)),
    datasets: [
      { label: 'Réussites', data: daily.map(([, x]) => x.succeeded), backgroundColor: '#20c9b0' },
      { label: 'Échecs', data: daily.map(([, x]) => x.failed), backgroundColor: '#f18585' },
    ],
  };
  const durations = {
    labels: completed.map(r => r.startedAt.slice(5, 16).replace('T', ' ')),
    datasets: [{ label: 'Durée (s)', data: completed.map(r => (r.durationMs ?? 0) / 1000), borderColor: '#20c9b0', backgroundColor: '#20c9b0', tension: 0.25 }],
  };
  const volumes = {
    labels: volumeRuns.map(r => r.startedAt.slice(5, 16).replace('T', ' ')),
    datasets: [
      { label: 'Collectés', data: volumeRuns.map(r => r.counts?.fetched ?? 0), backgroundColor: '#38bdf8' },
      { label: 'Insérés', data: volumeRuns.map(r => r.counts?.inserted ?? 0), backgroundColor: '#20c9b0' },
      { label: 'Modifiés', data: volumeRuns.map(r => r.counts?.updated ?? 0), backgroundColor: '#f7c66f' },
      { label: 'Rejetés', data: volumeRuns.map(r => r.counts?.rejected ?? 0), backgroundColor: '#f18585' },
    ],
  };

  if (loading || !authorized) return <main className="admin-container"><p>Vérification de l'accès administrateur…</p></main>;

  return (
    <main className="admin-container">
      <div className="admin-heading">
        <div><span className="eyebrow">MOVIEANALYTICS / ADMIN</span><h1>Tableau de bord administrateur</h1><p>Suivi des traitements et de la collecte des données.</p></div>
        <div className="admin-heading-actions"><Link className="admin-secondary-button" to="/admin/films">Gérer les films</Link><button className="admin-primary-button" onClick={() => void launch()} disabled={starting || runs.some(r => r.status === 'running')}>{starting ? 'Lancement…' : 'Lancer le pipeline'}</button></div>
      </div>
      {error && <p className="admin-alert" role="alert">{error}</p>}
      {notice && <p className="admin-success" role="status">{notice}</p>}
      <section className="admin-kpis" aria-label="Indicateurs de fonctionnement">
        <article><span>Exécutions</span><strong>{number(stats?.totalRuns)}</strong></article>
        <article><span>Taux de réussite</span><strong>{stats?.successRate == null ? '—' : (stats.successRate * 100).toFixed(1) + ' %'}</strong></article>
        <article><span>Durée moyenne</span><strong>{stats?.averageDurationMs == null ? '—' : (stats.averageDurationMs / 1000).toFixed(1) + ' s'}</strong></article>
      </section>
      <p className="admin-meta">Réussites : {number(stats?.successRuns)} · Échecs : {number(stats?.failedRuns)} · Dernière exécution : {formatDate(stats?.lastRun?.startedAt)}.</p>
      <section className="admin-charts" aria-label="Graphiques de suivi">
        <article className="admin-card"><h2>Réussites et échecs par jour</h2><p>Sur la page de l'historique actuellement chargée.</p><div className="admin-chart">{daily.length ? <Bar data={throughput} options={options} /> : <p>Aucune exécution.</p>}</div></article>
        <article className="admin-card"><h2>Durée des traitements</h2><p>Évolution des durées des exécutions terminées.</p><div className="admin-chart">{completed.length ? <Line data={durations} options={lineOptions} /> : <p>Aucune durée disponible.</p>}</div></article>
        <article className="admin-card"><h2>Volumes traités</h2><p>Collectés, insérés, modifiés et rejetés (si Python fournit les compteurs).</p><div className="admin-chart">{volumeRuns.length ? <Bar data={volumes} options={options} /> : <p>Aucun compteur transmis par Python.</p>}</div></article>
      </section>
      <section className="admin-card">
        <div className="admin-section-heading"><h2>Historique des exécutions</h2><label>Statut <select value={filter} onChange={e => { setFilter(e.target.value as Status); setPage(1); }}><option value="all">Tous</option><option value="running">En cours</option><option value="succeeded">Réussies</option><option value="failed">Échouées</option></select></label></div>
        <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Début</th><th>Déclencheur</th><th>Statut</th><th>Durée</th><th>Actions</th></tr></thead><tbody>{runs.map(run => <tr key={run.id}><td>{formatDate(run.startedAt)}</td><td>{run.trigger === 'scheduled' ? 'Automatique' : 'Manuel'}</td><td><span className={'admin-status ' + run.status}>{run.status}</span></td><td>{run.durationMs == null ? '—' : (run.durationMs / 1000).toFixed(1) + ' s'}</td><td><button type="button" className="admin-link-button" onClick={async () => { try { setSelected(await apiRequest<PipelineRun>('/admin/pipeline/runs/' + run.id)); } catch (err) { setError(apiError(err)); } }}>Détails</button></td></tr>)}</tbody></table>{!runs.length && <p>Aucune exécution pour ce filtre.</p>}</div>
        <div className="admin-pagination"><button disabled={page <= 1} onClick={() => setPage(page - 1)}>Précédent</button><span>Page {page} / {pages}</span><button disabled={page >= pages} onClick={() => setPage(page + 1)}>Suivant</button></div>
      </section>
      {selected && <section className="admin-card" aria-label="Détail de l'exécution"><div className="admin-section-heading"><h2>Exécution {selected.id}</h2><button className="admin-link-button" onClick={() => setSelected(null)}>Fermer</button></div><p>Statut : {selected.status} · Démarrage : {formatDate(selected.startedAt)} · Fin : {formatDate(selected.endedAt)}</p><p>Volumes : {selected.counts ? JSON.stringify(selected.counts) : 'Non communiqués'}</p><p>Erreurs : {selected.errorMessages?.join(' · ') || 'Aucune'}</p></section>}
    </main>
  );
}
