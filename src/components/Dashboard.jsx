import React from 'react';
import { PlusCircle, AlertCircle, Trash2, RefreshCw, FileText, CheckSquare } from 'lucide-react';

export default function Dashboard({ 
  summary, 
  reviewedCount, 
  totalChangedCount,
  activeFilter = null,
  onFilterChange
}) {
  const { addedCount, deletedCount, modifiedCount, unchangedCount, renamedCount, totalCount } = summary;

  const reviewPercent = totalChangedCount > 0 
    ? Math.round((reviewedCount / totalChangedCount) * 100) 
    : 0;

  const handleCardClick = (status) => {
    if (!onFilterChange) return;
    if (activeFilter === status) {
      onFilterChange(null); // Toggle off if clicked again
    } else {
      onFilterChange(status);
    }
  };

  return (
    <div className="dashboard-container glass-panel">
      <div className="dashboard-header">
        <h2 className="dashboard-title">비교 요약 대시보드</h2>
        {totalChangedCount > 0 && (
          <div className="review-progress-summary">
            <span className="review-label">검토 완료율:</span>
            <span className="review-value">{reviewedCount} / {totalChangedCount}개 ({reviewPercent}%)</span>
          </div>
        )}
      </div>

      {/* Progress Bar */}
      {totalChangedCount > 0 && (
        <div className="progress-bar-container">
          <div 
            className="progress-bar-fill" 
            style={{ width: `${reviewPercent}%` }}
          />
        </div>
      )}

      <div className="stats-grid">
        {/* Added Card */}
        <div 
          className={`stat-card added interactive ${activeFilter === 'added' ? 'active' : ''}`}
          onClick={() => handleCardClick('added')}
          title="추가된 파일만 보기"
        >
          <div className="stat-icon-wrapper">
            <PlusCircle size={20} />
          </div>
          <div className="stat-info">
            <span className="stat-num">{addedCount}</span>
            <span className="stat-label">추가됨</span>
          </div>
        </div>

        {/* Modified Card */}
        <div 
          className={`stat-card modified interactive ${activeFilter === 'modified' ? 'active' : ''}`}
          onClick={() => handleCardClick('modified')}
          title="수정된 파일만 보기"
        >
          <div className="stat-icon-wrapper">
            <AlertCircle size={20} />
          </div>
          <div className="stat-info">
            <span className="stat-num">{modifiedCount}</span>
            <span className="stat-label">수정됨</span>
          </div>
        </div>

        {/* Deleted Card */}
        <div 
          className={`stat-card deleted interactive ${activeFilter === 'deleted' ? 'active' : ''}`}
          onClick={() => handleCardClick('deleted')}
          title="삭제된 파일만 보기"
        >
          <div className="stat-icon-wrapper">
            <Trash2 size={20} />
          </div>
          <div className="stat-info">
            <span className="stat-num">{deletedCount}</span>
            <span className="stat-label">삭제됨</span>
          </div>
        </div>

        {/* Renamed Card */}
        <div 
          className={`stat-card renamed interactive ${activeFilter === 'renamed' ? 'active' : ''}`}
          onClick={() => handleCardClick('renamed')}
          title="이름 변경/이동된 파일만 보기"
        >
          <div className="stat-icon-wrapper">
            <RefreshCw size={20} />
          </div>
          <div className="stat-info">
            <span className="stat-num">{renamedCount}</span>
            <span className="stat-label">이름 변경/이동</span>
          </div>
        </div>

        {/* Unchanged Card */}
        <div 
          className={`stat-card unchanged interactive ${activeFilter === 'unchanged' ? 'active' : ''}`}
          onClick={() => handleCardClick('unchanged')}
          title="변경 없는 파일만 보기"
        >
          <div className="stat-icon-wrapper">
            <FileText size={20} />
          </div>
          <div className="stat-info">
            <span className="stat-num">{unchangedCount}</span>
            <span className="stat-label">변경 없음</span>
          </div>
        </div>

        {/* Total Card */}
        <div 
          className={`stat-card total interactive ${activeFilter === 'total' ? 'active' : ''}`}
          onClick={() => handleCardClick('total')}
          title="전체 파일 보기 (필터 해제)"
        >
          <div className="stat-icon-wrapper">
            <CheckSquare size={20} />
          </div>
          <div className="stat-info">
            <span className="stat-num">{totalCount}</span>
            <span className="stat-label">전체 파일 수</span>
          </div>
        </div>
      </div>

      <style jsx="true">{`
        .dashboard-container {
          padding: 18px;
          display: flex;
          flex-direction: column;
          gap: 14px;
          width: 100%;
        }

        .dashboard-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .dashboard-title {
          font-size: 1.15rem;
          color: var(--text-primary);
        }

        .review-progress-summary {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 0.85rem;
        }

        .review-label {
          color: var(--text-secondary);
        }

        .review-value {
          font-weight: 600;
          color: var(--color-primary);
        }

        .progress-bar-container {
          width: 100%;
          height: 6px;
          background: rgba(255, 255, 255, 0.05);
          border-radius: 3px;
          overflow: hidden;
          margin-top: -4px;
        }

        .progress-bar-fill {
          height: 100%;
          background: linear-gradient(90deg, var(--color-primary), #34d399);
          border-radius: 3px;
          transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(6, 1fr);
          gap: 12px;
        }

        .stat-card {
          background: rgba(255, 255, 255, 0.02);
          border: 1px solid rgba(255, 255, 255, 0.04);
          border-radius: var(--radius-sm);
          padding: 10px;
          display: flex;
          align-items: center;
          gap: 10px;
          transition: all var(--transition-fast);
        }

        .stat-card.interactive {
          cursor: pointer;
        }

        .stat-card.interactive:hover {
          background: rgba(255, 255, 255, 0.05);
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }

        .stat-card.interactive.active {
          background: rgba(255, 255, 255, 0.07);
          border: 1px solid currentColor;
          border-left-width: 3px;
        }

        .stat-card.added.active {
          border-color: var(--color-added) !important;
          box-shadow: 0 0 12px rgba(16, 185, 129, 0.2);
        }

        .stat-card.modified.active {
          border-color: var(--color-modified) !important;
          box-shadow: 0 0 12px rgba(245, 158, 11, 0.2);
        }

        .stat-card.deleted.active {
          border-color: var(--color-deleted) !important;
          box-shadow: 0 0 12px rgba(239, 68, 68, 0.2);
        }

        .stat-card.renamed.active {
          border-color: var(--color-renamed) !important;
          box-shadow: 0 0 12px rgba(139, 92, 246, 0.2);
        }

        .stat-card.unchanged.active {
          border-color: var(--color-unchanged) !important;
          box-shadow: 0 0 12px rgba(156, 163, 175, 0.2);
        }

        .stat-card.total.active {
          border-color: var(--color-primary) !important;
          box-shadow: 0 0 12px rgba(99, 102, 241, 0.2);
        }

        .stat-icon-wrapper {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          border-radius: 6px;
          background: rgba(255, 255, 255, 0.03);
          color: var(--text-secondary);
        }

        .stat-info {
          display: flex;
          flex-direction: column;
        }

        .stat-num {
          font-size: 1.15rem;
          font-weight: 700;
          line-height: 1.2;
          font-family: var(--font-title);
          color: var(--text-primary);
        }

        .stat-label {
          font-size: 0.72rem;
          color: var(--text-muted);
          white-space: nowrap;
        }

        /* Card color modifiers based on status */
        .stat-card.added {
          border-left: 3px solid var(--color-added);
        }
        .stat-card.added .stat-icon-wrapper {
          color: var(--color-added);
          background: var(--bg-added);
        }

        .stat-card.modified {
          border-left: 3px solid var(--color-modified);
        }
        .stat-card.modified .stat-icon-wrapper {
          color: var(--color-modified);
          background: var(--bg-modified);
        }

        .stat-card.deleted {
          border-left: 3px solid var(--color-deleted);
        }
        .stat-card.deleted .stat-icon-wrapper {
          color: var(--color-deleted);
          background: var(--bg-deleted);
        }

        .stat-card.renamed {
          border-left: 3px solid var(--color-renamed);
        }
        .stat-card.renamed .stat-icon-wrapper {
          color: var(--color-renamed);
          background: var(--bg-renamed);
        }

        .stat-card.unchanged {
          border-left: 3px solid var(--color-unchanged);
        }

        .stat-card.total {
          border-left: 3px solid var(--color-primary);
        }
        .stat-card.total .stat-icon-wrapper {
          color: var(--color-primary);
          background: var(--bg-renamed);
        }

        /* Responsive stats layout */
        @media (max-width: 1024px) {
          .stats-grid {
            grid-template-columns: repeat(3, 1fr);
          }
        }
      `}</style>
    </div>
  );
}
