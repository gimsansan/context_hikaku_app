import React, { useState, useEffect } from 'react';
import { 
  Folder, FolderOpen, File, ChevronDown, ChevronRight, 
  Search, CheckSquare, Square, EyeOff, Filter, FolderTree, List
} from 'lucide-react';

// Sub-component for individual nodes in the tree
function FileTreeNode({ 
  node, 
  level = 0, 
  selectedPath, 
  onSelectFile, 
  reviewedPaths, 
  onToggleReviewed 
}) {
  const [isOpen, setIsOpen] = useState(true);

  if (!node) return null;

  const paddingLeft = `${level * 12 + 8}px`;

  if (node.isDirectory) {
    // If folder has no visible children (filtered out), don't render it
    if (!node.children || node.children.length === 0) return null;

    return (
      <div className="tree-folder-node">
        <div 
          className="tree-node-row folder-row" 
          style={{ paddingLeft }}
          onClick={() => setIsOpen(!isOpen)}
        >
          <span className="chevron-icon">
            {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </span>
          <span className="folder-icon">
            {isOpen ? <FolderOpen size={16} /> : <Folder size={16} />}
          </span>
          <span className="node-name folder-name">{node.name}</span>
        </div>
        {isOpen && (
          <div className="folder-children">
            {node.children.map((child, index) => (
              <FileTreeNode
                key={`${child.name}-${index}`}
                node={child}
                level={level + 1}
                selectedPath={selectedPath}
                onSelectFile={onSelectFile}
                reviewedPaths={reviewedPaths}
                onToggleReviewed={onToggleReviewed}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  // File rendering
  const isSelected = selectedPath === node.displayPath;
  const isReviewed = reviewedPaths.has(node.displayPath);

  const getStatusColorClass = (status) => {
    switch (status) {
      case 'added': return 'status-added';
      case 'deleted': return 'status-deleted';
      case 'modified': return 'status-modified';
      case 'renamed': return 'status-renamed';
      default: return 'status-unchanged';
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'added': return 'A';
      case 'deleted': return 'D';
      case 'modified': return 'M';
      case 'renamed': return 'R';
      default: return '';
    }
  };

  const handleCheckboxClick = (e) => {
    e.stopPropagation();
    onToggleReviewed(node.displayPath);
  };

  return (
    <div 
      className={`tree-node-row file-row ${isSelected ? 'selected' : ''} ${isReviewed ? 'reviewed' : ''}`}
      style={{ paddingLeft }}
      onClick={() => onSelectFile(node.itemInfo)}
    >
      {/* Review checkbox */}
      <div className="review-checkbox" onClick={handleCheckboxClick}>
        {isReviewed ? (
          <CheckSquare size={14} className="checkbox-icon checked" />
        ) : (
          <Square size={14} className="checkbox-icon unchecked" />
        )}
      </div>

      <span className={`file-icon ${getStatusColorClass(node.status)}`}>
        <File size={15} />
      </span>

      <span className="node-name file-name" title={node.displayPath}>
        {node.name}
        {node.itemInfo.isBinary && <span className="binary-indicator">binary</span>}
      </span>

      {node.status !== 'unchanged' && (
        <span className={`status-badge-dot ${getStatusColorClass(node.status)}`}>
          {getStatusLabel(node.status)}
        </span>
      )}
    </div>
  );
}

export default function FileTree({ 
  treeData, 
  comparison,
  onSelectFile, 
  selectedPath,
  reviewedPaths,
  onToggleReviewed,
  onMarkAllReviewed,
  viewType = 'tree',
  onViewTypeChange,
  activeFilter = null,
  onActiveFilterChange,
  projectMode = 'native'
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    added: true,
    modified: true,
    deleted: true,
    renamed: true,
    unchanged: false // Unchanged hidden by default
  });

  // Dynamic folder categories based on mode
  const getInitialFolderFilters = (mode) => {
    if (mode === 'web') {
      return { pages: true, components: true, hooks: true, context: true, api: true, others: true };
    }
    return { app: true, components: true, screens: true, types: true, others: true };
  };

  const [folderFilters, setFolderFilters] = useState(getInitialFolderFilters(projectMode));

  useEffect(() => {
    setFolderFilters(getInitialFolderFilters(projectMode));
  }, [projectMode]);

  const [showFiltersPanel, setShowFiltersPanel] = useState(false);

  // Checks if a path belongs to one of the major directories
  const getFolderCategory = (path) => {
    const rootDir = path.split('/')[0].toLowerCase();
    const targets = projectMode === 'web'
      ? ['pages', 'components', 'hooks', 'context', 'api']
      : ['app', 'components', 'screens', 'types'];

    if (targets.includes(rootDir)) {
      return rootDir;
    }
    return 'others';
  };

  // Recursively filters the tree based on search and selected statuses
  const filterTree = (nodes) => {
    if (!nodes) return [];

    return nodes
      .map(node => {
        if (node.isDirectory) {
          // Recursively filter children
          const filteredChildren = filterTree(node.children);
          return {
            ...node,
            children: filteredChildren
          };
        } else {
          // For files: match status, search term, and folder categories
          // activeFilter (from dashboard) overrides checkbox filters
          let matchesStatus = false;
          if (activeFilter) {
            if (activeFilter === 'total') {
              matchesStatus = true;
            } else {
              matchesStatus = node.status === activeFilter;
            }
          } else {
            matchesStatus = filters[node.status];
          }

          const matchesSearch = node.displayPath.toLowerCase().includes(searchTerm.toLowerCase());
          
          let matchesFolder = true;
          // Apply folder category filters only when activeFilter is not set
          if (!activeFilter) {
            const folderCat = getFolderCategory(node.displayPath);
            matchesFolder = folderFilters[folderCat];
          }

          if (matchesStatus && matchesSearch && matchesFolder) {
            return node;
          }
          return null;
        }
      })
      .filter(node => node !== null && (!node.isDirectory || node.children.length > 0));
  };

  // Flat list builder & filterer for list view
  const getFilteredFlatList = () => {
    if (!comparison) return [];
    
    const all = [
      ...comparison.added,
      ...comparison.deleted,
      ...comparison.modified,
      ...comparison.unchanged,
      ...comparison.renamed
    ];

    const mapped = all.map(item => {
      const displayPath = item.status === 'renamed' ? item.to : item.relativePath;
      const name = displayPath.split('/').pop();
      return {
        name,
        displayPath,
        relativePath: item.relativePath,
        status: item.status,
        itemInfo: item
      };
    });

    return mapped.filter(node => {
      // 1. Search term match
      const matchesSearch = node.displayPath.toLowerCase().includes(searchTerm.toLowerCase());
      if (!matchesSearch) return false;

      // 2. Status match (ActiveFilter overrides checkbox filters)
      let matchesStatus = false;
      if (activeFilter) {
        if (activeFilter === 'total') {
          matchesStatus = true;
        } else {
          matchesStatus = node.status === activeFilter;
        }
      } else {
        matchesStatus = filters[node.status];
      }
      if (!matchesStatus) return false;

      // 3. Folder category match (only when activeFilter is not set)
      if (!activeFilter) {
        const folderCat = getFolderCategory(node.displayPath);
        const matchesFolder = folderFilters[folderCat];
        if (!matchesFolder) return false;
      }

      return true;
    }).sort((a, b) => a.displayPath.localeCompare(b.displayPath));
  };

  const filteredTree = filterTree(treeData);
  const filteredFlatList = getFilteredFlatList();

  const toggleFilter = (type) => {
    setFilters(prev => ({ ...prev, [type]: !prev[type] }));
  };

  const toggleFolderFilter = (cat) => {
    setFolderFilters(prev => ({ ...prev, [cat]: !prev[cat] }));
  };

  const getStatusDisplayName = (status) => {
    switch (status) {
      case 'added': return '추가됨';
      case 'modified': return '수정됨';
      case 'deleted': return '삭제됨';
      case 'renamed': return '이름 변경/이동';
      case 'unchanged': return '변경 없음';
      case 'total': return '전체 파일';
      default: return '';
    }
  };

  return (
    <div className="file-tree-container glass-panel">
      {/* Search Bar & View Mode Toggle */}
      <div className="search-bar">
        <Search size={16} className="search-icon" />
        <input
          type="text"
          placeholder="파일명 또는 경로 검색..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        
        {/* View Type Toggle */}
        <div className="view-mode-toggle">
          <button 
            className={`btn-toggle-icon ${viewType === 'tree' ? 'active' : ''}`}
            onClick={() => onViewTypeChange && onViewTypeChange('tree')}
            title="폴더 트리 구조 보기"
          >
            <FolderTree size={14} />
          </button>
          <button 
            className={`btn-toggle-icon ${viewType === 'list' ? 'active' : ''}`}
            onClick={() => onViewTypeChange && onViewTypeChange('list')}
            title="단순 일렬 목록 보기"
          >
            <List size={14} />
          </button>
        </div>

        <button 
          className={`btn-icon-toggle ${showFiltersPanel ? 'active' : ''}`}
          onClick={() => setShowFiltersPanel(!showFiltersPanel)}
          title="상세 필터 설정"
        >
          <Filter size={15} />
        </button>
      </div>

      {/* Active Filter Status Badge */}
      {activeFilter && (
        <div className="active-filter-badge-bar animate-fade-in">
          <span className="badge-label">
            필터 활성화: <strong className={`filter-text-color ${activeFilter}`}>{getStatusDisplayName(activeFilter)}</strong>
          </span>
          <button className="btn-clear-filter" onClick={() => onActiveFilterChange && onActiveFilterChange(null)}>
            필터 해제
          </button>
        </div>
      )}

      {/* Filter Panel (Collapsible) */}
      {showFiltersPanel && (
        <div className="filters-panel animate-fade-in">
          <div className="filter-group">
            <h4>파일 상태 필터</h4>
            <div className="filter-options">
              <label className="filter-checkbox-label">
                <input 
                  type="checkbox" 
                  checked={filters.added} 
                  onChange={() => toggleFilter('added')} 
                />
                <span className="badge-dot added"></span> 추가됨
              </label>
              <label className="filter-checkbox-label">
                <input 
                  type="checkbox" 
                  checked={filters.modified} 
                  onChange={() => toggleFilter('modified')} 
                />
                <span className="badge-dot modified"></span> 수정됨
              </label>
              <label className="filter-checkbox-label">
                <input 
                  type="checkbox" 
                  checked={filters.deleted} 
                  onChange={() => toggleFilter('deleted')} 
                />
                <span className="badge-dot deleted"></span> 삭제됨
              </label>
              <label className="filter-checkbox-label">
                <input 
                  type="checkbox" 
                  checked={filters.renamed} 
                  onChange={() => toggleFilter('renamed')} 
                />
                <span className="badge-dot renamed"></span> 이동됨
              </label>
              <label className="filter-checkbox-label">
                <input 
                  type="checkbox" 
                  checked={filters.unchanged} 
                  onChange={() => toggleFilter('unchanged')} 
                />
                <span className="badge-dot unchanged"></span> 변경 없음
              </label>
            </div>
          </div>

          <div className="filter-group">
            <h4>핵심 폴더 필터</h4>
            <div className="filter-options folder-options">
              {(projectMode === 'web' 
                ? ['pages', 'components', 'hooks', 'context', 'api', 'others']
                : ['app', 'components', 'screens', 'types', 'others']
              ).map(cat => (
                <label key={cat} className="filter-checkbox-label capitalize">
                  <input 
                    type="checkbox" 
                    checked={folderFilters[cat] || false} 
                    onChange={() => toggleFolderFilter(cat)} 
                  />
                  {cat === 'others' ? '기타 (루트 포함)' : cat}
                </label>
              ))}
            </div>
          </div>
          
          <div className="filter-actions">
            <button className="btn-secondary btn-sm" onClick={onMarkAllReviewed}>
              전체 리뷰 완료로 표시
            </button>
          </div>
        </div>
      )}

      {/* Tree list / List list */}
      <div className="tree-list-scroll">
        {viewType === 'tree' ? (
          filteredTree.length > 0 ? (
            filteredTree.map((child, index) => (
              <FileTreeNode
                key={`${child.name}-${index}`}
                node={child}
                selectedPath={selectedPath}
                onSelectFile={onSelectFile}
                reviewedPaths={reviewedPaths}
                onToggleReviewed={onToggleReviewed}
              />
            ))
          ) : (
            <div className="empty-tree-message">
              <EyeOff size={28} />
              <p>필터링된 결과에 일치하는 파일이 없습니다.</p>
            </div>
          )
        ) : (
          filteredFlatList.length > 0 ? (
            filteredFlatList.map((node, index) => {
              const isSelected = selectedPath === node.displayPath;
              const isReviewed = reviewedPaths.has(node.displayPath);
              const getStatusColorClass = (status) => {
                switch (status) {
                  case 'added': return 'status-added';
                  case 'deleted': return 'status-deleted';
                  case 'modified': return 'status-modified';
                  case 'renamed': return 'status-renamed';
                  default: return 'status-unchanged';
                }
              };
              const getStatusLabel = (status) => {
                switch (status) {
                  case 'added': return 'A';
                  case 'deleted': return 'D';
                  case 'modified': return 'M';
                  case 'renamed': return 'R';
                  default: return '';
                }
              };
              return (
                <div 
                  key={`${node.displayPath}-${index}`}
                  className={`tree-node-row file-row flat-list-row ${isSelected ? 'selected' : ''} ${isReviewed ? 'reviewed' : ''}`}
                  onClick={() => onSelectFile(node.itemInfo)}
                  style={{ paddingLeft: '8px' }}
                >
                  <div className="review-checkbox" onClick={(e) => { e.stopPropagation(); onToggleReviewed(node.displayPath); }}>
                    {isReviewed ? (
                      <CheckSquare size={14} className="checkbox-icon checked" />
                    ) : (
                      <Square size={14} className="checkbox-icon unchecked" />
                    )}
                  </div>
                  <span className={`file-icon ${getStatusColorClass(node.status)}`}>
                    <File size={15} />
                  </span>
                  <div className="flat-file-info">
                    <span className="node-name file-name" title={node.displayPath}>
                      {node.name}
                      {node.itemInfo.isBinary && <span className="binary-indicator">binary</span>}
                    </span>
                    <span className="flat-file-path">{node.displayPath.substring(0, node.displayPath.lastIndexOf('/')) || '루트'}</span>
                  </div>
                  {node.status !== 'unchanged' && (
                    <span className={`status-badge-dot ${getStatusColorClass(node.status)}`}>
                      {getStatusLabel(node.status)}
                    </span>
                  )}
                </div>
              );
            })
          ) : (
            <div className="empty-tree-message">
              <EyeOff size={28} />
              <p>필터링된 결과에 일치하는 파일이 없습니다.</p>
            </div>
          )
        )}
      </div>

      <style jsx="true">{`
        .file-tree-container {
          display: flex;
          flex-direction: column;
          height: 100%;
          overflow: hidden;
          padding: 12px;
          gap: 10px;
        }

        .search-bar {
          display: flex;
          align-items: center;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-sm);
          padding: 0 10px;
          height: 38px;
        }

        .search-icon {
          color: var(--text-muted);
          margin-right: 8px;
        }

        .search-bar input {
          flex: 1;
          background: transparent;
          border: none;
          color: var(--text-primary);
          font-family: var(--font-sans);
          font-size: 0.88rem;
          outline: none;
        }

        .search-bar input::placeholder {
          color: var(--text-muted);
        }

        .view-mode-toggle {
          display: flex;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid var(--border-color);
          border-radius: 4px;
          padding: 1px;
          margin-right: 6px;
        }

        .btn-toggle-icon {
          background: transparent;
          border: none;
          color: var(--text-secondary);
          cursor: pointer;
          width: 24px;
          height: 24px;
          border-radius: 3px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all var(--transition-fast);
        }

        .btn-toggle-icon.active {
          background: var(--color-primary);
          color: #fff;
        }

        .active-filter-badge-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: rgba(99, 102, 241, 0.05);
          border: 1px solid rgba(99, 102, 241, 0.15);
          border-radius: var(--radius-sm);
          padding: 6px 10px;
          font-size: 0.76rem;
          margin-bottom: 2px;
        }

        .badge-label {
          color: var(--text-secondary);
        }

        .filter-text-color.added { color: var(--color-added); }
        .filter-text-color.modified { color: var(--color-modified); }
        .filter-text-color.deleted { color: var(--color-deleted); }
        .filter-text-color.renamed { color: var(--color-renamed); }
        .filter-text-color.unchanged { color: var(--color-unchanged); }
        .filter-text-color.total { color: var(--color-primary); }

        .btn-clear-filter {
          background: transparent;
          border: none;
          color: var(--color-primary);
          cursor: pointer;
          font-weight: 600;
          font-size: 0.74rem;
        }

        .btn-clear-filter:hover {
          text-decoration: underline;
        }

        .flat-list-row {
          height: 38px;
          padding: 4px 8px;
          align-items: center;
        }

        .flat-file-info {
          display: flex;
          flex-direction: column;
          flex: 1;
          overflow: hidden;
          line-height: 1.2;
        }

        .flat-file-path {
          font-size: 0.68rem;
          color: var(--text-muted);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .btn-icon-toggle {
          background: transparent;
          border: none;
          color: var(--text-secondary);
          cursor: pointer;
          width: 26px;
          height: 26px;
          border-radius: 4px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all var(--transition-fast);
        }

        .btn-icon-toggle:hover, .btn-icon-toggle.active {
          color: var(--color-primary);
          background: rgba(99, 102, 241, 0.1);
        }

        .filters-panel {
          background: rgba(8, 12, 20, 0.4);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-sm);
          padding: 10px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .filter-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .filter-group h4 {
          font-size: 0.78rem;
          color: var(--text-secondary);
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .filter-options {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 6px;
        }
        
        .filter-options.folder-options {
          grid-template-columns: repeat(3, 1fr);
        }

        .filter-checkbox-label {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 0.78rem;
          color: var(--text-secondary);
          cursor: pointer;
          user-select: none;
        }

        .filter-checkbox-label input {
          cursor: pointer;
        }

        .filter-actions {
          border-top: 1px solid var(--border-color);
          padding-top: 8px;
          display: flex;
          justify-content: flex-end;
        }

        .btn-sm {
          padding: 6px 12px;
          font-size: 0.78rem;
        }

        .badge-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          display: inline-block;
        }

        .badge-dot.added { background-color: var(--color-added); }
        .badge-dot.modified { background-color: var(--color-modified); }
        .badge-dot.deleted { background-color: var(--color-deleted); }
        .badge-dot.renamed { background-color: var(--color-renamed); }
        .badge-dot.unchanged { background-color: var(--color-unchanged); }

        .tree-list-scroll {
          flex: 1;
          overflow-y: auto;
          padding-right: 4px;
        }

        .tree-node-row {
          display: flex;
          align-items: center;
          height: 28px;
          border-radius: 4px;
          cursor: pointer;
          transition: all var(--transition-fast);
          user-select: none;
        }

        .tree-node-row:hover {
          background: rgba(255, 255, 255, 0.03);
        }

        .tree-node-row.selected {
          background: rgba(99, 102, 241, 0.08);
          border-left: 2px solid var(--color-primary);
        }

        .tree-node-row.reviewed {
          opacity: 0.45;
        }

        .chevron-icon {
          color: var(--text-muted);
          margin-right: 4px;
          display: flex;
          align-items: center;
        }

        .folder-icon {
          color: var(--color-primary);
          margin-right: 8px;
          display: flex;
          align-items: center;
          opacity: 0.85;
        }

        .file-icon {
          margin-right: 8px;
          display: flex;
          align-items: center;
        }
        
        .file-icon.status-added { color: var(--color-added); }
        .file-icon.status-deleted { color: var(--color-deleted); }
        .file-icon.status-modified { color: var(--color-modified); }
        .file-icon.status-renamed { color: var(--color-renamed); }
        .file-icon.status-unchanged { color: var(--text-muted); }

        .review-checkbox {
          width: 22px;
          height: 22px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-muted);
          cursor: pointer;
          margin-right: 2px;
          border-radius: 4px;
          transition: all var(--transition-fast);
        }

        .review-checkbox:hover {
          color: var(--color-primary);
          background: rgba(255, 255, 255, 0.04);
        }

        .checkbox-icon.checked {
          color: var(--color-primary);
        }

        .node-name {
          font-size: 0.82rem;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          flex: 1;
        }

        .folder-name {
          font-weight: 500;
          color: var(--text-primary);
        }

        .file-name {
          color: var(--text-secondary);
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .tree-node-row.selected .file-name {
          color: var(--text-primary);
          font-weight: 500;
        }

        .tree-node-row.reviewed .file-name {
          text-decoration: line-through;
        }

        .binary-indicator {
          font-size: 0.65rem;
          background: rgba(255, 255, 255, 0.05);
          color: var(--text-muted);
          border: 1px solid var(--border-color);
          border-radius: 3px;
          padding: 0 4px;
          line-height: 1.2;
        }

        .status-badge-dot {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          font-size: 0.62rem;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-left: 6px;
          margin-right: 4px;
        }

        .status-badge-dot.status-added {
          background-color: var(--bg-added);
          color: var(--color-added);
        }
        .status-badge-dot.status-deleted {
          background-color: var(--bg-deleted);
          color: var(--color-deleted);
        }
        .status-badge-dot.status-modified {
          background-color: var(--bg-modified);
          color: var(--color-modified);
        }
        .status-badge-dot.status-renamed {
          background-color: var(--bg-renamed);
          color: var(--color-renamed);
        }

        .folder-children {
          border-left: 1px dotted rgba(255, 255, 255, 0.05);
          margin-left: 14px;
        }

        .empty-tree-message {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 40px 10px;
          color: var(--text-muted);
          text-align: center;
          gap: 10px;
        }

        .empty-tree-message p {
          font-size: 0.8rem;
        }

        .capitalize {
          text-transform: capitalize;
        }
      `}</style>
    </div>
  );
}
