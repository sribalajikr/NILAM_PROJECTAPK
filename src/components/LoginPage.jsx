import React, { useRef, useState } from 'react';
import { Eye, EyeOff, KeyRound, Lock, Mail, MapPin, ShieldCheck, User } from 'lucide-react';
import {
  loginDemoUser,
  loginUser,
  registerUser,
  sendPasswordResetOtp,
  verifyResetOtpAndSetPassword,
} from '../utils/storage';

export default function LoginPage({ onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'reset'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const nameRef = useRef(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const otpRef = useRef(null);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setInfoMsg('');
    setOtpSent(false);
    setOtp('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    const currentName = nameRef.current ? nameRef.current.value : name;
    const currentEmail = emailRef.current ? emailRef.current.value : email;
    const currentPassword = passwordRef.current ? passwordRef.current.value : password;
    const currentOtp = otpRef.current ? otpRef.current.value : otp;
    if (currentName !== name) setName(currentName);
    if (currentEmail !== email) setEmail(currentEmail);
    if (currentPassword !== password) setPassword(currentPassword);
    if (currentOtp !== otp) setOtp(currentOtp);

    setBusy(true);
    try {
      if (mode === 'login') {
        const session = await loginUser({ email: currentEmail, password: currentPassword, remember });
        onAuthSuccess(session);
      } else if (mode === 'reset') {
        if (!otpSent) {
          await sendPasswordResetOtp(currentEmail);
          setOtpSent(true);
          setInfoMsg('OTP sent! Check your email inbox (or spam) for the 6-digit code.');
        } else {
          const session = await verifyResetOtpAndSetPassword({
            email: currentEmail,
            otp: currentOtp,
            newPassword: currentPassword,
          });
          onAuthSuccess(session);
        }
      } else {
        const res = await registerUser({
          name: currentName,
          email: currentEmail,
          password: currentPassword,
        });
        if (res.pendingConfirmation) {
          setInfoMsg('Account created! Please check your email to confirm, then Sign In.');
          setMode('login');
        } else {
          onAuthSuccess(res.session);
        }
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDemoLogin = () => {
    setError('');
    setInfoMsg('');
    try {
      const session = loginDemoUser();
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
              onClick={() => switchMode('login')}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => switchMode('register')}
            >
              Create Account
            </button>
          </div>

          {error && <div className="error-banner">{error}</div>}
          {infoMsg && (
            <div
              style={{
                fontSize: '0.84rem',
                color: 'var(--primary)',
                background: 'var(--primary-soft)',
                padding: '10px 12px',
                borderRadius: 10,
                marginBottom: 14,
              }}
            >
              {infoMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {mode === 'register' && (
              <div className="form-group">
                <label className="form-label" htmlFor="auth-name">
                  Full Name
                </label>
                <div className="input-wrap">
                  <User size={17} className="input-icon" />
                  <input
                    ref={nameRef}
                    id="auth-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    className="form-input with-icon"
                    placeholder="e.g. Arun Kumar"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onInput={(e) => setName(e.target.value)}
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
                  ref={emailRef}
                  id="auth-email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  className="form-input with-icon"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onInput={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            {mode === 'reset' && otpSent && (
              <div className="form-group">
                <label className="form-label" htmlFor="auth-otp">
                  Email OTP Code
                </label>
                <div className="input-wrap">
                  <KeyRound size={17} className="input-icon" />
                  <input
                    ref={otpRef}
                    id="auth-otp"
                    name="otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    className="form-input with-icon"
                    placeholder="Enter 6-digit OTP from email"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    onInput={(e) => setOtp(e.target.value)}
                    required
                  />
                </div>
              </div>
            )}

            {(mode !== 'reset' || otpSent) && (
              <div className="form-group">
                <label className="form-label" htmlFor="auth-password">
                  {mode === 'reset' ? 'New Password' : 'Password'}
                </label>
                <div className="input-wrap">
                  <Lock size={17} className="input-icon" />
                  <input
                    ref={passwordRef}
                    id="auth-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    className="form-input with-icon with-action"
                    placeholder={
                      mode === 'reset' ? 'Enter a new password (min 6 chars)' : 'Enter your password'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onInput={(e) => setPassword(e.target.value)}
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
            )}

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
                <button
                  type="button"
                  onClick={() => switchMode('reset')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--primary)',
                    fontWeight: 600,
                    cursor: 'pointer',
                    padding: 0,
                    fontSize: '0.84rem',
                  }}
                >
                  Forgot password?
                </button>
              </div>
            )}

            {mode === 'reset' && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 14,
                  fontSize: '0.84rem',
                }}
              >
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    padding: 0,
                    fontSize: '0.84rem',
                  }}
                >
                  ← Back to Sign In
                </button>
                {otpSent && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setError('');
                      setBusy(true);
                      try {
                        await sendPasswordResetOtp(emailRef.current?.value || email);
                        setInfoMsg('New OTP sent! Check your email.');
                      } catch (err) {
                        setError(err.message || 'Could not resend OTP.');
                      } finally {
                        setBusy(false);
                      }
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--primary)',
                      fontWeight: 600,
                      cursor: 'pointer',
                      padding: 0,
                      fontSize: '0.84rem',
                    }}
                  >
                    Resend OTP
                  </button>
                )}
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
              {busy
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In to Nilam'
                : mode === 'reset'
                ? otpSent
                  ? 'Verify OTP & Reset Password'
                  : 'Send OTP to Email'
                : 'Create My Nilam Vault'}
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
