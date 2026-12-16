import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../services/admin';
import { apiError, formatDate, type Paginated, type PipelineRun } from '../services/types';

export default function AdminPipelinePage() {
  const [history, setHistory] = useState<Paginated<PipelineRun> | null>(null);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<PipelineRun | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const reload = useCallback(async () => {
    try {
      const result = await adminApi.runs(page, 20);
      setHistory(result);
      setError('');
    } catch(e) { setError(apiError(e)); }
    finally { setLoading(false); }
  }, [page]);

  useEffect(() => {
    void Promise.resolve().then(reload);
    const interval = window.setInterval(() => { void reload(); }, 5000);
    return () => window.clearInterval(interval);
  }, [reload]);

  async function details(id: string) {
    try { setSelected(await adminApi.run(id)); setError(''); }
    catch(e) { setError(apiError(e)); }
  }
  async function start(mode: string = 'full') {
    let confirmation = 'Lancer maintenant la collecte et le traitement complets ? Cette opération peut être longue.';

    if (mode === 'quick') {
      confirmation = 'Lancer maintenant la collecte rapide ?';
    }

    if (!window.confirm(confirmation)) return;

    setStarting(true); setError(''); setMessage('');
    try {
      let run;

      if (mode === 'quick') {
        run = await adminApi.startQuick();
      } else {
        run = await adminApi.start();
      }

      setMessage('Exécution #' + run.id + ' lancée avec succès.');
      setPage(1);
      await reload();
    } catch(e) { setError(apiError(e)); }
    finally { setStarting(false); }
  }
  const running = history?.data.some(r=>r.status==='running') ?? false;

  return <section className="admin-container">
    <div className="admin-heading">
      <div>
        <h2>Collecte et traitements</h2>
        <p>Suivi des exécutions automatiques et manuelles du pipeline.</p>
      </div>
      <div className="admin-heading-actions">
        <button className="admin-primary-button" type="button" disabled={starting||running} onClick={()=>void start('quick')}>
          {starting?'Démarrage…':running?'Pipeline en cours':'Collecte rapide'}
        </button>
        <button className="admin-secondary-button" type="button" disabled={starting||running} onClick={()=>void start('full')}>
          {starting?'Démarrage…':running?'Pipeline en cours':'Collecte complète'}
        </button>
      </div>
    </div>
    <p className="resultat-filtres">La collecte rapide traite un échantillon de films. La collecte complète traite l'ensemble des données. Actualisation automatique toutes les 5 secondes.</p>
    {message && <p className="admin-success" role="status">{message}</p>}
    {error && <p className="simple-error" role="alert">{error}</p>}
    {loading && <p>Chargement de l'historique…</p>}
    {!loading && history && <div className="admin-table-scroll"><table className="admin-table">
      <thead><tr><th>Démarrage</th><th>Déclenchement</th><th>Type</th><th>Statut</th><th>Durée</th><th>Voir</th></tr></thead>
      <tbody>{history.data.map(run=><tr key={run.id}>
        <td>{formatDate(run.startedAt)}</td>
        <td>{run.trigger === 'manual' ? 'Manuel' : 'Planifié'}</td>
        <td>{run.type === 'quick' ? 'Rapide' : 'Complet'}</td>
        <td>
          <span className={'admin-status '+run.status}>
            {run.status==='succeeded'?'Réussi':run.status==='failed'?'Échoué':run.status==='running'?'En cours':run.status}
          </span>
        </td>
        <td>{run.durationMs == null ? '—' : (run.durationMs/1000).toFixed(1)+' s'}</td>
        <td><button className="admin-link-button" type="button" onClick={()=>void details(run.id)}>Détails</button></td>
      </tr>)}</tbody>
    </table></div>}
    {!loading && history?.data.length===0 && <p>Aucune exécution enregistrée.</p>}
    {(history?.meta.totalPages??0)>1 && <div className="admin-pagination">
      <button type="button" disabled={page<=1} onClick={()=>setPage(p=>p-1)}>Précédent</button>
      <span>Page {page} / {history?.meta.totalPages}</span>
      <button type="button" disabled={page>=(history?.meta.totalPages??0)} onClick={()=>setPage(p=>p+1)}>Suivant</button>
    </div>}
    {selected && <section className="admin-card">
      <div className="admin-section-heading"><h3>Exécution {selected.id}</h3><button className="admin-secondary-button" type="button" onClick={()=>setSelected(null)}>Fermer</button></div>
      <p><strong>Statut :</strong> {selected.status} · <strong>Début :</strong> {formatDate(selected.startedAt)}</p>
      <p><strong>Fin :</strong> {formatDate(selected.endedAt)}</p>
      <p><strong>Durée :</strong> {selected.durationMs == null?'—':(selected.durationMs/1000).toFixed(1)+' secondes'}</p>
      <p><strong>Type :</strong> {selected.type ?? 'full'}</p>
      {selected.counts ? <p><strong>Compteurs :</strong> récupérés {selected.counts.fetched}, insérés {selected.counts.inserted}, modifiés {selected.counts.updated}, rejetés {selected.counts.rejected}</p> : <p>Compteurs indisponibles.</p>}
      {selected.errorMessages?.length ? <p role="alert" className="simple-error">{selected.errorMessages.join(' · ')}</p> : null}
    </section>}
  </section>;
}
