
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { apiRequest, enregistrerToken } from '../services/api';
import type { CurrentUser } from '../services/api';

export default function LoginPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [erreur, setErreur] = useState('');
  const [chargement, setChargement] = useState(false);

  async function seConnecter() {
    setErreur('');

    if (email.trim() === '' || motDePasse === '') {
      setErreur('Veuillez remplir tous les champs.');
      return;
    }

    setChargement(true);

    try {
      const reponse = await apiRequest<{ accessToken: string }>(
        '/auth/tokens',
        {
          method: 'POST',
          body: JSON.stringify({
            email: email.trim(),
            password: motDePasse,
          }),
        }
      );

      if (!reponse.accessToken) {
        throw new Error('Token manquant');
      }

      enregistrerToken(reponse.accessToken);
      try {
        const profil = await apiRequest<CurrentUser>('/users/me');
        navigate(profil.role === 'admin' ? '/admin' : '/', { replace: true });
      } catch {
        navigate('/', { replace: true });
      }
    } catch {
      setErreur(
        'Connexion impossible. Vérifiez vos identifiants ou le serveur.'
      );
    } finally {
      setChargement(false);
    }
  }

  return (
    <main className="simple-page">
      <div className="simple-card">
        <h1>Connexion</h1>
        <p>Connectez-vous à votre compte MovieAnalytics.</p>

        <form
          className="simple-form"
          onSubmit={(event) => {
            event.preventDefault();
            seConnecter();
          }}
        >
          <label htmlFor="email">Adresse courriel</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="exemple@courriel.com"
            required
          />

          <label htmlFor="password">Mot de passe</label>
          <input
            id="password"
            type="password"
            value={motDePasse}
            onChange={(event) => setMotDePasse(event.target.value)}
            placeholder="Votre mot de passe"
            required
          />

          {erreur !== '' && (
            <p role="alert" style={{ color: '#ff8a8a' }}>
              {erreur}
            </p>
          )}

          <button
            className="simple-button"
            type="submit"
            disabled={chargement}
          >
            {chargement ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>

        <p>
          Pas encore de compte ?{' '}
          <Link to="/register">S'inscrire</Link>
        </p>
      </div>
    </main>
  );
}
