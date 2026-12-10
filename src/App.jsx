import { useEffect, useState } from 'react';
import {
  Feather,
  Home,
  Compass,
  User,
  LogOut,
  Search,
  X,
  CheckCircle2,
  AlertCircle,
  Moon,
  Sun,
  Check
} from 'lucide-react';
import { supabase } from './supabaseClient';
import Auth from './components/Auth';
import CreatePost from './components/CreatePost';
import Feed from './components/Feed';
import './App.css';

const TRENDING_TOPICS = [
  { rank: 1, tag: '#Technology', category: 'Technology · Trending' },
  { rank: 2, tag: '#CollegeLife', category: 'Campus · Trending' },
  { rank: 3, tag: '#Programming', category: 'Software · Trending' },
  { rank: 4, tag: '#Innovation', category: 'Startups · Trending' }
];

const THEMES = [
  { id: 'lights-out', label: 'Lights out', swatch: '#000000', border: '#2F3336' },
  { id: 'dim', label: 'Dim', swatch: '#15202B', border: '#384453' },
  { id: 'light', label: 'Default', swatch: '#FFFFFF', border: '#CFD9DE' }
];

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const [activeNav, setActiveNav] = useState('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState(null);
  const [focusComposer, setFocusComposer] = useState(0);
  const [theme, setTheme] = useState(
    () => localStorage.getItem('chirp-theme') || 'lights-out'
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('chirp-theme', theme);
  }, [theme]);

  function showToast(message, type = 'success') {
    setToast({ message, type });
    setTimeout(() => {
      setToast(prev => (prev?.message === message ? null : prev));
    }, 3000);
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setLoading(false);
    });

    const { data: listener } =
      supabase.auth.onAuthStateChange((_event, session) => {
        setUser(session?.user ?? null);
        setLoading(false);
      });

    return () => listener.subscription.unsubscribe();
  }, []);

  async function logout() {
    const { error } = await supabase.auth.signOut();
    if (error) showToast(error.message, 'error');
  }

  function handleSelectTag(tag) {
    setSearchQuery(prev => (prev.toLowerCase() === tag.toLowerCase() ? '' : tag));
    setActiveNav('home');
  }

  function handleFocusPost() {
    setActiveNav('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setFocusComposer(c => c + 1);
  }

  if (loading) {
    return (
      <div className="app-loader">
        <Feather size={36} className="loader-bird" />
      </div>
    );
  }

  if (!user) return <Auth />;

  const username = user.user_metadata?.username || 'User';

  return (
    <div className="x-shell">
      {/* LEFT NAVIGATION RAIL */}
      <aside className="left-rail">
        <div className="left-rail-inner">
          <button
            type="button"
            className="brand-logo-btn"
            onClick={() => {
              setActiveNav('home');
              setSearchQuery('');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            aria-label="Chirp Home"
          >
            <Feather size={26} />
          </button>

          <nav className="rail-nav">
            <button
              type="button"
              className={`rail-link ${activeNav === 'home' ? 'active' : ''}`}
              onClick={() => {
                setActiveNav('home');
                setSearchQuery('');
              }}
            >
              <Home size={23} strokeWidth={activeNav === 'home' ? 2.5 : 2} />
              <span>Home</span>
            </button>

            <button
              type="button"
              className={`rail-link ${activeNav === 'explore' ? 'active' : ''}`}
              onClick={() => setActiveNav('explore')}
            >
              <Compass size={23} strokeWidth={activeNav === 'explore' ? 2.5 : 2} />
              <span>Explore</span>
            </button>

            <button
              type="button"
              className={`rail-link ${activeNav === 'my-posts' ? 'active' : ''}`}
              onClick={() => setActiveNav('my-posts')}
            >
              <User size={23} strokeWidth={activeNav === 'my-posts' ? 2.5 : 2} />
              <span>Profile</span>
            </button>
          </nav>

          <button
            type="button"
            className="rail-post-btn"
            onClick={handleFocusPost}
          >
            <Feather size={20} className="mobile-post-icon" />
            <span className="desktop-post-label">Post</span>
          </button>

          <div className="rail-footer">
            <div className="rail-account">
              <div className="x-avatar">{username[0].toUpperCase()}</div>
              <div className="rail-account-info">
                <strong>{username}</strong>
                <span>@{username}</span>
              </div>
              <button
                type="button"
                className="rail-logout-btn"
                onClick={logout}
                title="Log out"
                aria-label="Log out"
              >
                <LogOut size={18} />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* CENTER TIMELINE COLUMN */}
      <main className="timeline-column">
        <header className="sticky-top-bar">
          <div className="top-bar-title">
            <h1>
              {activeNav === 'my-posts'
                ? username
                : activeNav === 'explore'
                ? 'Explore'
                : 'Home'}
            </h1>
            {activeNav === 'my-posts' && (
              <span className="subtitle-handle">@{username}</span>
            )}
          </div>

          <div className="timeline-tabs">
            <button
              type="button"
              className={`tab-btn ${activeNav === 'home' ? 'active' : ''}`}
              onClick={() => setActiveNav('home')}
            >
              <span>For you</span>
              {activeNav === 'home' && <i className="tab-indicator" />}
            </button>

            <button
              type="button"
              className={`tab-btn ${activeNav === 'my-posts' ? 'active' : ''}`}
              onClick={() => setActiveNav('my-posts')}
            >
              <span>My Chirps</span>
              {activeNav === 'my-posts' && <i className="tab-indicator" />}
            </button>
          </div>
        </header>

        {/* Mobile Search Bar (shown when right sidebar collapses) */}
        <div className="mobile-search-wrap">
          <div className="x-search-pill">
            <Search size={16} className="x-search-icon" />
            <input
              type="text"
              placeholder="Search Chirp"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="x-clear-btn"
                onClick={() => setSearchQuery('')}
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        {searchQuery && (
          <div className="filter-strip">
            <span>
              Showing results for <strong>{searchQuery}</strong>
            </span>
            <button type="button" onClick={() => setSearchQuery('')}>
              Reset
            </button>
          </div>
        )}

        <CreatePost
          user={user}
          focusTrigger={focusComposer}
          onPostCreated={() => {
            setRefresh(v => v + 1);
            showToast('Your post was sent');
          }}
          onError={msg => showToast(msg, 'error')}
        />

        <Feed
          user={user}
          refresh={refresh}
          searchQuery={searchQuery}
          onlyOwnPosts={activeNav === 'my-posts'}
          onSelectTag={handleSelectTag}
          onNotify={showToast}
        />
      </main>

      {/* RIGHT SIDEBAR */}
      <aside className="right-rail">
        <div className="right-rail-sticky">
          <div className="x-search-pill">
            <Search size={17} className="x-search-icon" />
            <input
              type="text"
              placeholder="Search"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="x-clear-btn"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* DISPLAY THEME SWITCHER */}
          <section className="side-card">
            <div className="side-card-head">
              <h2>Display</h2>
              {theme === 'light' ? <Sun size={16} /> : <Moon size={16} />}
            </div>
            <div className="theme-grid">
              {THEMES.map(t => {
                const active = theme === t.id;
                return (
                  <button
                    type="button"
                    key={t.id}
                    className={`theme-option ${active ? 'selected' : ''}`}
                    style={{
                      backgroundColor: t.swatch,
                      borderColor: active ? '#1D9BF0' : t.border,
                      color: t.id === 'light' ? '#0F1419' : '#E7E9EA'
                    }}
                    onClick={() => setTheme(t.id)}
                  >
                    <span className="theme-check">
                      {active && <Check size={12} strokeWidth={3} />}
                    </span>
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* WHAT'S HAPPENING */}
          <section className="side-card">
            <h2>What’s happening</h2>
            <div className="trend-list">
              {TRENDING_TOPICS.map(item => {
                const isSelected =
                  searchQuery.toLowerCase() === item.tag.toLowerCase();
                return (
                  <button
                    type="button"
                    key={item.tag}
                    className={`x-trend-row ${isSelected ? 'active' : ''}`}
                    onClick={() => handleSelectTag(item.tag)}
                  >
                    <small>{item.category}</small>
                    <strong>{item.tag}</strong>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </aside>

      {/* X-STYLE BLUE TOAST */}
      {toast && (
        <div className={`x-toast ${toast.type}`}>
          {toast.type === 'error' ? (
            <AlertCircle size={17} />
          ) : (
            <CheckCircle2 size={17} />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}