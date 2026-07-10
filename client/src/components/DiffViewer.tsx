import { useMemo, useRef, useState } from 'react';
import { diffLines } from 'diff';

interface DiffViewerProps {
  oldText: string;
  newText: string;
  oldLabel?: string;
  newLabel?: string;
}

export default function DiffViewer({ oldText, newText, oldLabel = 'Old', newLabel = 'New' }: DiffViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null!);
  const leftRef = useRef<HTMLDivElement>(null!);
  const rightRef = useRef<HTMLDivElement>(null!);
  const [syncing, setSyncing] = useState(false);

  const changes = useMemo(() => diffLines(oldText, newText), [oldText, newText]);

  const { leftLines, rightLines } = useMemo(() => {
    const left: { lines: string[]; type: 'added' | 'removed' | 'unchanged' }[] = [];
    const right: { lines: string[]; type: 'added' | 'removed' | 'unchanged' }[] = [];

    for (const change of changes) {
      const lines = change.value.replace(/\n$/, '').split('\n');
      if (change.added) {
        right.push({ lines, type: 'added' });
        left.push({ lines: new Array(lines.length).fill(''), type: 'added' });
      } else if (change.removed) {
        left.push({ lines, type: 'removed' });
        right.push({ lines: new Array(lines.length).fill(''), type: 'removed' });
      } else {
        left.push({ lines, type: 'unchanged' });
        right.push({ lines, type: 'unchanged' });
      }
    }
    return { leftLines: left, rightLines: right };
  }, [changes]);

  const syncScroll = (source: 'left' | 'right') => {
    if (syncing) return;
    setSyncing(true);
    const container = containerRef.current;
    const left = leftRef.current;
    const right = rightRef.current;
    if (!container || !left || !right) { setSyncing(false); return; }
    const target = source === 'left' ? left : right;
    const other = source === 'left' ? right : left;
    const ratio = target.scrollTop / (target.scrollHeight - target.clientHeight);
    other.scrollTop = ratio * (other.scrollHeight - other.clientHeight);
    requestAnimationFrame(() => setSyncing(false));
  };

  const renderSide = (blocks: { lines: string[]; type: string }[], ref: React.RefObject<HTMLDivElement>, side: 'left' | 'right') => {
    let lineNum = 0;
    return (
      <div
        ref={ref}
        className="diff-pane"
        onScroll={() => syncScroll(side)}
        style={{ height: '500px', overflowY: 'auto', fontFamily: "'JetBrains Mono', 'Fira Code', monospace", fontSize: '0.8rem', lineHeight: 1.6 }}
      >
        {blocks.map((block, bi) =>
          block.lines.map((line, li) => {
            lineNum++;
            const cls = block.type === 'added' ? 'diff-add' : block.type === 'removed' ? 'diff-rem' : '';
            return (
              <div key={`${bi}-${li}`} className={`diff-line ${cls}`} style={{ display: 'flex', minHeight: '1.6em' }}>
                <span className="diff-num" style={{ width: '3rem', textAlign: 'right', paddingRight: '0.75rem', color: '#94a3b8', userSelect: 'none', flexShrink: 0, borderRight: '1px solid #e2e8f0', marginRight: '0.5rem' }}>
                  {line !== '' ? lineNum : ''}
                </span>
                <span className="diff-text" style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', flex: 1, paddingLeft: '0.5rem' }}>
                  {line || '\u00A0'}
                </span>
              </div>
            );
          })
        )}
      </div>
    );
  };

  return (
    <div className="card p-0 overflow-hidden">
      <div className="d-flex border-bottom" style={{ fontSize: '0.75rem', fontWeight: 600 }}>
        <div className="p-2 text-center flex-fill" style={{ background: '#fef2f2', color: '#991b1b', borderRight: '1px solid #e2e8f0' }}>{oldLabel}</div>
        <div className="p-2 text-center flex-fill" style={{ background: '#f0fdf4', color: '#166534' }}>{newLabel}</div>
      </div>
      <div ref={containerRef} className="d-flex" style={{ minHeight: 0 }}>
        <div className="flex-fill" style={{ width: '50%', borderRight: '1px solid #e2e8f0' }}>
          {renderSide(leftLines, leftRef, 'left')}
        </div>
        <div className="flex-fill" style={{ width: '50%' }}>
          {renderSide(rightLines, rightRef, 'right')}
        </div>
      </div>
      {leftLines.length === 0 && (
        <div className="p-4 text-center text-muted">No differences</div>
      )}
    </div>
  );
}
