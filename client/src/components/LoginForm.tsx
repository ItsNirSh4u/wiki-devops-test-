import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';

export default function LoginForm() {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const ok = await login(username, password);
    if (ok) {
      navigate('/');
    } else {
      setError('Invalid username or password');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!adminPassword) {
      setError('Admin password is required to create new editors');
      return;
    }
    const errMsg = await register(username, password, adminPassword);
    if (errMsg) {
      setError(errMsg);
    } else {
      setSuccess(`Editor "${username}" created! You can now log in.`);
      setUsername('');
      setPassword('');
      setAdminPassword('');
      setTab('login');
    }
  };

  return (
    <div className="row justify-content-center">
      <div className="col-md-5">
        <div className="card p-5">
          <div className="text-center mb-4">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>

          <div className="format-tabs mb-4 justify-content-center">
            <button className={`format-tab ${tab === 'login' ? 'active' : ''}`} onClick={() => { setTab('login'); setError(''); setSuccess(''); }} data-testid="login-login-tab">Login</button>
            <button className={`format-tab ${tab === 'register' ? 'active' : ''}`} onClick={() => { setTab('register'); setError(''); setSuccess(''); }} data-testid="login-register-tab">Register</button>
          </div>

          {tab === 'login' ? (
            <>
              <h2 className="fw-bold mb-1 text-center" style={{ letterSpacing: '-0.02em' }}>Welcome Back</h2>
              <p className="text-muted mb-4 text-center">Login to manage wiki pages.</p>
              {error && <div className="alert alert-danger" data-testid="login-error">{error}</div>}
              <form onSubmit={handleLogin}>
                <div className="mb-3">
                  <label className="form-label fw-medium">Username</label>
                  <input className="form-control form-control-lg" placeholder="Enter username..." value={username} onChange={e => setUsername(e.target.value)} autoFocus required data-testid="login-username-input" />
                </div>
                <div className="mb-3">
                  <label className="form-label fw-medium">Password</label>
                  <input type="password" className="form-control form-control-lg" placeholder="Enter password..." value={password} onChange={e => setPassword(e.target.value)} required data-testid="login-password-input" />
                </div>
                <button className="btn btn-wiki btn-wiki-primary w-100 py-2" type="submit" data-testid="login-submit-btn">Login</button>
              </form>
            </>
          ) : (
            <>
              <h2 className="fw-bold mb-1 text-center" style={{ letterSpacing: '-0.02em' }}>New Editor</h2>
              <p className="text-muted mb-4 text-center">Create a new editor account.</p>
              {error && <div className="alert alert-danger" data-testid="register-error">{error}</div>}
              {success && <div className="alert alert-success" data-testid="register-success">{success}</div>}
              <form onSubmit={handleRegister}>
                <div className="mb-3">
                  <label className="form-label fw-medium">Username</label>
                  <input className="form-control form-control-lg" placeholder="Choose a username..." value={username} onChange={e => setUsername(e.target.value)} autoFocus required data-testid="register-username-input" />
                </div>
                <div className="mb-3">
                  <label className="form-label fw-medium">Password</label>
                  <input type="password" className="form-control form-control-lg" placeholder="Min 4 characters..." value={password} onChange={e => setPassword(e.target.value)} required data-testid="register-password-input" />
                </div>
                <div className="mb-3">
                  <label className="form-label fw-medium">Admin Password</label>
                  <input type="password" className="form-control form-control-lg" placeholder="EDITOR_PASSWORD from .env..." value={adminPassword} onChange={e => setAdminPassword(e.target.value)} required data-testid="register-admin-password-input" />
                  <small className="text-muted">Required to create new editors (set via <code>EDITOR_PASSWORD</code> env var).</small>
                </div>
                <button className="btn btn-wiki btn-wiki-primary w-100 py-2" type="submit" data-testid="register-submit-btn">Register</button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
