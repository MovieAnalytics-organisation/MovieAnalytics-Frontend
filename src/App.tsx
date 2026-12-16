import { useEffect, useState } from 'react';
import { BrowserRouter, Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router';
import DashboardPage from './pages/DashboardPage';
import CataloguePage from './pages/CataloguePage';
import MovieDetailPage from './pages/MovieDetailPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import CreditsPage from './pages/CreditsPage';
import AdminPage from './pages/AdminPage';
import AdminMoviesPage from './pages/AdminMoviesPage';
import AdminPipelinePage from './pages/AdminPipelinePage';
import { apiRequest, obtenirToken, supprimerToken } from './services/api';
import type { CurrentUser } from './services/api';
import './pages/pages.css';

function Navigation() {
  const navigate = useNavigate();
  const location = useLocation();
  const [token, setToken] = useState(obtenirToken());
  const [profile, setProfile] = useState<CurrentUser | null>(null);

  useEffect(() => {
    const onAuth = () => setToken(obtenirToken());
    window.addEventListener('movie-auth-change', onAuth);
    return () => window.removeEventListener('movie-auth-change', onAuth);
  }, []);

  useEffect(() => {
    let mounted = true;
    if (!token) return;
    apiRequest<CurrentUser>('/users/me')
      .then(user => { if (mounted) setProfile(user); })
      .catch(() => { if (mounted) setProfile(null); });
    return () => { mounted = false; };
  }, [token, location.pathname]);

  function logout() {
    supprimerToken();
    setProfile(null);
    navigate('/login');
  }

  return <header className="navbar">
    <NavLink to="/" className="brand"><span className="brand-icon">🎬</span><span>Movie<span className="brand-accent">Analytics</span></span></NavLink>
    <nav className="nav-links">
      <NavLink to="/" end>Tableau de bord</NavLink>
      <NavLink to="/catalogue">Catalogue</NavLink>
      {profile?.role === 'admin' && <NavLink to="/admin">Administration</NavLink>}
      <NavLink to="/credits">Crédits</NavLink>
    </nav>
    <div className="nav-auth">{token
      ? <><span className="nav-profile">{profile?.email ?? 'Connecté'}</span><button className="logout-button" onClick={logout} type="button">Déconnexion</button></>
      : <><NavLink to="/login" className="login-link">Connexion</NavLink><NavLink to="/register" className="register-link">S'inscrire</NavLink></>}
    </div>
  </header>;
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<'checking' | 'allowed' | 'denied' | 'unauthenticated' | 'error'>('checking');
  useEffect(() => {
    let active = true;
    if (!obtenirToken()) return;
    apiRequest<CurrentUser>('/users/me')
      .then(user => { if (active) setState(user.role === 'admin' ? 'allowed' : 'denied'); })
      .catch(error => { if (active) setState(error && typeof error === 'object' && 'status' in error && error.status === 401 ? 'unauthenticated' : 'error'); });
    return () => { active = false; };
  }, []);
  if (!obtenirToken() || state === 'unauthenticated') return <Navigate to="/login" replace />;
  if (state === 'checking') return <main><p>Vérification des droits administrateur…</p></main>;
  if (state === 'denied') return <main><h1>Accès refusé</h1><p>Cette page est réservée aux administrateurs.</p><Link to="/">Retour à l'accueil</Link></main>;
  if (state === 'error') return <main><h1>Connexion impossible</h1><p>Impossible de vérifier les droits auprès du backend.</p></main>;
  return <>{children}</>;
}

export default function App() {
  return <BrowserRouter><Navigation /><Routes>
    <Route path="/" element={<DashboardPage />} />
    <Route path="/catalogue" element={<CataloguePage />} />
    <Route path="/movies/:tmdbId" element={<MovieDetailPage />} />
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />
    <Route path="/credits" element={<CreditsPage />} />
    <Route path="/admin" element={<RequireAdmin><AdminPage /></RequireAdmin>} />
    <Route path="/admin/films" element={<RequireAdmin><AdminMoviesPage /></RequireAdmin>} />
    <Route path="/admin/pipeline" element={<RequireAdmin><AdminPipelinePage /></RequireAdmin>} />
    <Route path="*" element={<main><h2>Page introuvable</h2><Link to="/">Accueil</Link></main>} />
  </Routes></BrowserRouter>;
}
