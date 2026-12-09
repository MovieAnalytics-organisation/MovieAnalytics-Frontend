import { useEffect, useState } from 'react';
import { BrowserRouter, Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router';
import DashboardPage from './pages/DashboardPage';
import AdminPage from './pages/AdminPage';
import AdminMoviesPage from './pages/AdminMoviesPage';
import AdminMoviesPage from './pages/AdminMoviesPage';
import CataloguePage from './pages/CataloguePage';
import MovieDetailPage from './pages/MovieDetailPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import CreditsPage from './pages/CreditsPage';
import AdminPage from './pages/AdminPage';
import { apiRequest, obtenirToken, supprimerToken } from './services/api';
import type { CurrentUser } from './services/api';
import './pages/pages.css';
import './pages/AdminPage.css';

function Navigation() {
  const navigate = useNavigate();
  const location = useLocation();
  const [profile, setProfile] = useState<CurrentUser | null>(null);
  const [token, setToken] = useState(obtenirToken());

  useEffect(() => {
    const update = () => setToken(obtenirToken());
    window.addEventListener('movie-auth-change', update);
    return () => window.removeEventListener('movie-auth-change', update);
  }, []);

  useEffect(() => {
    let active = true;
    if (!token) return;
    apiRequest<CurrentUser>('/users/me')
      .then((user) => { if (active) setProfile(user); })
      .catch(() => { if (active) setProfile(null); });
    return () => { active = false; };
  }, [token, location.pathname]);

  const logout = () => {
    supprimerToken();
    setProfile(null);
    navigate('/login');
  };

  return (
    <header className="navbar">
      <NavLink to="/" className="brand">
        <span className="brand-icon">🎬</span>
        <span>Movie<span className="brand-accent">Analytics</span></span>
      </NavLink>
      <nav className="nav-links">
        <NavLink to="/" end>Tableau de bord</NavLink>
        <NavLink to="/catalogue">Catalogue</NavLink>
        {isAdmin && <NavLink to="/admin">Administration</NavLink>}

        <NavLink to="/credits">Crédits</NavLink>
        {profile?.role === 'admin' && <NavLink to="/admin">Administration</NavLink>}
      </nav>
      <div className="nav-auth">
        {token ? (
          <>
            {profile && <span className="nav-profile">{profile.email}</span>}
            <button className="logout-button" type="button" onClick={logout}>Déconnexion</button>
          </>
        ) : (
          <>
            <NavLink to="/login" className="login-link">Connexion</NavLink>
            <NavLink to="/register" className="register-link">S'inscrire</NavLink>
          </>
        )}
      </div>
    </header>
  );
}

function RequireAdmin() {
  const [state, setState] = useState<'loading' | 'admin' | 'unauthorized' | 'login'>('loading');
  useEffect(() => {
    let active = true;
    if (!obtenirToken()) {
      return;
    }
    apiRequest<CurrentUser>('/users/me')
      .then(user => { if (active) setState(user.role === 'admin' ? 'admin' : 'unauthorized'); })
      .catch(() => { if (active) setState('login'); });
    return () => { active = false; };
  }, []);

  if (!obtenirToken() || state === 'login') return <Navigate to="/login" replace />;
  if (state === 'loading') return <main><p>Vérification des droits administrateur…</p></main>;
  if (state === 'unauthorized') return <main><h1>Accès refusé</h1><p>Cette page est réservée aux administrateurs.</p><Link to="/">Retour au tableau de bord</Link></main>;
  return <AdminPage />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Navigation />
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/catalogue" element={<CataloguePage />} />
        <Route path="/movies/:tmdbId" element={<MovieDetailPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/credits" element={<CreditsPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/admin/films" element={<AdminMoviesPage />} />
        <Route path="/admin" element={<RequireAdmin />} />
        <Route path="/admin/pipeline" element={<RequireAdmin />} />
        <Route path="/admin/films" element={<AdminMoviesPage />} />
        <Route path="*" element={<main><h2>Page introuvable</h2><Link to="/">Accueil</Link></main>} />
      </Routes>
    </BrowserRouter>
  );
}
