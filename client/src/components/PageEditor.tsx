import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api, type WikiPageData } from '../api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { marked } from 'marked';

function insertAtCursor(value: string, textarea: HTMLTextAreaElement, before: string, after = ''): string {
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const selected = value.substring(start, end);
  const replacement = before + selected + after;
  return value.substring(0, start) + replacement + value.substring(end);
}

function wrapSelection(value: string, textarea: HTMLTextAreaElement, wrapper: string): string {
  return insertAtCursor(value, textarea, wrapper, wrapper);
}

export default function PageEditor() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { isAuthenticated, checkAuth } = useAuth();
  const isEdit = !!slug;
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [preview, setPreview] = useState(false);
  const [previewHtml, setPreviewHtml] = useState('');
  const [error, setError] = useState('');
  const [showImageDialog, setShowImageDialog] = useState(false);
  const [imageDialogTab, setImageDialogTab] = useState<'upload' | 'url'>('upload');
  const [imageUrl, setImageUrl] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');

  useEffect(() => {
    checkAuth();
    if (!isEdit || !slug) return;
    api.pages.get(slug)
      .then((page: WikiPageData) => {
        setTitle(page.title);
        setContent(page.content);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    if (!preview) return;
    (async () => {
      try {
        setPreviewHtml(await marked.parse(content));
      } catch {
        setPreviewHtml('<p class="text-danger">Failed to render preview</p>');
      }
    })();
  }, [preview, content]);

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    const handler = (e: ClipboardEvent) => {
      const item = e.clipboardData?.items?.[0];
      if (item && item.type.startsWith('image/')) {
        e.preventDefault();
        const file = item.getAsFile();
        if (file) uploadAndInsert(file);
      }
    };
    ta.addEventListener('paste', handler);
    return () => ta.removeEventListener('paste', handler);
  }, []);

  if (!isAuthenticated) {
    return <div className="card p-5 text-center"><p className="fs-5 mb-3">You must be logged in to edit pages.</p><Link className="btn btn-wiki btn-wiki-primary" to="/login" data-testid="editor-login-link">Login</Link></div>;
  }

  const uploadAndInsert = async (file: File) => {
    setUploading(true);
    setUploadProgress(0);
    try {
      const { url } = await api.upload.image(file);
      setUploadProgress(100);
      const ta = textareaRef.current;
      if (ta) {
        setContent(prev => insertAtCursor(prev, ta, `![image](${url})`));
      }
      setShowImageDialog(false);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreviewUrl(URL.createObjectURL(file));
    uploadAndInsert(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) uploadAndInsert(file);
  };

  const handleInsertUrl = () => {
    const url = imageUrl.trim();
    if (!url) return;
    const ta = textareaRef.current;
    if (ta) setContent(prev => insertAtCursor(prev, ta, `![image](${url})`));
    setImageUrl('');
    setShowImageDialog(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError('');
    try {
      if (isEdit && slug) {
        await api.pages.update(slug, title, content);
        navigate(`/wiki/${slug}`);
      } else {
        const page = await api.pages.create(title, content);
        navigate(`/wiki/${page.slug}`);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToolbar = useCallback((cmd: string) => {
    const ta = textareaRef.current;
    if (!ta) return;
    const update = (fn: (prev: string, ta: HTMLTextAreaElement) => string) => {
      setContent(prev => fn(prev, ta));
    };
    switch (cmd) {
      case 'bold': update((p, t) => wrapSelection(p, t, '**')); break;
      case 'italic': update((p, t) => wrapSelection(p, t, '*')); break;
      case 'strike': update((p, t) => wrapSelection(p, t, '~~')); break;
      case 'h1': update((p, t) => insertAtCursor(p, t, '# ')); break;
      case 'h2': update((p, t) => insertAtCursor(p, t, '## ')); break;
      case 'h3': update((p, t) => insertAtCursor(p, t, '### ')); break;
      case 'ul': update((p, t) => insertAtCursor(p, t, '- ')); break;
      case 'ol': update((p, t) => insertAtCursor(p, t, '1. ')); break;
      case 'quote': update((p, t) => insertAtCursor(p, t, '> ')); break;
      case 'code': update((p, t) => wrapSelection(p, t, '`')); break;
      case 'codeblock': update((p, t) => insertAtCursor(p, t, '```\n', '\n```')); break;
      case 'link': { const url = prompt('Enter URL:'); if (url) update((p, t) => insertAtCursor(p, t, '[', `](${url})`)); break; }
      case 'image': setShowImageDialog(true); setImageDialogTab('upload'); setImageUrl(''); setPreviewUrl(''); break;
      case 'hr': update((p, t) => insertAtCursor(p, t, '\n---\n')); break;
    }
  }, []);

  if (loading) return <div className="d-flex justify-content-center py-5"><div className="spinner-border text-primary" role="status" /></div>;

  const toolbarButtons = [
    { cmd: 'bold', label: 'B', title: 'Bold' }, { cmd: 'italic', label: 'I', title: 'Italic' }, { cmd: 'strike', label: 'S', title: 'Strikethrough' }, { type: 'divider' as const },
    { cmd: 'h1', label: 'H1', title: 'Heading 1' }, { cmd: 'h2', label: 'H2', title: 'Heading 2' }, { cmd: 'h3', label: 'H3', title: 'Heading 3' }, { type: 'divider' as const },
    { cmd: 'ul', label: '• List', title: 'Unordered List' }, { cmd: 'ol', label: '1. List', title: 'Ordered List' }, { type: 'divider' as const },
    { cmd: 'quote', label: '" Quote', title: 'Blockquote' }, { cmd: 'code', label: '<> Code', title: 'Inline Code' }, { cmd: 'codeblock', label: 'Code Block', title: 'Code Block' }, { type: 'divider' as const },
    { cmd: 'link', label: '🔗 Link', title: 'Insert Link' }, { cmd: 'image', label: '🖼 Image', title: 'Insert Image' }, { cmd: 'hr', label: '— HR', title: 'Horizontal Rule' },
  ];

  return (
    <div className="row justify-content-center">
      <div className="col-lg-10">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h1 style={{ fontWeight: 700, letterSpacing: '-0.03em' }}>{isEdit ? 'Edit Page' : 'New Page'}</h1>
          <span className="badge-draft">Markdown</span>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="card p-4 mb-4">
            <input className="form-page-title form-control" placeholder="Page title..." value={title} onChange={e => setTitle(e.target.value)} required disabled={saving} data-testid="editor-title-input" />
          </div>

          <div className="mb-4">
            <div className="editor-toolbar">
              {toolbarButtons.map((btn, i) => {
                if ('type' in btn && btn.type === 'divider') return <div key={i} className="divider" />;
                const b = btn as { cmd: string; label: string; title: string };
                return <button key={b.cmd} type="button" title={b.title} onMouseDown={e => { e.preventDefault(); handleToolbar(b.cmd); }} data-testid={`editor-toolbar-${b.cmd}`}>{b.label}</button>;
              })}
              <div className="ms-auto d-flex align-items-center gap-2">
                {uploading && <small className="text-muted">Uploading...</small>}
                <button type="button" className={`btn btn-sm ${preview ? 'btn-primary' : 'btn-outline-secondary'}`} style={{ borderRadius: '6px', fontSize: '0.75rem' }} onClick={() => setPreview(p => !p)} data-testid="editor-preview-toggle">{preview ? 'Edit' : 'Preview'}</button>
              </div>
            </div>

            <div ref={dropRef} className="position-relative" onDragOver={e => { e.preventDefault(); setDragOver(true); }} onDragLeave={() => setDragOver(false)} onDrop={handleDrop}>
              {dragOver && (
                <div className="position-absolute d-flex align-items-center justify-content-center" style={{ inset: 0, zIndex: 10, background: 'rgba(79,70,229,0.08)', borderRadius: 'var(--radius)', border: '2px dashed var(--color-primary)' }}>
                  <span className="fw-medium" style={{ color: 'var(--color-primary)' }}>Drop image to upload</span>
                </div>
              )}
              {preview ? (
                <div className="editor-preview wiki-content" dangerouslySetInnerHTML={{ __html: previewHtml }} />
              ) : (
                <textarea ref={textareaRef} className="form-control editor-textarea" rows={20} value={content} onChange={e => setContent(e.target.value)} disabled={saving}
                  placeholder={'# Hello World\n\nWrite your content in Markdown...'}
                  data-testid="editor-textarea"
                />
              )}
            </div>

            <input ref={fileInputRef} type="file" accept="image/*" className="d-none" onChange={handleFileSelect} data-testid="editor-file-input" />
          </div>

          <div className="d-flex justify-content-between align-items-center">
            <Link className="btn btn-wiki btn-wiki-ghost" to={isEdit ? `/wiki/${slug}` : '/'} data-testid="editor-cancel-link">Cancel</Link>
            <button className="btn btn-wiki btn-wiki-primary" type="submit" disabled={saving} data-testid="editor-save-btn">
              {saving ? <><span className="spinner-border spinner-border-sm me-2" role="status" />Saving...</> : <><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="me-1" style={{ verticalAlign: '-2px' }}><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" /><polyline points="17 21 17 13 7 13 7 21" /><polyline points="7 3 7 8 15 8" /></svg>{isEdit ? 'Save Changes' : 'Create Page'}</>}
            </button>
          </div>
        </form>

        {showImageDialog && (
          <div className="position-fixed" style={{ inset: 0, zIndex: 1050, background: 'rgba(0,0,0,0.4)' }} onClick={() => setShowImageDialog(false)}>
            <div className="card p-4 position-absolute" style={{ top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: '420px', maxWidth: '90vw' }} onClick={e => e.stopPropagation()}>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold mb-0">Insert Image</h5>
                <button type="button" className="btn-close" onClick={() => setShowImageDialog(false)} data-testid="editor-image-close-btn" />
              </div>
              <div className="format-tabs mb-3">
                <button className={`format-tab ${imageDialogTab === 'upload' ? 'active' : ''}`} onClick={() => setImageDialogTab('upload')} data-testid="editor-image-upload-tab">Upload</button>
                <button className={`format-tab ${imageDialogTab === 'url' ? 'active' : ''}`} onClick={() => setImageDialogTab('url')} data-testid="editor-image-url-tab">URL</button>
              </div>

              {imageDialogTab === 'upload' ? (
                <div>
                  <div className="d-flex flex-column align-items-center justify-content-center p-4 rounded-3"
                    style={{ border: '2px dashed var(--color-border)', background: 'var(--color-bg)', cursor: 'pointer', minHeight: '120px' }}
                    onClick={() => !uploading && fileInputRef.current?.click()} data-testid="editor-image-upload-area">
                    {previewUrl ? (
                      <div className="text-center position-relative">
                        <img src={previewUrl} alt="preview" style={{ maxHeight: '180px', maxWidth: '100%', borderRadius: '8px' }} />
                        {uploading && (
                          <div className="position-absolute d-flex align-items-center justify-content-center" style={{ inset: 0, background: 'rgba(0,0,0,0.4)', borderRadius: '8px' }}>
                            <div className="text-center text-white">
                              <div className="spinner-border spinner-border-sm mb-2" role="status" />
                              <div className="progress mt-1" style={{ width: '120px', height: '4px' }}>
                                <div className="progress-bar bg-white" style={{ width: `${uploadProgress}%` }} />
                              </div>
                              <small>Uploading...</small>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : uploading ? (
                      <div className="text-center">
                        <div className="spinner-border spinner-border-sm text-primary mb-2" role="status" />
                        <small className="text-muted mt-1 d-block">Uploading...</small>
                      </div>
                    ) : (
                      <>
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" /></svg>
                        <span className="fw-medium mt-2" style={{ color: 'var(--color-text-muted)' }}>Click or drag an image here</span>
                        <small className="text-muted">PNG, JPG, GIF, WebP up to 5MB</small>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <div className="d-flex gap-2">
                  <input className="form-control" placeholder="https://example.com/image.jpg" value={imageUrl} onChange={e => setImageUrl(e.target.value)} data-testid="editor-image-url-input" />
                  <button className="btn btn-wiki btn-wiki-primary btn-sm" onClick={handleInsertUrl} data-testid="editor-image-insert-btn">Insert</button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
