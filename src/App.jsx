import React, { useState } from 'react';
import { 
  GitCompare, RefreshCw, Info, Sparkles, BookOpen 
} from 'lucide-react';
import FolderSelector from './components/FolderSelector';
import Dashboard from './components/Dashboard';
import FileTree from './components/FileTree';
import DiffViewer from './components/DiffViewer';
import { parseUploadedFiles, compareDirectories, buildComparisonTree } from './utils/diffHelper';

export default function App() {
  const [filesA, setFilesA] = useState(null);
  const [filesB, setFilesB] = useState(null);
  const [folderAName, setFolderAName] = useState('');
  const [folderBName, setFolderBName] = useState('');
  
  const [isLoading, setIsLoading] = useState(false);
  const [comparison, setComparison] = useState(null);
  const [treeData, setTreeData] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [reviewedPaths, setReviewedPaths] = useState(new Set());
  
  // Dashboard & list view control states
  const [viewType, setViewType] = useState('tree'); // 'tree' or 'list'
  const [activeFilter, setActiveFilter] = useState(null); // null, 'added', 'modified', 'deleted', 'renamed', 'unchanged', 'total'

  // Project Mode State (native vs web)
  const [projectMode, setProjectMode] = useState('native');

  // Triggers comparison when both folder A and B files are loaded
  const runComparison = async (updatedA, updatedB) => {
    const activeA = updatedA || filesA;
    const activeB = updatedB || filesB;

    if (!activeA || !activeB) return;

    setIsLoading(true);
    try {
      const result = await compareDirectories(activeA, activeB);
      setComparison(result);
      
      const tree = buildComparisonTree(result);
      setTreeData(tree);

      // Reset reviewed paths and filters when running a fresh comparison
      setReviewedPaths(new Set());
      setActiveFilter(null);
      setViewType('tree');

      // Auto-select the first changed file if available
      const allChanged = [
        ...result.modified,
        ...result.added,
        ...result.deleted,
        ...result.renamed
      ];
      if (allChanged.length > 0) {
        setSelectedFile(allChanged[0]);
      } else {
        setSelectedFile(null);
      }
    } catch (error) {
      console.error("Comparison failed", error);
      alert("폴더 비교 중 오류가 발생했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFoldersSelected = async (folderKey, fileList, folderName) => {
    setIsLoading(true);
    try {
      const parsedFiles = await parseUploadedFiles(fileList);
      if (folderKey === 'A') {
        setFilesA(parsedFiles);
        setFolderAName(folderName);
        if (filesB) {
          await runComparison(parsedFiles, filesB);
        }
      } else {
        setFilesB(parsedFiles);
        setFolderBName(folderName);
        if (filesA) {
          await runComparison(filesA, parsedFiles);
        }
      }
    } catch (error) {
      console.error(error);
      alert("폴더 파싱 중 오류가 발생했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSwapFolders = async () => {
    if (!filesA && !filesB) return;
    
    setIsLoading(true);
    
    // Swap structures
    const tempFiles = filesA;
    const tempName = folderAName;

    setFilesA(filesB);
    setFolderAName(folderBName);
    setFilesB(tempFiles);
    setFolderBName(tempName);

    if (filesB && filesA) {
      await runComparison(filesB, tempFiles);
    } else {
      setIsLoading(false);
    }
  };

  const handleToggleReviewed = (path) => {
    setReviewedPaths(prev => {
      const updated = new Set(prev);
      if (updated.has(path)) {
        updated.delete(path);
      } else {
        updated.add(path);
      }
      return updated;
    });
  };

  const handleMarkAllReviewed = () => {
    if (!comparison) return;
    const allChangedPaths = [
      ...comparison.modified,
      ...comparison.added,
      ...comparison.deleted,
      ...comparison.renamed
    ].map(item => item.status === 'renamed' ? item.to : item.relativePath);

    setReviewedPaths(new Set(allChangedPaths));
  };

  const handleReset = () => {
    setFilesA(null);
    setFilesB(null);
    setFolderAName('');
    setFolderBName('');
    setComparison(null);
    setTreeData([]);
    setSelectedFile(null);
    setReviewedPaths(new Set());
    setViewType('tree');
    setActiveFilter(null);
  };

  const handleModeChange = (mode) => {
    if (mode === projectMode) return;
    setProjectMode(mode);
    handleReset(); // Clear workspace when switching modes
  };

  // Calculate total files that have some changes (excluding unchanged)
  const totalChangedCount = comparison 
    ? comparison.modified.length + comparison.added.length + comparison.deleted.length + comparison.renamed.length
    : 0;

  // Selected file review status
  const isSelectedFileReviewed = selectedFile 
    ? reviewedPaths.has(selectedFile.status === 'renamed' ? selectedFile.to : selectedFile.relativePath) 
    : false;

  return (
    <div className="app-container">
      {/* App Header */}
      <header className="app-header glass-panel">
        <div className="logo-section">
          <div className="logo-icon-wrapper">
            <GitCompare size={24} />
          </div>
          <div>
            <h1 className="logo-text">Context Hikaku App</h1>
            <p className="app-subtitle">
              {projectMode === 'native' ? 'React Native' : 'React Web'} 코드 비교 및 리팩토링 검토 도구
            </p>
          </div>
        </div>

        <div className="header-actions">
          {/* Mode Toggle UI */}
          <div className="mode-toggle">
            <button 
              className={`toggle-btn ${projectMode === 'web' ? 'active' : ''}`}
              onClick={() => handleModeChange('web')}
            >
              💻 Web
            </button>
            <button 
              className={`toggle-btn ${projectMode === 'native' ? 'active' : ''}`}
              onClick={() => handleModeChange('native')}
            >
              📱 Native
            </button>
          </div>

          {(filesA || filesB) && (
            <button className="btn-secondary" onClick={handleReset}>
              <RefreshCw size={15} /> 초기화
            </button>
          )}
        </div>
      </header>

      {/* Main Work Area */}
      {!comparison ? (
        // Land/Welcome screen before folders are loaded
        <div className="welcome-screen animate-fade-in">
          <div className="welcome-card glass-panel">
            <div className="spark-icon">
              <Sparkles size={36} />
            </div>
            <h2>폴더 비교 시작하기</h2>
            <p className="welcome-desc">
              구버전(원본 A) 폴더와 신버전(비교 대상 B) 폴더를 업로드하세요.<br />
              웹 브라우저 내부에서 100% 로컬 처리되어 서버로 코드가 전송되지 않아 보안상 매우 안전합니다.
            </p>

            <FolderSelector 
              onFoldersSelected={handleFoldersSelected}
              folderAName={folderAName}
              folderBName={folderBName}
              onSwapFolders={handleSwapFolders}
              isLoading={isLoading}
              filesCountA={filesA ? Object.keys(filesA).length : 0}
              filesCountB={filesB ? Object.keys(filesB).length : 0}
              projectMode={projectMode}
            />

            <div className="info-notes">
              <div className="note-item">
                <Info size={16} className="note-icon" />
                <span>
                  <strong>자동 필터링:</strong> <code>node_modules</code>, <code>.expo</code>, <code>.git</code>, <code>android</code>, <code>ios</code> 폴더 등은 비교에서 자동 제외됩니다.
                </span>
              </div>
              <div className="note-item">
                <BookOpen size={16} className="note-icon" />
                <span>
                  <strong>핵심 타겟 비교:</strong> <code>app</code>, <code>screens</code>, <code>components</code>, <code>types</code> 폴더 및 설정 파일(<code>package.json</code> 등)에만 오롯이 집중합니다.
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        // Active workspace once comparison is loaded
        <div className="active-workspace animate-fade-in">
          {/* Top Folder Bar */}
          <div className="workspace-top-bar">
            <FolderSelector 
              onFoldersSelected={handleFoldersSelected}
              folderAName={folderAName}
              folderBName={folderBName}
              onSwapFolders={handleSwapFolders}
              isLoading={isLoading}
              filesCountA={filesA ? Object.keys(filesA).length : 0}
              filesCountB={filesB ? Object.keys(filesB).length : 0}
              projectMode={projectMode}
            />
          </div>

          {/* Statistics Dashboard */}
          <Dashboard 
            summary={comparison.summary} 
            reviewedCount={reviewedPaths.size}
            totalChangedCount={totalChangedCount}
            activeFilter={activeFilter}
            onFilterChange={(filter) => {
              setActiveFilter(filter);
              if (filter) {
                setViewType('list'); // Automatically toggle list view when filtering
              }
            }}
          />

          {/* Tree-Diff Grid */}
          <div className="app-main">
            {/* Left side: File Tree */}
            <div className="sidebar-panel">
              <FileTree 
                treeData={treeData}
                comparison={comparison}
                onSelectFile={setSelectedFile}
                selectedPath={selectedFile ? (selectedFile.status === 'renamed' ? selectedFile.to : selectedFile.relativePath) : null}
                reviewedPaths={reviewedPaths}
                onToggleReviewed={handleToggleReviewed}
                onMarkAllReviewed={handleMarkAllReviewed}
                viewType={viewType}
                onViewTypeChange={setViewType}
                activeFilter={activeFilter}
                onActiveFilterChange={setActiveFilter}
                projectMode={projectMode}
              />
            </div>

            {/* Right side: Code Diff */}
            <div className="content-panel">
              <DiffViewer 
                selectedFile={selectedFile}
                isReviewed={isSelectedFileReviewed}
                onToggleReviewed={handleToggleReviewed}
              />
            </div>
          </div>
        </div>
      )}

      <style jsx="true">{`
        .app-subtitle {
          font-size: 0.78rem;
          color: var(--text-muted);
        }

        .logo-icon-wrapper {
          width: 40px;
          height: 40px;
          border-radius: var(--radius-md);
          background: linear-gradient(135deg, var(--color-primary), var(--color-primary-hover));
          display: flex;
          align-items: center;
          justify-content: center;
          color: #fff;
          box-shadow: 0 0 15px rgba(99, 102, 241, 0.3);
        }

        .welcome-screen {
          display: flex;
          align-items: center;
          justify-content: center;
          flex: 1;
          height: calc(100vh - 120px);
        }

        .welcome-card {
          width: 100%;
          max-width: 780px;
          padding: 32px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 20px;
          text-align: center;
        }

        .spark-icon {
          width: 68px;
          height: 68px;
          border-radius: 50%;
          background: rgba(99, 102, 241, 0.08);
          border: 1px solid var(--border-glow);
          color: var(--color-primary);
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 0 20px rgba(99, 102, 241, 0.1);
        }

        .welcome-card h2 {
          font-size: 1.6rem;
          color: var(--text-primary);
          letter-spacing: -0.5px;
        }

        .welcome-desc {
          font-size: 0.88rem;
          color: var(--text-secondary);
          line-height: 1.6;
          max-width: 580px;
        }

        .info-notes {
          display: flex;
          flex-direction: column;
          gap: 10px;
          width: 100%;
          border-top: 1px solid var(--border-color);
          padding-top: 16px;
          align-items: flex-start;
          text-align: left;
        }

        .note-item {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          font-size: 0.78rem;
          color: var(--text-secondary);
        }

        .note-icon {
          color: var(--color-primary);
          flex-shrink: 0;
          margin-top: 2px;
        }

        .note-item code {
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid var(--border-color);
          padding: 1px 4px;
          border-radius: 3px;
          color: #a7f3d0;
          font-family: var(--font-mono);
          font-size: 0.74rem;
        }

        .active-workspace {
          display: flex;
          flex-direction: column;
          flex: 1;
          gap: 16px;
          height: calc(100vh - 102px);
          overflow: hidden;
        }

        .workspace-top-bar {
          display: flex;
          width: 100%;
          background: rgba(8, 12, 20, 0.3);
          border-radius: var(--radius-md);
        }

        .header-actions {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .mode-toggle {
          display: flex;
          background: rgba(0, 0, 0, 0.25);
          border-radius: 20px;
          padding: 3px;
          border: 1px solid var(--border-color);
        }

        .toggle-btn {
          background: transparent;
          border: none;
          color: var(--text-secondary);
          padding: 6px 14px;
          font-size: 0.78rem;
          font-weight: 500;
          border-radius: 16px;
          cursor: pointer;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .toggle-btn:hover {
          color: var(--text-primary);
        }

        .toggle-btn.active {
          background: var(--color-primary);
          color: #fff;
          box-shadow: 0 0 10px rgba(99, 102, 241, 0.3);
        }
      `}</style>
    </div>
  );
}
