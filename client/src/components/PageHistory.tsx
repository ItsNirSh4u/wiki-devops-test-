import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api, type PageVersionData, type WikiPageData } from '../api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import DiffViewer from './DiffViewer.tsx';

export default function PageHistory() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [versions, setVersions] = useState<PageVersionData[]>([]);
  const [page, setPage] = useState<WikiPageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [compareV1, setCompareV1] = useState<number | null>(null);
  const [compareV2, setCompareV2] = useState<number | null>(null);
  const [diffOld, setDiffOld] = useState('');
  const [diffNew, setDiffNew] = useState('');
  const [showDiff, setShowDiff] = useState(false);
  const [restoring, setRestoring] = useState<number | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    Promise.all([
      api.pages.get(slug),
      api.pages.history(slug),
    ])
      .then(([p, v]) => { setPage(p); setVersions(v); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [slug]);

  const handleCompare = async () => {
    if (!slug || compareV1 === null || compareV2 === null) return;
    const v1 = Math.min(compareV1, compareV2);
    const v2 = Math.max(compareV1, compareV2);
    try {
      const [a, b] = await Promise.all([
        api.pages.version(slug, v1),
        api.pages.version(slug, v2),
      ]);
      setDiffOld(a.content);
      setDiffNew(b.content);
      setShowDiff(true);
    } catch {
      alert('Failed to load versions for comparison');
    }
  };

  const handleRestore = async (version: number) => {
    if (!slug || !confirm(`Restore version ${version} as the current revision?`)) return;
    setRestoring(version);
    try {
      await api.pages.restore(slug, version);
      navigate(`/wiki/${slug}`);
    } catch {
      alert('Failed to restore version');
      setRestoring(null);
    }
  };

  if (loading) return <div className="d-flex justify-content-center py-5"><div className="spinner-border text-primary" /></div>;
  if (!page) return <div className="alert alert-warning">Page not found.</div>;

  return (
    <div className="row justify-content-center">
      <div className="col-lg-10">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h1 style={{ fontWeight: 700, letterSpacing: '-0.03em' }}>Page History</h1>
            <Link to={`/wiki/${slug}`} className="text-decoration-none small" data-testid="history-page-link">{page.title}</Link>
          </div>
          <Link className="btn btn-wiki btn-wiki-ghost btn-sm" to={`/wiki/${slug}`} data-testid="history-view-page-link">View Page</Link>
        </div>

        {versions.length === 0 ? (
          <div className="card p-5 text-center text-muted">No history available.</div>
        ) : (
          <>
            <div className="card p-3 mb-4">
              <div className="d-flex align-items-center gap-2 mb-2">
                <h6 className="fw-bold mb-0" style={{ fontSize: '0.8rem' }}>Compare versions</h6>
              </div>
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <select className="form-select form-select-sm" style={{ width: 'auto' }} value={compareV1 ?? ''} onChange={e => { setCompareV1(e.target.value ? Number(e.target.value) : null); setShowDiff(false); }} data-testid="history-compare-older-select">
                  <option value="">Select older...</option>
                  {versions.map(v => <option key={v.version} value={v.version}>v{v.version} — {v.updatedBy}</option>)}
                </select>
                <span className="text-muted">vs</span>
                <select className="form-select form-select-sm" style={{ width: 'auto' }} value={compareV2 ?? ''} onChange={e => { setCompareV2(e.target.value ? Number(e.target.value) : null); setShowDiff(false); }} data-testid="history-compare-newer-select">
                  <option value="">Select newer...</option>
                  {versions.map(v => <option key={v.version} value={v.version}>v{v.version} — {v.updatedBy}</option>)}
                </select>
                <button className="btn btn-wiki btn-wiki-primary btn-sm" disabled={compareV1 === null || compareV2 === null || compareV1 === compareV2} onClick={handleCompare} data-testid="history-compare-btn">Compare</button>
              </div>
            </div>

            {showDiff && (
              <div className="mb-4">
                <DiffViewer oldText={diffOld} newText={diffNew} oldLabel={`v${Math.min(compareV1!, compareV2!)}`} newLabel={`v${Math.max(compareV1!, compareV2!)}`} />
              </div>
            )}

            <div className="d-flex flex-column gap-2">
              {versions.map(v => (
                <div key={v.version} className="card-page p-3 d-flex justify-content-between align-items-center">
                  <div className="d-flex align-items-center gap-3">
                    <span className="fw-bold" style={{ fontSize: '0.9rem', minWidth: '2.5rem' }}>v{v.version}</span>
                    <div>
                      <div className="fw-medium">{v.title}</div>
                      <small className="text-muted">
                        {new Date(v.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        {' by '}
                        <span className="fw-medium">{v.updatedBy}</span>
                      </small>
                    </div>
                  </div>
                  {isAuthenticated && (
                    <div className="d-flex gap-1">
                      {v.version !== versions[0].version && (
                        <button className="btn btn-sm btn-outline-warning" style={{ borderRadius: '6px', fontSize: '0.75rem' }} disabled={restoring === v.version} onClick={() => handleRestore(v.version)} data-testid={`history-restore-btn-${v.version}`}>
                          {restoring === v.version ? 'Restoring...' : 'Restore'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
