import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router';
import { apiRequest, obtenirToken } from '../services/api';
import type { Profile } from '../services/types';

export default function AdminGuard() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [status, setStatus] = useState<'loading' | 'forbidden' | 'login' | 'ready'>('loading');

  useEffect(() => {
    let active = true;
    if (!obtenirToken()) {
      Promise.resolve().then(() => { if (active) setStatus('login'); });
      return () => { active = false; };
    }
    apiRequest<Profile>('/users/me')
      .then((result) => {
        if (!active) return;
        if (result.role !== 'admin') { setStatus('forbidden'); return; }
        setProfile(result);
        setStatus('ready');
      })
      .catch(() => { if (active) setStatus('login'); });
    return () => { active = false; };
  }, []);

  if (status === 'loading') return <main><p>Vérification des droits d'accès…</p></main>;
  if (status === 'login') return <main className="simple-page"><h1>Connexion requise</h1><p>Connectez-vous avec un compte administrateur.</p><Link to="/login">Se connecter</Link></main>;
  if (status === 'forbidden') return <main className="simple-page"><h1>Accès refusé (403)</h1><p>Ce compte ne possède pas le rôle administrateur.</p><Link to="/">Retour au tableau de bord</Link></main>;

  return (
    <main className="admin-page">
      <header className="admin-heading">
        <div><span className="eyebrow">ESPACE ADMINISTRATEUR</span><h1>Administration</h1><p>{profile?.email}</p></div>
        <Link to="/" className="btn-secondary">Retour au site</Link>
      </header>
      <nav className="admin-tabs" aria-label="Navigation administrateur">
        <NavLink to="/admin" end>Vue d'ensemble</NavLink>
        <NavLink to="/admin/pipeline">Pipeline</NavLink>
        <NavLink to="/admin/films">Gestion des films</NavLink>
      </nav>
      <Outlet />
    </main>
  );
}
