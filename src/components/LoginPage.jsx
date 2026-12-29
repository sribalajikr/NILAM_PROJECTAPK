import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, MapPin, ShieldCheck, User } from 'lucide-react';
import { loginUser, registerUser } from '../utils/storage';

export default function LoginPage({ onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    try {
      if (mode === 'login') {
        const session = loginUser({ email, password, remember });
        onAuthSuccess(session);
      } else {
        const session = registerUser({ name, email, password });
        onAuthSuccess(session);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    }
  };

  const handleDemoLogin = () => {
    setError('');
    try {
      const session = loginUser({
        email: 'owner@nilam.app',
        password: 'nilam123',
        remember: true,
      });
      onAuthSuccess(session);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-hero">
          <div className="iso-scene" aria-hidden="true">
            <div className="iso-plot">
              <div className="iso-plot-base" />
              <div className="iso-plot-pin">
                <MapPin size={18} strokeWidth={2.4} />
              </div>
            </div>
          </div>
          <h1>Nilam</h1>
          <p>Your private land vault &amp; instant site sharing</p>
        </div>

        <div className="auth-body">
          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              Create Account
            </button>
          </div>

          {error && <div className="error-banner">{error}</div>}

          <form onSubmit={handleSubmit}>
            {mode === 'register' && (
              <div className="form-group">
                <label className="form-label" htmlFor="auth-name">
                  Full Name
                </label>
                <div className="input-wrap">
                  <User size={17} className="input-icon" />
                  <input
                    id="auth-name"
                    type="text"
                    className="form-input with-icon"
                    placeholder="e.g. Arun Kumar"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="auth-email">
                Email Address
              </label>
              <div className="input-wrap">
                <Mail size={17} className="input-icon" />
                <input
                  id="auth-email"
                  type="email"
                  className="form-input with-icon"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="auth-password">
                Password
              </label>
              <div className="input-wrap">
                <Lock size={17} className="input-icon" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input with-icon with-action"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="input-action-btn"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {mode === 'login' && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 18,
                  fontSize: '0.84rem',
                  color: 'var(--text-muted)',
                }}
              >
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    style={{ accentColor: 'var(--primary)' }}
                  />
                  Keep me signed in
                </label>
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-full">
              {mode === 'login' ? 'Sign In to Nilam' : 'Create My Nilam Vault'}
            </button>
          </form>

          <div className="divider-text">or quick preview</div>

          <button type="button" className="btn btn-soft btn-full" onClick={handleDemoLogin}>
            Try Demo Account (owner@nilam.app)
          </button>

          <div
            style={{
              marginTop: 18,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              fontSize: '0.78rem',
              color: 'var(--text-muted)',
            }}
          >
            <ShieldCheck size={15} color="var(--primary-light)" />
            <span>Land prices are private to your login and never shared.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
