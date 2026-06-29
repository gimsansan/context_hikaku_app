import React, { useState, useMemo, useEffect } from 'react';
import { Columns, List, Search, ChevronUp, ChevronDown, Check, Info } from 'lucide-react';
import { diffLines, diffChars } from '../utils/diffHelper';

export default function DiffViewer({ selectedFile, isReviewed, onToggleReviewed }) {
  const [viewMode, setViewMode] = useState('split'); // 'split' (Side-by-Side) or 'unified' (Unified)
  const [diffSearchQuery, setDiffSearchQuery] = useState('');
  const [currentMatchIndex, setCurrentMatchIndex] = useState(-1);

  // Reset search when file changes
  useEffect(() => {
    setDiffSearchQuery('');
    setCurrentMatchIndex(-1);
  }, [selectedFile]);

  // Compute line-by-line diff and pre-process for character edits on modifications
  const diffData = useMemo(() => {
    if (!selectedFile) return [];
    if (selectedFile.isBinary || selectedFile.isLargeGen) return [];

    const linesA = selectedFile.contentA ? selectedFile.contentA.split('\n') : [];
    const linesB = selectedFile.contentB ? selectedFile.contentB.split('\n') : [];

    const rawDiff = diffLines(linesA, linesB);

    // Group adjacent 'removed' and 'added' lines to compute character-level diffs
    const processed = [];
    for (let i = 0; i < rawDiff.length; i++) {
      const current = rawDiff[i];
      const next = rawDiff[i + 1];

      if (current.type === 'removed' && next && next.type === 'added') {
        const charDiff = diffChars(current.value, next.value);
        
        processed.push({
          ...current,
          charEdits: charDiff.filter(c => c.type !== 'added')
        });
        processed.push({
          ...next,
          charEdits: charDiff.filter(c => c.type !== 'removed')
        });
        i++; // skip next line since it was paired
      } else {
        processed.push(current);
      }
    }

    return processed;
  }, [selectedFile]);

  // Search matches within the diff
  const searchMatches = useMemo(() => {
    if (!diffSearchQuery || diffData.length === 0) return [];
    
    const matches = [];
    diffData.forEach((line, index) => {
      if (line.value.toLowerCase().includes(diffSearchQuery.toLowerCase())) {
        matches.push(index);
      }
    });
    return matches;
  }, [diffSearchQuery, diffData]);

  // Handle search navigation
  const handlePrevMatch = () => {
    if (searchMatches.length === 0) return;
    setCurrentMatchIndex(prev => 
      prev <= 0 ? searchMatches.length - 1 : prev - 1
    );
  };

  const handleNextMatch = () => {
    if (searchMatches.length === 0) return;
    setCurrentMatchIndex(prev => 
      prev === -1 || prev >= searchMatches.length - 1 ? 0 : prev + 1
    );
  };

  // Scroll to search match line
  useEffect(() => {
    if (currentMatchIndex >= 0 && searchMatches[currentMatchIndex] !== undefined) {
      const matchLineIdx = searchMatches[currentMatchIndex];
      const element = document.getElementById(`diff-line-${matchLineIdx}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [currentMatchIndex, searchMatches]);

  if (!selectedFile) {
    return (
      <div className="diff-empty-state glass-panel">
        <Info size={40} className="info-icon" />
        <h3>비교할 파일을 선택하세요</h3>
        <p>좌측 파일 트리에서 파일 이름을 클릭하면 두 폴더 간의 상세 코드 차이점을 볼 수 있습니다.</p>
      </div>
    );
  }

  // Helper to render line text with character-level highlights or search keyword highlights
  const renderLineContent = (line, lineIdx) => {
    const isSearchMatch = searchMatches.includes(lineIdx);
    const isCurrentMatch = currentMatchIndex >= 0 && searchMatches[currentMatchIndex] === lineIdx;
    
    let lineClass = '';
    if (isCurrentMatch) lineClass = 'search-match-current';
    else if (isSearchMatch) lineClass = 'search-match';

    // If we have character-level edits, render them
    if (line.charEdits && line.charEdits.length > 0) {
      return (
        <span className={lineClass}>
          {line.charEdits.map((chunk, idx) => {
            let chunkClass = '';
            if (chunk.type === 'added') chunkClass = 'char-added';
            if (chunk.type === 'removed') chunkClass = 'char-removed';
            
            return (
              <span key={idx} className={chunkClass}>
                {chunk.value}
              </span>
            );
          })}
        </span>
      );
    }

    // Default: render full line value
    return <span className={lineClass}>{line.value || ' '}</span>;
  };

  // Render binary or large generated file summary
  if (selectedFile.isBinary || selectedFile.isLargeGen) {
    const isDeleted = selectedFile.status === 'deleted';
    const isAdded = selectedFile.status === 'added';
    const isRenamed = selectedFile.status === 'renamed';
    
    const formatSize = (bytes) => {
      if (bytes === undefined || bytes === null) return 'N/A';
      if (bytes < 1024) return `${bytes} B`;
      if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
      return `${(bytes / 1048576).toFixed(1)} MB`;
    };

    return (
      <div className="diff-viewer-container glass-panel">
        <div className="diff-header">
          <div className="diff-title-area">
            <h3>{selectedFile.relativePath}</h3>
            {isRenamed && <span className="badge badge-renamed">이름 변경 / 이동됨</span>}
            {!isRenamed && isAdded && <span className="badge badge-added">추가됨</span>}
            {!isRenamed && isDeleted && <span className="badge badge-deleted">삭제됨</span>}
            {!isRenamed && !isAdded && !isDeleted && <span className="badge badge-modified">수정됨</span>}
          </div>
          <button 
            className={`btn-secondary btn-sm ${isReviewed ? 'btn-reviewed-active' : ''}`}
            onClick={() => onToggleReviewed(selectedFile.relativePath)}
          >
            <Check size={14} /> {isReviewed ? '검토 완료됨' : '검토 완료 표시'}
          </button>
        </div>

        <div className="binary-comparison-body">
          <div className="warning-panel">
            <Info size={28} className="warn-icon" />
            <div>
              <h4>
                {selectedFile.isBinary 
                  ? '바이너리 파일 비교 요약' 
                  : '대용량 자동 생성 파일 비교 요약'}
              </h4>
              <p>
                {selectedFile.isBinary 
                  ? '이미지, 압축 파일 등 바이너리 파일은 텍스트 변경 사항 비교를 지원하지 않습니다.' 
                  : 'package-lock.json 등 대형 생성 파일은 성능 저하 방지를 위해 요약 메타데이터만 표시합니다.'}
              </p>
            </div>
          </div>

          <div className="meta-comparison-grid">
            <div className="meta-col">
              <h4>원본 폴더 (A)</h4>
              <div className="meta-card">
                {isAdded ? (
                  <p className="no-file-msg">파일 없음 (새로 추가됨)</p>
                ) : (
                  <>
                    <p><strong>파일명:</strong> {selectedFile.from ? selectedFile.from.split('/').pop() : selectedFile.relativePath.split('/').pop()}</p>
                    <p><strong>크기:</strong> {formatSize(selectedFile.sizeA)}</p>
                  </>
                )}
              </div>
            </div>

            <div className="meta-col">
              <h4>비교 대상 폴더 (B)</h4>
              <div className="meta-card">
                {isDeleted ? (
                  <p className="no-file-msg">파일 없음 (삭제됨)</p>
                ) : (
                  <>
                    <p><strong>파일명:</strong> {selectedFile.relativePath.split('/').pop()}</p>
                    <p><strong>크기:</strong> {formatSize(selectedFile.sizeB || selectedFile.fileInfo?.size)}</p>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        <style jsx="true">{`
          .binary-comparison-body {
            padding: 24px;
            display: flex;
            flex-direction: column;
            gap: 20px;
            flex: 1;
            overflow-y: auto;
          }
          .warning-panel {
            display: flex;
            gap: 12px;
            background: rgba(99, 102, 241, 0.05);
            border: 1px solid rgba(99, 102, 241, 0.15);
            padding: 16px;
            border-radius: var(--radius-sm);
          }
          .warn-icon {
            color: var(--color-primary);
            flex-shrink: 0;
          }
          .warning-panel h4 {
            color: var(--text-primary);
            margin-bottom: 4px;
          }
          .warning-panel p {
            font-size: 0.82rem;
            color: var(--text-secondary);
          }
          .meta-comparison-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
          }
          .meta-col h4 {
            font-size: 0.85rem;
            color: var(--text-secondary);
            margin-bottom: 8px;
            text-transform: uppercase;
          }
          .meta-card {
            background: rgba(255, 255, 255, 0.02);
            border: 1px solid var(--border-color);
            border-radius: var(--radius-sm);
            padding: 16px;
            display: flex;
            flex-direction: column;
            gap: 10px;
            font-size: 0.88rem;
          }
          .no-file-msg {
            color: var(--text-muted);
            font-style: italic;
          }
        `}</style>
      </div>
    );
  }

  // Unified mode representation
  const renderUnifiedView = () => {
    return (
      <div className="diff-view-area unified-view">
        <div className="diff-lines-wrapper">
          {diffData.map((line, idx) => {
            const isAdded = line.type === 'added';
            const isRemoved = line.type === 'removed';
            
            let lineClass = 'diff-line';
            let marker = ' ';
            
            if (isAdded) {
              lineClass += ' line-added';
              marker = '+';
            } else if (isRemoved) {
              lineClass += ' line-removed';
              marker = '-';
            }

            return (
              <div key={idx} id={`diff-line-${idx}`} className={lineClass}>
                <div className="line-num-col original-num">{line.line1 || ''}</div>
                <div className="line-num-col compared-num">{line.line2 || ''}</div>
                <div className="line-marker">{marker}</div>
                <pre className="line-code-content">
                  {renderLineContent(line, idx)}
                </pre>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // Split (Side-by-Side) mode representation
  const renderSplitView = () => {
    // Generate left side (A) and right side (B) lines separately, aligning matching lines
    const leftLines = [];
    const rightLines = [];
    
    // We iterate through the unified diffData to reconstruct paired sides
    for (let i = 0; i < diffData.length; i++) {
      const current = diffData[i];
      const next = diffData[i + 1];

      if (current.type === 'removed' && next && next.type === 'added') {
        // Paired line modification: left side gets current (removed), right side gets next (added)
        leftLines.push({ ...current, index: i });
        rightLines.push({ ...next, index: i + 1 });
        i++;
      } else if (current.type === 'removed') {
        // Only removed: left side gets current, right side gets empty placeholder
        leftLines.push({ ...current, index: i });
        rightLines.push({ type: 'empty', index: i });
      } else if (current.type === 'added') {
        // Only added: left side gets empty placeholder, right side gets current
        leftLines.push({ type: 'empty', index: i });
        rightLines.push({ ...current, index: i });
      } else {
        // Normal: both sides get current
        leftLines.push({ ...current, index: i });
        rightLines.push({ ...current, index: i });
      }
    }

    return (
      <div className="diff-view-area split-view">
        {/* Left Panel - Original (A) */}
        <div className="split-panel original-panel">
          <div className="split-panel-header">원본 폴더 (A)</div>
          <div className="diff-lines-wrapper">
            {leftLines.map((line, idx) => {
              const isEmpty = line.type === 'empty';
              const isRemoved = line.type === 'removed';
              let lineClass = 'diff-line';
              if (isEmpty) lineClass += ' line-placeholder';
              else if (isRemoved) lineClass += ' line-removed';

              return (
                <div key={idx} id={`diff-line-left-${line.index}`} className={lineClass}>
                  <div className="line-num-col">{!isEmpty ? line.line1 : ''}</div>
                  <pre className="line-code-content">
                    {!isEmpty ? renderLineContent(line, line.index) : ''}
                  </pre>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Panel - Compared (B) */}
        <div className="split-panel compared-panel">
          <div className="split-panel-header">비교 대상 폴더 (B)</div>
          <div className="diff-lines-wrapper">
            {rightLines.map((line, idx) => {
              const isEmpty = line.type === 'empty';
              const isAdded = line.type === 'added';
              let lineClass = 'diff-line';
              if (isEmpty) lineClass += ' line-placeholder';
              else if (isAdded) lineClass += ' line-added';

              return (
                <div key={idx} id={`diff-line-${line.index}`} className={lineClass}>
                  <div className="line-num-col">{!isEmpty ? line.line2 : ''}</div>
                  <pre className="line-code-content">
                    {!isEmpty ? renderLineContent(line, line.index) : ''}
                  </pre>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="diff-viewer-container glass-panel animate-fade-in">
      {/* Diff Header */}
      <div className="diff-header">
        <div className="diff-title-area">
          <h3 className="file-path-title">{selectedFile.relativePath}</h3>
          {selectedFile.status === 'renamed' && (
            <span className="badge badge-renamed">이동됨 (from: {selectedFile.from})</span>
          )}
          {selectedFile.status === 'added' && <span className="badge badge-added">추가됨</span>}
          {selectedFile.status === 'deleted' && <span className="badge badge-deleted">삭제됨</span>}
          {selectedFile.status === 'modified' && <span className="badge badge-modified">수정됨</span>}
        </div>

        {/* Control group */}
        <div className="diff-controls">
          {/* View Toggles */}
          <div className="toggle-group">
            <button 
              className={`btn-toggle-view ${viewMode === 'split' ? 'active' : ''}`}
              onClick={() => setViewMode('split')}
              title="좌우 분할 뷰"
            >
              <Columns size={15} />
              <span>분할 뷰</span>
            </button>
            <button 
              className={`btn-toggle-view ${viewMode === 'unified' ? 'active' : ''}`}
              onClick={() => setViewMode('unified')}
              title="통합 인라인 뷰"
            >
              <List size={15} />
              <span>통합 뷰</span>
            </button>
          </div>

          {/* Search inside diff */}
          <div className="diff-search-input">
            <Search size={14} className="search-icon" />
            <input
              type="text"
              placeholder="코드 검색..."
              value={diffSearchQuery}
              onChange={(e) => setDiffSearchQuery(e.target.value)}
            />
            {searchMatches.length > 0 && (
              <div className="search-nav-controls">
                <span className="search-count">
                  {currentMatchIndex + 1}/{searchMatches.length}
                </span>
                <button onClick={handlePrevMatch} title="이전 일치 항목"><ChevronUp size={14} /></button>
                <button onClick={handleNextMatch} title="다음 일치 항목"><ChevronDown size={14} /></button>
              </div>
            )}
          </div>

          {/* Review check Toggle */}
          <button 
            className={`btn-secondary btn-sm btn-reviewed ${isReviewed ? 'btn-reviewed-active' : ''}`}
            onClick={() => onToggleReviewed(selectedFile.relativePath)}
          >
            <Check size={14} /> {isReviewed ? '검토 완료됨' : '검토 완료 표시'}
          </button>
        </div>
      </div>

      {/* Code diff container */}
      <div className="diff-body">
        {viewMode === 'split' ? renderSplitView() : renderUnifiedView()}
      </div>

      <style jsx="true">{`
        .diff-empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100%;
          text-align: center;
          padding: 40px;
          color: var(--text-secondary);
          gap: 12px;
        }

        .diff-empty-state .info-icon {
          color: var(--color-primary);
          opacity: 0.7;
          margin-bottom: 8px;
        }

        .diff-empty-state h3 {
          font-size: 1.25rem;
          color: var(--text-primary);
        }

        .diff-empty-state p {
          font-size: 0.88rem;
          color: var(--text-muted);
          max-width: 420px;
        }

        .diff-viewer-container {
          display: flex;
          flex-direction: column;
          height: 100%;
          overflow: hidden;
        }

        .diff-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 18px;
          border-bottom: 1px solid var(--border-color);
          background: rgba(8, 12, 20, 0.4);
          gap: 16px;
          flex-shrink: 0;
        }

        .diff-title-area {
          display: flex;
          align-items: center;
          gap: 10px;
          overflow: hidden;
        }

        .file-path-title {
          font-size: 1rem;
          color: var(--text-primary);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .diff-controls {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-shrink: 0;
        }

        .toggle-group {
          display: flex;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-sm);
          padding: 2px;
        }

        .btn-toggle-view {
          background: transparent;
          border: none;
          color: var(--text-secondary);
          padding: 6px 12px;
          font-size: 0.78rem;
          display: flex;
          align-items: center;
          gap: 6px;
          border-radius: 4px;
          cursor: pointer;
          transition: all var(--transition-fast);
        }

        .btn-toggle-view.active {
          background: var(--color-primary);
          color: #fff;
        }

        .diff-search-input {
          display: flex;
          align-items: center;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-sm);
          padding: 0 8px;
          height: 30px;
          width: 180px;
          transition: width 0.2s;
        }

        .diff-search-input:focus-within {
          width: 220px;
          border-color: var(--color-primary);
        }

        .diff-search-input .search-icon {
          color: var(--text-muted);
          margin-right: 6px;
        }

        .diff-search-input input {
          background: transparent;
          border: none;
          color: var(--text-primary);
          outline: none;
          font-family: var(--font-sans);
          font-size: 0.78rem;
          width: 100%;
        }

        .search-nav-controls {
          display: flex;
          align-items: center;
          gap: 2px;
          margin-left: 4px;
        }

        .search-count {
          font-size: 0.68rem;
          color: var(--text-muted);
          margin-right: 4px;
          white-space: nowrap;
        }

        .search-nav-controls button {
          background: transparent;
          border: none;
          color: var(--text-secondary);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 2px;
          border-radius: 2px;
        }

        .search-nav-controls button:hover {
          background: rgba(255, 255, 255, 0.08);
          color: var(--text-primary);
        }

        .btn-reviewed {
          font-size: 0.8rem;
          padding: 6px 12px;
          height: 30px;
          gap: 6px;
        }

        .btn-reviewed-active {
          background: rgba(16, 185, 129, 0.1) !important;
          color: var(--color-added) !important;
          border-color: rgba(16, 185, 129, 0.4) !important;
        }

        .diff-body {
          flex: 1;
          overflow: hidden;
          background: rgba(8, 11, 18, 0.5);
          position: relative;
        }

        .diff-view-area {
          height: 100%;
          overflow-y: auto;
          font-family: var(--font-mono);
          font-size: 0.8rem;
        }

        .diff-lines-wrapper {
          display: table;
          width: 100%;
          table-layout: fixed;
          padding: 8px 0;
        }

        .diff-line {
          display: table-row;
          line-height: 1.5;
          width: 100%;
        }

        .diff-line:hover {
          background: rgba(255, 255, 255, 0.02);
        }

        .line-num-col {
          display: table-cell;
          width: 44px;
          color: var(--text-muted);
          text-align: right;
          padding-right: 12px;
          user-select: none;
          border-right: 1px solid rgba(255, 255, 255, 0.03);
          font-size: 0.72rem;
          vertical-align: top;
        }

        .line-marker {
          display: table-cell;
          width: 20px;
          color: var(--text-muted);
          text-align: center;
          user-select: none;
          vertical-align: top;
        }

        .line-code-content {
          display: table-cell;
          padding-left: 12px;
          white-space: pre-wrap;
          word-break: break-all;
          color: rgba(255, 255, 255, 0.85);
          font-family: var(--font-mono);
          vertical-align: top;
        }

        /* Status backgrounds and colors */
        .line-added {
          background-color: var(--bg-added-line);
        }
        .line-added .line-num-col, .line-added .line-marker {
          color: rgba(16, 185, 129, 0.5);
        }
        .line-added .line-code-content {
          color: #a7f3d0;
        }

        .line-removed {
          background-color: var(--bg-deleted-line);
        }
        .line-removed .line-num-col, .line-removed .line-marker {
          color: rgba(239, 68, 68, 0.5);
        }
        .line-removed .line-code-content {
          color: #fca5a5;
        }

        .char-added {
          background-color: var(--bg-added-word);
          border-radius: 2px;
          font-weight: 500;
          color: #fff;
        }

        .char-removed {
          background-color: var(--bg-deleted-word);
          border-radius: 2px;
          font-weight: 500;
          color: #fff;
          text-decoration: line-through;
        }

        .search-match {
          background-color: rgba(234, 179, 8, 0.2);
          border-bottom: 2px solid rgba(234, 179, 8, 0.6);
        }

        .search-match-current {
          background-color: rgba(234, 179, 8, 0.45);
          border-bottom: 2px solid #eab308;
          box-shadow: 0 0 10px rgba(234, 179, 8, 0.3);
        }

        /* Split-view styles */
        .split-view {
          display: flex;
          height: 100%;
        }

        .split-panel {
          flex: 1;
          display: flex;
          flex-direction: column;
          height: 100%;
          overflow: hidden;
        }

        .split-panel-header {
          padding: 6px 12px;
          background: rgba(255, 255, 255, 0.02);
          border-bottom: 1px solid var(--border-color);
          color: var(--text-muted);
          font-size: 0.72rem;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          font-family: var(--font-sans);
          font-weight: 500;
        }

        .original-panel {
          border-right: 1px solid var(--border-color);
        }

        .split-panel .diff-lines-wrapper {
          overflow-y: auto;
          flex: 1;
        }

        .split-panel .diff-line {
          display: flex;
        }

        .split-panel .line-num-col {
          flex-shrink: 0;
          border-right: 1px solid rgba(255, 255, 255, 0.03);
          padding-right: 8px;
        }

        .split-panel .line-code-content {
          padding-left: 8px;
          flex: 1;
        }

        .line-placeholder {
          background-color: rgba(255, 255, 255, 0.01);
          height: 22px; /* matches code line height */
        }
      `}</style>
    </div>
  );
}
