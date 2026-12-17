import React, { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Lock, Mail, User, Zap } from 'lucide-react'
import { useStore } from '../context/StoreContext'

export const AuthPage: React.FC = () => {
  const {
    user,
    isFirebaseConnected,
    firebaseProjectId,
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    loginAsDemo,
  } = useStore()

  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const redirectTo = searchParams.get('redirect') || '/'

  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (user) {
    return (
      <div className="container">
        <div className="auth-wrapper">
          <div className="panel-card" style={{ textAlign: 'center', padding: 32 }}>
            <h1 style={{ fontSize: 22, marginBottom: 8 }}>You're signed in as {user.displayName}</h1>
            <p style={{ color: 'var(--ink-muted)', marginBottom: 20 }}>
              {user.email} · Role: <strong>{user.role.toUpperCase()}</strong>
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link to="/account" className="btn btn-primary">
                My Account & Orders
              </Link>
              {user.role === 'admin' && (
                <Link to="/admin" className="btn btn-amber">
                  Open Admin Dashboard
                </Link>
              )}
              <Link to="/" className="btn btn-secondary">
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (mode === 'signin') {
        await loginWithEmail(email, password)
      } else {
        await registerWithEmail(name, email, password)
      }
      navigate(redirectTo)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please check your credentials.')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogle = async () => {
    setError('')
    try {
      await loginWithGoogle()
      if (isFirebaseConnected) navigate(redirectTo)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.')
    }
  }

  return (
    <div className="container">
      <div className="auth-wrapper">
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              marginBottom: 8,
            }}
          >
            <div className="brand-mark">
              <Zap size={20} fill="currentColor" />
            </div>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800, color: 'var(--navy-900)' }}>
              Volt<span style={{ color: 'var(--amber-500)' }}>Edge</span>
            </span>
          </div>
          <p style={{ color: 'var(--ink-muted)', fontSize: 13.5 }}>
            {isFirebaseConnected
              ? `Connected to live Firebase Auth (${firebaseProjectId})`
              : 'Demo Local Auth Active — connect Firebase Spark anytime for cloud sync'}
          </p>
        </div>

        <div className="panel-card">
          {/* Toggle Tabs */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 6,
              padding: 4,
              borderRadius: 'var(--radius-sm)',
              background: 'var(--surface-page)',
              marginBottom: 20,
            }}
          >
            <button
              type="button"
              onClick={() => {
                setMode('signin')
                setError('')
              }}
              style={{
                padding: '9px 12px',
                border: 'none',
                borderRadius: 6,
                fontWeight: 700,
                background: mode === 'signin' ? '#ffffff' : 'transparent',
                color: mode === 'signin' ? 'var(--navy-900)' : 'var(--ink-muted)',
                boxShadow: mode === 'signin' ? 'var(--shadow-xs)' : 'none',
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup')
                setError('')
              }}
              style={{
                padding: '9px 12px',
                border: 'none',
                borderRadius: 6,
                fontWeight: 700,
                background: mode === 'signup' ? '#ffffff' : 'transparent',
                color: mode === 'signup' ? 'var(--navy-900)' : 'var(--ink-muted)',
                boxShadow: mode === 'signup' ? 'var(--shadow-xs)' : 'none',
              }}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--danger-50)',
                color: 'var(--danger-600)',
                fontSize: 13,
                fontWeight: 600,
                marginBottom: 14,
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {mode === 'signup' && (
              <div className="field">
                <label htmlFor="auth-name">Full Name</label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="auth-name"
                    className="input"
                    required
                    placeholder="Jordan Taylor"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="field">
              <label htmlFor="auth-email">Email Address</label>
              <input
                id="auth-email"
                type="email"
                className="input"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                className="input"
                required
                minLength={6}
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              id="auth-submit-btn"
              className="btn btn-amber btn-full btn-lg"
              disabled={loading}
            >
              <Lock size={16} />
              {loading
                ? 'Please wait…'
                : mode === 'signin'
                  ? 'Sign In to VoltEdge'
                  : 'Create VoltEdge Account'}
            </button>
          </form>

          {isFirebaseConnected && (
            <>
              <div style={{ textAlign: 'center', margin: '16px 0', fontSize: 12, color: 'var(--ink-muted)' }}>
                OR CONTINUE WITH
              </div>
              <button type="button" className="btn btn-secondary btn-full" onClick={handleGoogle}>
                <Mail size={16} /> Continue with Google
              </button>
            </>
          )}

          {/* Quick Guest / Demo Shopper Access */}
          {!isFirebaseConnected && (
            <div
              style={{
                marginTop: 22,
                paddingTop: 18,
                borderTop: '1px solid var(--border-subtle)',
              }}
            >
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: 'var(--ink-muted)',
                  marginBottom: 10,
                }}
              >
                Quick Shopper Preview
              </div>
              <button
                type="button"
                id="demo-login-customer"
                className="btn btn-secondary btn-full btn-sm"
                onClick={() => {
                  loginAsDemo('customer')
                  navigate(redirectTo)
                }}
              >
                <User size={15} /> Continue as Demo Shopper
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
