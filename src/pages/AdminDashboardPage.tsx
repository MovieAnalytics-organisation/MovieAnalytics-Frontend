import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bar, Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement, PointElement, Tooltip, Legend } from 'chart.js';
import { Link } from 'react-router';
import { adminApi } from '../services/admin';
import { apiError, formatDate, type AdminStats, type PipelineRun } from '../services/types';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Tooltip, Legend);
const opts = { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: '#f1f5f9' } } }, scales: { x: { ticks: { color: '#aebdd2' } }, y: { beginAtZero: true, ticks: { color: '#aebdd2' } } } };

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [runs, setRuns] = useState<PipelineRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    try {
      const [s, r] = await Promise.all([adminApi.stats(), adminApi.runs(1, 50)]);
      setStats(s); setRuns(r.data); setError('');
    } catch (e) { setError(apiError(e)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    void Promise.resolve().then(refresh);
    const interval = window.setInterval(() => { void refresh(); }, 15000);
    return () => { window.clearTimeout(initial); window.clearInterval(interval); };
  }, [refresh]);

  const byDay = useMemo(() => {
    const map = new Map<string,{ succeeded:number; failed:number }>();
    runs.forEach(r => {
      const date = r.startedAt.slice(0, 10);
      const entry = map.get(date) ?? { succeeded: 0, failed: 0 };
      if (r.status === 'succeeded') entry.succeeded++;
      if (r.status === 'failed') entry.failed++;
      map.set(date, entry);
    });
    return Array.from(map, ([date, value]) => ({ date, ...value })).sort((a,b) => a.date.localeCompare(b.date));
  }, [runs]);
  const latest = runs.filter(r => r.durationMs != null && r.status !== 'running').slice(0, 12).reverse();
  const volumes = runs.filter(r => r.counts).slice(0, 12).reverse();

  return <section className="admin-content">
    <div className="admin-heading-row"><div><h2>Vue d'ensemble du pipeline</h2><p>Indicateurs de fonctionnement provenant de MongoDB.</p></div><button className="simple-button" type="button" onClick={() => void refresh()}>Actualiser</button></div>
    {loading && <p role="status">Chargement des données administrateur…</p>}
    {error && <p role="alert" className="simple-error">Impossible de charger l'administration : {error}</p>}
    <div className="kpi-grid">
      <article className="kpi-card"><span className="kpi-icon">📊</span><h3>Exécutions</h3><div className="kpi-value">{stats?.totalRuns.toLocaleString('fr-CA') ?? '—'}</div><p>Toutes les exécutions enregistrées</p></article>
      <article className="kpi-card"><span className="kpi-icon">✅</span><h3>Taux de réussite</h3><div className="kpi-value">{stats?.successRate == null ? '—' : (stats.successRate*100).toFixed(1)+' %'}</div><p>{stats?.successRuns ?? '—'} réussies, {stats?.failedRuns ?? '—'} échouées</p></article>
      <article className="kpi-card"><span className="kpi-icon">⏱️</span><h3>Durée moyenne</h3><div className="kpi-value">{stats?.averageDurationMs == null ? '—' : (stats.averageDurationMs/1000).toFixed(1)+' s'}</div><p>Exécutions terminées</p></article>
    </div>
    <div className="admin-status">
      <p><strong>Dernière exécution :</strong> {stats?.lastRun ? formatDate(stats.lastRun.startedAt) + ' · ' + stats.lastRun.status : 'Aucune'}</p>
      <Link to="/admin/pipeline" className="btn-primary">Suivre et lancer le pipeline</Link>
    </div>
    <div className="charts-grid">
      <article className="chart-card"><h3>Réussites et échecs par jour</h3><p>Regroupement des 50 dernières exécutions au maximum.</p><div className="chart-canvas">{byDay.length ? <Bar data={{ labels: byDay.map(x => x.date), datasets: [{ label:'Réussies', data:byDay.map(x=>x.succeeded), backgroundColor:'#20c9b0' },{ label:'Échouées',data:byDay.map(x=>x.failed),backgroundColor:'#f87171' }] }} options={opts} /> : <p>Aucune exécution.</p>}</div></article>
      <article className="chart-card"><h3>Durée des traitements</h3><p>Durées réelles des 12 dernières exécutions terminées.</p><div className="chart-canvas">{latest.length ? <Line data={{labels:latest.map(x=>new Date(x.startedAt).toLocaleDateString('fr-CA')),datasets:[{label:'Durée (secondes)',data:latest.map(x=>(x.durationMs ?? 0)/1000),borderColor:'#20c9b0',backgroundColor:'#20c9b0'}]}} options={opts} /> : <p>Durées indisponibles.</p>}</div></article>
      <article className="chart-card"><h3>Volumes collectés et traités</h3><p>Compteurs renvoyés par le pipeline Python, si disponibles.</p><div className="chart-canvas">{volumes.length ? <Bar data={{labels:volumes.map(x=>new Date(x.startedAt).toLocaleDateString('fr-CA')),datasets:[{label:'Récupérés',data:volumes.map(x=>x.counts?.fetched ?? 0),backgroundColor:'#20c9b0'},{label:'Insérés',data:volumes.map(x=>x.counts?.inserted ?? 0),backgroundColor:'#6792e8'},{label:'Rejetés',data:volumes.map(x=>x.counts?.rejected ?? 0),backgroundColor:'#f87171'}]}} options={opts} /> : <p>Compteurs indisponibles (PIPELINE_COUNTS manquant).</p>}</div></article>
    </div>
  </section>;
}
