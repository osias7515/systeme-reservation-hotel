import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ErrorNote } from '../components/ui';

const LOGIN_IMG =
  'https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&fit=crop&w=1600&q=85';

export function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/hotel/admin" replace />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(email, password);
      navigate('/hotel/admin', { replace: true });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-paper lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden bg-night lg:block">
        <img src={LOGIN_IMG} alt="" className="h-full w-full object-cover opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-t from-night via-night/30 to-night/10" />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-8 text-paper">
          <Link to="/" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center border border-paper/35 font-display text-[11px] tracking-[0.14em]">
              RH
            </span>
            <span className="font-display text-lg uppercase tracking-[0.08em]">ReHo</span>
          </Link>
          <Link
            to="/"
            className="flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-paper/60 hover:text-paper"
          >
            <ArrowLeft size={13} /> Retour au site
          </Link>
        </div>
        <div className="absolute inset-x-0 bottom-0 p-10 text-paper">
          <p className="label label-light mb-4">Espace hôtel</p>
          <p className="max-w-md font-display text-4xl leading-[1.05]">
            La maison, côté
            <br />
            <em className="italic text-brass">coulisses.</em>
          </p>
          <p className="mt-5 max-w-sm text-[13px] leading-relaxed text-paper/55">
            Chambres, clients, planning et disponibilités : tout ce qu’il faut pour tenir
            la maison, au même endroit.
          </p>
        </div>
      </div>

      <div className="flex flex-col justify-center px-6 py-14 sm:px-16">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center border border-ink/25 font-display text-[11px]">
              RH
            </span>
            <span className="font-display text-lg uppercase tracking-[0.08em]">ReHo</span>
          </div>

          <div className="mb-8 flex h-10 w-10 items-center justify-center border border-brass/40 text-brass">
            <Lock size={16} />
          </div>
          <p className="label mb-3">Accès réservé</p>
          <h1 className="font-display text-4xl leading-none">Connexion à l’espace hôtel</h1>
          <p className="mt-3 text-sm text-ash">
            Identifiez-vous pour gérer les réservations et le planning.
          </p>

          <form onSubmit={submit} className="mt-8 space-y-4" autoComplete="off">
            {error && <ErrorNote message={error} />}
            <label className="block">
              <span className="label mb-1.5 block">Adresse e-mail</span>
              <input
                type="email"
                required
                autoComplete="off"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="field"
                placeholder="vous@reho.bj"
              />
            </label>
            <label className="block">
              <span className="label mb-1.5 block">Mot de passe</span>
              <div className="relative">
                <input
                  type={show ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="field pr-11"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShow(!show)}
                  aria-label={show ? 'Masquer' : 'Afficher'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ash hover:text-ink"
                >
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            <button type="submit" disabled={busy} className="btn btn-dark w-full disabled:opacity-60">
              {busy ? <Loader2 size={15} className="animate-spin" /> : null}
              Entrer dans l’espace hôtel <ArrowRight size={14} />
            </button>
          </form>

          <Link
            to="/"
            className="mt-8 inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-ash hover:text-ink"
          >
            <ArrowLeft size={13} /> Retour au site
          </Link>
        </div>
      </div>
    </div>
  );
}
