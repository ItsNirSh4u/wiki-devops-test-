import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api, type WikiPageData } from '../api.ts';
import { useAuth } from '../context/AuthContext.tsx';

export default function PageList() {
  const [pages, setPages] = useState<WikiPageData[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [search, setSearch] = useState('');
  const { isAuthenticated, checkAuth } = useAuth();

  const fetchPages = async () => {
    try {
      setLoading(true);
      const data = await api.pages.list();
      setPages(data);
    } catch {
      setPages([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { checkAuth(); fetchPages(); }, []);

  const handleDelete = async (slug: string) => {
    if (!confirm('Delete this page permanently?')) return;
    try {
      await api.pages.delete(slug);
      setPages(p => p.filter(page => page.slug !== slug));
    } catch { alert('Failed to delete page'); }
  };

  const handleTogglePublish = async (slug: string) => {
    try {
      const updated = await api.pages.togglePublish(slug);
      setPages(p => p.map(page => page.slug === slug ? updated : page));
    } catch { alert('Failed to toggle publish status'); }
  };

  const filtered = pages.filter(p => {
    if (filter === 'published' && !p.published) return false;
    if (filter === 'draft' && p.published) return false;
    if (search && !p.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const recent = [...pages].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()).slice(0, 5);

  if (loading) return (
    <div className="d-flex justify-content-center py-5">
      <div className="spinner-border text-primary" role="status" />
    </div>
  );

  return (
    <div className="row g-4">
      <div className="col-lg-8">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h1 className="mb-1" style={{ fontWeight: 700, letterSpacing: '-0.03em' }}>Wiki Pages</h1>
            <p className="text-muted mb-0">{pages.length} {pages.length === 1 ? 'page' : 'pages'} total</p>
          </div>
          {isAuthenticated && (
            <Link className="btn btn-wiki btn-wiki-primary" to="/wiki/new" data-testid="pagelist-create-page-link">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="me-1" style={{ verticalAlign: '-2px' }}>
                <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              Create Page
            </Link>
          )}
        </div>

        <div className="d-flex gap-2 mb-4">
          <input
            className="search-input form-control form-control-sm flex-grow-1"
            placeholder="Filter pages by title..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            data-testid="pagelist-search-input"
          />
          <div className="format-tabs">
            {(['all', 'published', 'draft'] as const).map(f => (
              <button key={f} className={`format-tab ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)} data-testid={`pagelist-filter-${f}`}>
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg>
            </div>
            <p className="fs-5 fw-medium">No pages found</p>
            <p className="text-muted">{isAuthenticated ? 'Create your first wiki page to get started.' : 'No published pages yet.'}</p>
            {isAuthenticated && <Link className="btn btn-wiki btn-wiki-primary mt-2" to="/wiki/new" data-testid="pagelist-empty-create-link">Create Page</Link>}
          </div>
        ) : (
          <div className="d-flex flex-column gap-3">
            {filtered.map(page => (
              <div key={page._id} className="card-page p-4">
                <div className="d-flex justify-content-between align-items-start">
                  <div className="flex-grow-1 min-width-0 me-3">
                    <div className="d-flex align-items-center gap-2 mb-1">
                      <Link to={`/wiki/${page.slug}`} className="card-title fs-5 text-decoration-none" style={{ color: 'inherit' }} data-testid={`pagelist-page-link-${page.slug}`}>
                        {page.title}
                      </Link>
                      {page.published
                        ? <span className="badge-published">Published</span>
                        : <span className="badge-draft">Draft</span>}
                    </div>
                    <small className="text-muted">
                      Updated {new Date(page.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </small>
                  </div>
                  {isAuthenticated && (
                    <div className="d-flex gap-1 flex-shrink-0">
                      <button
                        className={`btn btn-sm ${page.published ? 'btn-outline-warning' : 'btn-outline-success'}`}
                        style={{ borderRadius: '6px', fontSize: '0.75rem' }}
                        onClick={() => handleTogglePublish(page.slug)}
                        title={page.published ? 'Unpublish' : 'Publish'}
                        data-testid={`pagelist-publish-btn-${page.slug}`}
                      >
                        {page.published ? 'Unpublish' : 'Publish'}
                      </button>
                      <Link className="btn btn-sm btn-outline-primary" style={{ borderRadius: '6px', fontSize: '0.75rem' }} to={`/wiki/${page.slug}/edit`} data-testid={`pagelist-edit-link-${page.slug}`}>Edit</Link>
                      <button className="btn btn-sm btn-outline-danger" style={{ borderRadius: '6px', fontSize: '0.75rem' }} onClick={() => handleDelete(page.slug)} data-testid={`pagelist-delete-btn-${page.slug}`}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="col-lg-4">
        <div className="card p-4" style={{ position: 'sticky', top: '1rem' }}>
          <h6 className="fw-bold text-uppercase" style={{ fontSize: '0.7rem', letterSpacing: '0.05em', color: 'var(--color-text-muted)' }}>Recent Pages</h6>
          {recent.length === 0 ? (
            <p className="text-muted small mb-0">No pages yet.</p>
          ) : (
            <div className="d-flex flex-column gap-1 mt-2">
              {recent.map(p => (
                <Link key={p._id} to={`/wiki/${p.slug}`} className="nav-link-page small text-decoration-none d-flex align-items-center gap-2" data-testid={`pagelist-recent-link-${p.slug}`}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ flexShrink: 0, opacity: 0.5 }}>
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
                  </svg>
                  <span className="text-truncate">{p.title}</span>
                  {p.published
                    ? <span className="badge-published ms-auto" style={{ fontSize: '0.6rem', flexShrink: 0 }}>Live</span>
                    : <span className="badge-draft ms-auto" style={{ fontSize: '0.6rem', flexShrink: 0 }}>Draft</span>}
                </Link>
              ))}
            </div>
          )}

          <hr className="my-3" />

          <h6 className="fw-bold text-uppercase" style={{ fontSize: '0.7rem', letterSpacing: '0.05em', color: 'var(--color-text-muted)' }}>Quick Stats</h6>
          <div className="d-flex gap-3 mt-2">
            <div>
              <div className="fs-4 fw-bold" style={{ color: 'var(--color-primary)' }}>{pages.filter(p => p.published).length}</div>
              <small className="text-muted">Published</small>
            </div>
            <div>
              <div className="fs-4 fw-bold" style={{ color: 'var(--color-text-muted)' }}>{pages.filter(p => !p.published).length}</div>
              <small className="text-muted">Drafts</small>
            </div>
          </div>

          {isAuthenticated && (
            <>
              <hr className="my-3" />
              <Link className="btn btn-wiki btn-wiki-primary btn-sm w-100" to="/wiki/new" data-testid="pagelist-sidebar-create-link">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="me-1" style={{ verticalAlign: '-2px' }}>
                  <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                Create New Page
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
