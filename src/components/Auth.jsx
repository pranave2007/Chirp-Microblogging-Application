
import { useState } from 'react';
import { supabase } from '../supabaseClient';

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      let result;

      if (isLogin) {
        result = await supabase.auth.signInWithPassword({
          email,
          password
        });
      } else {
        if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
          setError('Username must be 3-20 characters.');
          return;
        }

        result = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { username }
          }
        });
      }

      if (result.error) {
        setError(result.error.message);
      } else if (!isLogin && !result.data.session) {
        setError('Account created! Please verify your email.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">

        <h1 className="logo">🐦 Chirp</h1>

        <h2>
          {isLogin ? 'Welcome Back!' : 'Join Chirp Today!'}
        </h2>

        <p className="auth-subtitle">
          Share your thoughts. Connect with people.
        </p>

        <form onSubmit={handleSubmit}>

          {!isLogin && (
            <input
              type="text"
              placeholder="Choose a username"
              value={username}
              onChange={e => setUsername(e.target.value)}
              required
            />
          )}

          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            minLength={6}
            required
          />

          <button type="submit" disabled={loading}>
            {loading
              ? 'Please wait...'
              : isLogin ? 'Login' : 'Create Account'}
          </button>

        </form>

        {error && <p className="error">{error}</p>}

        <p className="switch-auth">
          {isLogin
            ? "Don't have an account?"
            : 'Already have an account?'}

          <button
            className="text-button"
            onClick={() => {
              setIsLogin(!isLogin);
              setError('');
            }}
          >
            {isLogin ? 'Sign Up' : 'Login'}
          </button>
        </p>

      </div>
    </div>
  );
}
