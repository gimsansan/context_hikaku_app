import React, { useRef, useState } from 'react';
import { FolderOpen, Check, ArrowLeftRight, Loader } from 'lucide-react';

export default function FolderSelector({ 
  onFoldersSelected, 
  folderAName, 
  folderBName, 
  onSwapFolders,
  isLoading,
  filesCountA,
  filesCountB,
  projectMode
}) {
  const fileInputRefA = useRef(null);
  const fileInputRefB = useRef(null);
  const [dragOverA, setDragOverA] = useState(false);
  const [dragOverB, setDragOverB] = useState(false);

  const handleFolderChange = async (e, folderKey) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      // Extract top level folder name
      const firstFile = files[0];
      const fullPath = firstFile.webkitRelativePath || '';
      const folderName = fullPath.split('/')[0] || (folderKey === 'A' ? 'Folder A' : 'Folder B');
      onFoldersSelected(folderKey, files, folderName);
    }
  };

  const triggerInput = (ref) => {
    if (ref.current) {
      ref.current.click();
    }
  };

  // Drag and drop handlers (HTML5 allows dropping directories, but webkitdirectory input is usually cleaner)
  // We keep directory drag support simple or guide the user to click to upload.
  const handleDragOver = (e, setDragOver) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (setDragOver) => {
    setDragOver(false);
  };

  const handleDrop = async (e, folderKey, setDragOver) => {
    e.preventDefault();
    setDragOver(false);
    
    // Dropping directories via DataTransferItem is complex and has browser limitations.
    // We advise clicking, but we can also extract files if they use standard file drop.
    const items = e.dataTransfer.items;
    if (items && items.length > 0) {
      // If it's a simple list of files, we can process it, but directory upload via input click is recommended
      // Alert the user or let the input handle it. We trigger click for simplicity and safety.
      triggerInput(folderKey === 'A' ? fileInputRefA : fileInputRefB);
    }
  };

  return (
    <div className="folder-selector-container">
      <div className="selectors-row">
        {/* Folder A Selector */}
        <div 
          className={`upload-box glass-panel ${dragOverA ? 'drag-over' : ''} ${folderAName ? 'has-folder' : ''}`}
          onDragOver={(e) => handleDragOver(e, setDragOverA)}
          onDragLeave={() => handleDragLeave(setDragOverA)}
          onDrop={(e) => handleDrop(e, 'A', setDragOverA)}
          onClick={() => triggerInput(fileInputRefA)}
        >
          <input
            type="file"
            ref={fileInputRefA}
            webkitdirectory=""
            directory=""
            multiple
            style={{ display: 'none' }}
            onChange={(e) => handleFolderChange(e, 'A')}
          />
          
          {folderAName ? (
            <div className="folder-info">
              <div className="icon-wrapper success">
                <Check size={28} />
              </div>
              <h3 className="folder-title">{folderAName}</h3>
              <p className="file-count">{filesCountA}개의 유효 파일</p>
              <span className="badge badge-added">원본 폴더 (A)</span>
            </div>
          ) : (
            <div className="folder-info">
              <div className="icon-wrapper">
                <FolderOpen size={28} />
              </div>
              <h3 className="upload-prompt">원본 폴더 (A) 선택</h3>
              <p className="upload-subtitle">클릭하여 {projectMode === 'native' ? 'React Native' : 'React Web'} 원본 백업 폴더를 로드하세요.</p>
            </div>
          )}
        </div>

        {/* Swap Button Container */}
        <div className="swap-btn-container">
          <button 
            className="btn-swap glass-panel" 
            onClick={onSwapFolders}
            title="원본(A)과 비교대상(B) 위치 교환"
            disabled={isLoading || (!folderAName && !folderBName)}
          >
            {isLoading ? <Loader className="animate-spin" size={18} /> : <ArrowLeftRight size={18} />}
          </button>
        </div>

        {/* Folder B Selector */}
        <div 
          className={`upload-box glass-panel ${dragOverB ? 'drag-over' : ''} ${folderBName ? 'has-folder' : ''}`}
          onDragOver={(e) => handleDragOver(e, setDragOverB)}
          onDragLeave={() => handleDragLeave(setDragOverB)}
          onDrop={(e) => handleDrop(e, 'B', setDragOverB)}
          onClick={() => triggerInput(fileInputRefB)}
        >
          <input
            type="file"
            ref={fileInputRefB}
            webkitdirectory=""
            directory=""
            multiple
            style={{ display: 'none' }}
            onChange={(e) => handleFolderChange(e, 'B')}
          />

          {folderBName ? (
            <div className="folder-info">
              <div className="icon-wrapper success">
                <Check size={28} />
              </div>
              <h3 className="folder-title">{folderBName}</h3>
              <p className="file-count">{filesCountB}개의 유효 파일</p>
              <span className="badge badge-modified">비교 대상 (B)</span>
            </div>
          ) : (
            <div className="folder-info">
              <div className="icon-wrapper">
                <FolderOpen size={28} />
              </div>
              <h3 className="upload-prompt">비교 대상 폴더 (B) 선택</h3>
              <p className="upload-subtitle">클릭하여 변경 사항을 비교할 신버전 폴더를 로드하세요.</p>
            </div>
          )}
        </div>
      </div>

      <style jsx="true">{`
        .folder-selector-container {
          display: flex;
          flex-direction: column;
          gap: 12px;
          width: 100%;
        }

        .selectors-row {
          display: flex;
          align-items: center;
          gap: 16px;
          width: 100%;
        }

        .upload-box {
          flex: 1;
          height: 140px;
          display: flex;
          align-items: center;
          justify-content: center;
          text-align: center;
          cursor: pointer;
          padding: 16px;
          transition: all var(--transition-normal);
        }

        .upload-box:hover {
          border-color: var(--color-primary);
          background: rgba(99, 102, 241, 0.04);
        }

        .upload-box.drag-over {
          border-color: var(--color-primary);
          box-shadow: 0 0 15px var(--border-glow);
          background: rgba(99, 102, 241, 0.08);
        }

        .upload-box.has-folder {
          border-color: rgba(52, 211, 153, 0.2);
        }
        
        .upload-box.has-folder:hover {
          border-color: rgba(52, 211, 153, 0.5);
          background: rgba(52, 211, 153, 0.02);
        }

        .folder-info {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
        }

        .icon-wrapper {
          width: 44px;
          height: 44px;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.04);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-secondary);
          margin-bottom: 2px;
          transition: all var(--transition-fast);
        }

        .upload-box:hover .icon-wrapper {
          color: var(--color-primary);
          background: rgba(99, 102, 241, 0.1);
        }

        .icon-wrapper.success {
          background: rgba(16, 185, 129, 0.1);
          color: var(--color-added);
        }

        .upload-prompt {
          font-size: 1rem;
          font-weight: 600;
          color: var(--text-primary);
        }

        .upload-subtitle {
          font-size: 0.78rem;
          color: var(--text-muted);
          max-width: 260px;
        }

        .folder-title {
          font-size: 1rem;
          font-weight: 600;
          color: var(--text-primary);
          max-width: 280px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .file-count {
          font-size: 0.8rem;
          color: var(--text-secondary);
        }

        .swap-btn-container {
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .btn-swap {
          width: 42px;
          height: 42px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          color: var(--text-primary);
          transition: all var(--transition-fast);
        }

        .btn-swap:hover {
          color: var(--color-primary);
          border-color: var(--color-primary);
          background: rgba(99, 102, 241, 0.1);
          transform: rotate(180deg);
        }

        .btn-swap:disabled {
          opacity: 0.3;
          cursor: not-allowed;
          transform: none !important;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .animate-spin {
          animation: spin 1.5s linear infinite;
        }
      `}</style>
    </div>
  );
}
