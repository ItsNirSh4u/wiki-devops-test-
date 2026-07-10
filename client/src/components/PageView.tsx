import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api, type WikiPageData } from '../api.ts';
import { useAuth } from '../context/AuthContext.tsx';

export default function PageView() {
  const { slug } = useParams<{ slug: string }>();
  const [page, setPage] = useState<WikiPageData | null>(null);
  const [allPages, setAllPages] = useState<WikiPageData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showToc] = useState(true);
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError('');
    Promise.all([api.pages.get(slug), api.pages.list()])
      .then(([p, pages]) => { setPage(p); setAllPages(pages); })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <div className="d-flex justify-content-center py-5"><div className="spinner-border text-primary" role="status" /></div>;
  if (error) return <div className="alert alert-danger">{error}</div>;
  if (!page) return <div className="alert alert-warning">Page not found.</div>;

  const publishedPages = allPages.filter(p => p.published || isAuthenticated);
  const idx = publishedPages.findIndex(p => p.slug === page.slug);
  const prevPage = idx > 0 ? publishedPages[idx - 1] : null;
  const nextPage = idx < publishedPages.length - 1 ? publishedPages[idx + 1] : null;

  const headings = page.html?.match(/<h[12][^>]*>(.*?)<\/h[12]>/g) || [];
  const toc = headings.map(h => {
    const level = h.startsWith('<h1') ? 1 : 2;
    const text = h.replace(/<[^>]+>/g, '');
    const anchor = text.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return { level, text, anchor };
  });

  return (
    <div className="row g-4">
      <article className={toc.length > 0 && showToc ? 'col-lg-9' : 'col-lg-12'}>
        <div className="card p-4 p-md-5">
          <div className="d-flex justify-content-between align-items-start mb-3 flex-wrap gap-2">
            <div>
              <h1 style={{ fontWeight: 700, letterSpacing: '-0.03em', margin: 0 }}>{page.title}</h1>
              <div className="d-flex align-items-center gap-2 mt-2">
                {page.published ? <span className="badge-published">Published</span> : <span className="badge-draft">Draft</span>}
                <small className="text-muted">Updated {new Date(page.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</small>
              </div>
            </div>
            {isAuthenticated && (
              <div className="d-flex gap-2">
                <Link className="btn btn-wiki btn-wiki-primary btn-sm flex-shrink-0" to={`/wiki/${page.slug}/edit`} data-testid="pageview-edit-link">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="me-1" style={{ verticalAlign: '-2px' }}>
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                  Edit
                </Link>
                <Link className="btn btn-wiki btn-wiki-ghost btn-sm flex-shrink-0" to={`/wiki/${page.slug}/history`} data-testid="pageview-history-link">History</Link>
              </div>
            )}
          </div>

          <hr className="mb-4" />

          <div className="wiki-content" dangerouslySetInnerHTML={{ __html: page.html || '' }} />

          {(prevPage || nextPage) && (
            <>
              <hr className="my-4" />
              <div className="d-flex justify-content-between gap-3">
                {prevPage ? (
                  <Link to={`/wiki/${prevPage.slug}`} className="page-nav-card text-decoration-none flex-grow-1" data-testid="pageview-prev-link">
                    <small className="text-muted d-block mb-1">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: '-1px' }}><polyline points="15 18 9 12 15 6" /></svg>
                      Previous
                    </small>
                    <span className="fw-medium" style={{ color: 'var(--color-text)' }}>{prevPage.title}</span>
                  </Link>
                ) : <div />}
                {nextPage ? (
                  <Link to={`/wiki/${nextPage.slug}`} className="page-nav-card text-decoration-none flex-grow-1 text-end" data-testid="pageview-next-link">
                    <small className="text-muted d-block mb-1">
                      Next<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: '-1px' }}><polyline points="9 18 15 12 9 6" /></svg>
                    </small>
                    <span className="fw-medium" style={{ color: 'var(--color-text)' }}>{nextPage.title}</span>
                  </Link>
                ) : <div />}
              </div>
            </>
          )}
        </div>
      </article>

      {toc.length > 0 && (
        <aside className="col-lg-3 d-none d-lg-block">
          <div className="card p-3" style={{ position: 'sticky', top: '1rem' }}>
            <h6 className="fw-bold text-uppercase mb-2" style={{ fontSize: '0.7rem', letterSpacing: '0.05em', color: 'var(--color-text-muted)' }}>On this page</h6>
            <nav className="d-flex flex-column gap-1" style={{ fontSize: '0.85rem' }}>
              {toc.map((h, i) => (
                <a key={i} href={`#${h.anchor}`} className="text-decoration-none nav-link-page" style={{ paddingLeft: h.level === 2 ? '1rem' : '0.5rem', fontSize: '0.8rem' }}
                  onClick={e => { e.preventDefault(); document.getElementById(h.anchor)?.scrollIntoView({ behavior: 'smooth' }); }} data-testid={`pageview-toc-link-${i}`}>
                  {h.text}
                </a>
              ))}
            </nav>
          </div>
        </aside>
      )}
    </div>
  );
}
