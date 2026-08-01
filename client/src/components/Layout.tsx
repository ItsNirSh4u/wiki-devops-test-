import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import { api, type WikiPageData } from '../api.ts';

export default function Layout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, username, logout } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<WikiPageData[]>([]);
  const [showResults, setShowResults] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (searchQuery.trim().length < 2) { setSearchResults([]); return; }
    const timer = setTimeout(async () => {
      try {
        const all = await api.pages.list();
        const q = searchQuery.toLowerCase();
        setSearchResults(all.filter(p => p.title.toLowerCase().includes(q) || p.slug.includes(q)));
      } catch { setSearchResults([]); }
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setShowResults(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <>
      <nav className="navbar navbar-expand-lg navbar-dark mb-4">
        <div className="container">
          <Link className="navbar-brand d-flex align-items-center gap-2" to="/" data-testid="layout-brand-link">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
            Wiki Devops
          </Link>
          <div className="d-flex align-items-center gap-2 flex-shrink-0" ref={searchRef} style={{ position: 'relative' }}>
            <input className="search-input form-control form-control-sm" placeholder="Search pages...." value={searchQuery} onChange={e => { setSearchQuery(e.target.value); setShowResults(true); }} onFocus={() => searchQuery.trim().length >= 2 && setShowResults(true)} style={{ width: '220px' }} data-testid="layout-search-input" />
            {showResults && searchResults.length > 0 && (
              <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 1050, background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', marginTop: '4px', overflow: 'hidden' }}>
                {searchResults.slice(0, 8).map(p => (
                  <button key={p._id} className="d-block w-100 text-start border-0 py-2 px-3" style={{ background: 'none', fontSize: '0.875rem' }} onMouseEnter={e => (e.currentTarget.style.background = '#f8fafc')} onMouseLeave={e => (e.currentTarget.style.background = 'none')} onClick={() => { navigate(`/wiki/${p.slug}`); setShowResults(false); setSearchQuery(''); }} data-testid={`layout-search-result-${p.slug}`}>
                    <span className="fw-medium">{p.title}</span>
                    {p.published ? <span className="badge bg-success ms-2" style={{ fontSize: '0.65rem' }}>Published</span> : <span className="badge bg-secondary ms-2" style={{ fontSize: '0.65rem' }}>Draft</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="d-flex align-items-center gap-2">
            <Link className="btn btn-wiki btn-wiki-ghost btn-sm" to="/" data-testid="layout-home-link">Home</Link>
            {isAuthenticated ? (
              <>
                <span className="text-light small me-1 d-none d-md-inline" style={{ opacity: 0.7 }}>{username}</span>
                <Link className="btn btn-wiki btn-wiki-primary btn-sm" to="/wiki/new" data-testid="layout-new-page-link">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="me-1" style={{ verticalAlign: '-2px' }}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                  New Page
                </Link>
                <button className="btn btn-wiki btn-wiki-ghost btn-sm" onClick={logout} data-testid="layout-logout-btn">Logout</button>
              </>
            ) : (
              <Link className="btn btn-wiki btn-wiki-primary btn-sm" to="/login" data-testid="layout-login-link">Login</Link>
            )}
          </div>
        </div>
      </nav>
      <main className="container" style={{ minHeight: 'calc(100vh - 80px)' }}>
        {children}
      </main>
    </>
  );
}
