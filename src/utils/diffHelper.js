/**
 * Excluded folders from comparison by default
 */
export const DEFAULT_EXCLUDED_FOLDERS = [
  'node_modules',
  '.git',
  '.expo',
  '.idea',
  'android',
  'ios',
  'build',
  '.gradle',
  'Pods'
];

/**
 * Binary file extensions that should not be text-diffed
 */
export const BINARY_EXTENSIONS = [
  'png', 'jpg', 'jpeg', 'gif', 'webp', 'ico', 'svg',
  'zip', 'rar', '7z', 'tar', 'gz',
  'pdf', 'doc', 'docx', 'xls', 'xlsx',
  'mp3', 'wav', 'flac', 'mp4', 'mov', 'avi',
  'ttf', 'otf', 'woff', 'woff2', 'eot',
  'exe', 'dll', 'so', 'dylib', 'bin'
];

/**
 * Checks if a file path belongs to an excluded folder
 */
export function isExcludedPath(path, excludedFolders = DEFAULT_EXCLUDED_FOLDERS) {
  const parts = path.toLowerCase().split('/');
  return parts.some(part => excludedFolders.some(ex => part === ex.toLowerCase()));
}

/**
 * Checks if a file name is a binary file based on extension
 */
export function isBinaryFile(fileName) {
  const ext = fileName.split('.').pop().toLowerCase();
  return BINARY_EXTENSIONS.includes(ext);
}

/**
 * Checks if a file is a large system/generated file like package-lock.json
 */
export function isLargeGeneratedFile(fileName, size) {
  const name = fileName.toLowerCase();
  return (name === 'package-lock.json' || name === 'yarn.lock' || name === 'pnpm-lock.yaml') && size > 50000;
}

/**
 * Helper to read a File object's content as text
 */
export function readFileContent(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result || '');
    reader.onerror = () => resolve('');
    reader.readAsText(file);
  });
}

/**
 * Processes a FileList from <input webkitdirectory>
 * Returns an object mapping relative path -> file info
 */
export async function parseUploadedFiles(fileList, excludedFolders = DEFAULT_EXCLUDED_FOLDERS) {
  const filesMap = {};

  for (let i = 0; i < fileList.length; i++) {
    const file = fileList[i];
    const fullPath = file.webkitRelativePath || file.name;
    
    // Extract relative path (strip top-level folder name)
    const pathParts = fullPath.split('/');
    pathParts.shift(); // remove top-level folder
    const relativePath = pathParts.join('/');

    if (!relativePath) continue; // skip the root directory itself

    // Apply exclusion filter
    if (isExcludedPath(relativePath, excludedFolders)) {
      continue;
    }

    const isBinary = isBinaryFile(file.name);
    const isLargeGen = isLargeGeneratedFile(file.name, file.size);

    filesMap[relativePath] = {
      name: file.name,
      size: file.size,
      lastModified: file.lastModified,
      relativePath,
      isBinary,
      isLargeGen,
      fileObject: file,
      content: null // loaded lazily or in batch later
    };
  }

  return filesMap;
}

/**
 * Computes difference of two arrays of lines (LCS Algorithm)
 */
export function diffLines(lines1, lines2) {
  const n = lines1.length;
  const m = lines2.length;
  
  const dp = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      if (lines1[i - 1] === lines2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }
  
  const result = [];
  let i = n;
  let j = m;
  
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && lines1[i - 1] === lines2[j - 1]) {
      result.unshift({
        type: 'normal',
        value: lines1[i - 1],
        line1: i,
        line2: j
      });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      result.unshift({
        type: 'added',
        value: lines2[j - 1],
        line1: null,
        line2: j
      });
      j--;
    } else if (i > 0 && (j === 0 || dp[i - 1][j] >= dp[i][j - 1])) {
      result.unshift({
        type: 'removed',
        value: lines1[i - 1],
        line1: i,
        line2: null
      });
      i--;
    }
  }
  
  return result;
}

/**
 * Computes character-level differences between two strings
 */
export function diffChars(str1, str2) {
  const n = str1.length;
  const m = str2.length;
  
  if (n === 0) return [{ type: 'added', value: str2 }];
  if (m === 0) return [{ type: 'removed', value: str1 }];
  
  // Guard for ultra-long lines to avoid performance issues
  if (n > 800 || m > 800) {
    return [
      { type: 'removed', value: str1 },
      { type: 'added', value: str2 }
    ];
  }
  
  const dp = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      if (str1[i - 1] === str2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }
  
  const result = [];
  let i = n;
  let j = m;
  
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && str1[i - 1] === str2[j - 1]) {
      result.unshift({ type: 'normal', value: str1[i - 1] });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      result.unshift({ type: 'added', value: str2[j - 1] });
      j--;
    } else if (i > 0 && (j === 0 || dp[i - 1][j] >= dp[i][j - 1])) {
      result.unshift({ type: 'removed', value: str1[i - 1] });
      i--;
    }
  }
  
  // Collapse adjacent same-type edits
  const combined = [];
  for (const item of result) {
    const last = combined[combined.length - 1];
    if (last && last.type === item.type) {
      last.value += item.value;
    } else {
      combined.push({ ...item });
    }
  }
  
  return combined;
}

/**
 * Compare two directories based on parsed file maps
 * Detects ADDED, DELETED, MODIFIED, UNCHANGED, and RENAMED states
 */
export async function compareDirectories(filesA, filesB) {
  const allPaths = new Set([...Object.keys(filesA), ...Object.keys(filesB)]);
  
  const comparison = {
    added: [],
    deleted: [],
    modified: [],
    unchanged: [],
    renamed: [], // [{ from: 'path/A', to: 'path/B', fileInfo }]
    summary: {
      addedCount: 0,
      deletedCount: 0,
      modifiedCount: 0,
      unchangedCount: 0,
      renamedCount: 0,
      totalCount: 0
    }
  };

  const potentialDeletes = [];
  const potentialAdds = [];

  for (const path of allPaths) {
    const inA = filesA[path];
    const inB = filesB[path];

    if (inA && inB) {
      // Exists in both
      if (inA.isBinary || inB.isBinary) {
        // Binary files compared by size or last modified
        if (inA.size !== inB.size) {
          comparison.modified.push({
            relativePath: path,
            status: 'modified',
            sizeA: inA.size,
            sizeB: inB.size,
            isBinary: true
          });
        } else {
          comparison.unchanged.push({
            relativePath: path,
            status: 'unchanged',
            isBinary: true
          });
        }
      } else if (inA.isLargeGen || inB.isLargeGen) {
        // Large config file compared by size
        if (inA.size !== inB.size) {
          comparison.modified.push({
            relativePath: path,
            status: 'modified',
            sizeA: inA.size,
            sizeB: inB.size,
            isLargeGen: true
          });
        } else {
          comparison.unchanged.push({
            relativePath: path,
            status: 'unchanged',
            isLargeGen: true
          });
        }
      } else {
        // Text files
        // Load contents if not already done
        const contentA = inA.content !== null ? inA.content : await readFileContent(inA.fileObject);
        const contentB = inB.content !== null ? inB.content : await readFileContent(inB.fileObject);
        
        inA.content = contentA;
        inB.content = contentB;

        if (contentA !== contentB) {
          comparison.modified.push({
            relativePath: path,
            status: 'modified',
            contentA,
            contentB,
            isBinary: false
          });
        } else {
          comparison.unchanged.push({
            relativePath: path,
            status: 'unchanged',
            contentA,
            contentB,
            isBinary: false
          });
        }
      }
    } else if (inA && !inB) {
      // In A but not in B -> Deleted
      potentialDeletes.push(inA);
    } else if (!inA && inB) {
      // In B but not in A -> Added
      potentialAdds.push(inB);
    }
  }

  // Rename Detection: match deleted and added files that have similar properties
  // To keep it fast, we match:
  // 1. Same file name and size OR
  // 2. Text files where contents are identical (but paths differ)
  const matchedAdds = new Set();
  const matchedDeletes = new Set();

  for (const del of potentialDeletes) {
    // Read content of deleted file if it's text
    if (!del.isBinary && !del.isLargeGen && del.content === null) {
      del.content = await readFileContent(del.fileObject);
    }

    for (const add of potentialAdds) {
      if (matchedAdds.has(add.relativePath)) continue;

      let isRenameMatch = false;

      if (del.isBinary && add.isBinary) {
        // If binary, match by name and size
        if (del.name === add.name && del.size === add.size) {
          isRenameMatch = true;
        }
      } else if (!del.isBinary && !add.isBinary) {
        // If text, read added file content
        if (add.content === null) {
          add.content = await readFileContent(add.fileObject);
        }
        // Match if contents are identical
        if (del.content === add.content && del.content !== '') {
          isRenameMatch = true;
        }
      }

      if (isRenameMatch) {
        comparison.renamed.push({
          from: del.relativePath,
          to: add.relativePath,
          status: 'renamed',
          fileInfo: add,
          contentA: del.content,
          contentB: add.content,
          isBinary: add.isBinary
        });
        matchedAdds.add(add.relativePath);
        matchedDeletes.add(del.relativePath);
        break;
      }
    }
  }

  // Add the remaining unmatched deletions and additions
  for (const del of potentialDeletes) {
    if (matchedDeletes.has(del.relativePath)) continue;
    
    if (!del.isBinary && !del.isLargeGen && del.content === null) {
      del.content = await readFileContent(del.fileObject);
    }

    comparison.deleted.push({
      relativePath: del.relativePath,
      status: 'deleted',
      contentA: del.content,
      contentB: '',
      isBinary: del.isBinary,
      isLargeGen: del.isLargeGen,
      sizeA: del.size
    });
  }

  for (const add of potentialAdds) {
    if (matchedAdds.has(add.relativePath)) continue;

    if (!add.isBinary && !add.isLargeGen && add.content === null) {
      add.content = await readFileContent(add.fileObject);
    }

    comparison.added.push({
      relativePath: add.relativePath,
      status: 'added',
      contentA: '',
      contentB: add.content,
      isBinary: add.isBinary,
      isLargeGen: add.isLargeGen,
      sizeB: add.size
    });
  }

  // Populate summary counts
  comparison.summary.addedCount = comparison.added.length;
  comparison.summary.deletedCount = comparison.deleted.length;
  comparison.summary.modifiedCount = comparison.modified.length;
  comparison.summary.unchangedCount = comparison.unchanged.length;
  comparison.summary.renamedCount = comparison.renamed.length;
  comparison.summary.totalCount = allPaths.size;

  return comparison;
}

/**
 * Builds a hierarchical tree structure of the comparison results
 * suitable for rendering in a FileTree component
 */
export function buildComparisonTree(comparisonList) {
  const root = { name: 'Root', isDirectory: true, children: {} };

  // Combine all comparison categories into a flat list
  const allItems = [
    ...comparisonList.added,
    ...comparisonList.deleted,
    ...comparisonList.modified,
    ...comparisonList.unchanged,
    ...comparisonList.renamed
  ];

  for (const item of allItems) {
    // For renamed, the path shown in the tree is its target location (to)
    const displayPath = item.status === 'renamed' ? item.to : item.relativePath;
    const parts = displayPath.split('/');
    let current = root;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isLast = i === parts.length - 1;

      if (!current.children[part]) {
        if (isLast) {
          current.children[part] = {
            name: part,
            isDirectory: false,
            relativePath: item.relativePath,
            displayPath,
            status: item.status,
            itemInfo: item
          };
        } else {
          current.children[part] = {
            name: part,
            isDirectory: true,
            children: {}
          };
        }
      }
      current = current.children[part];
    }
  }

  // Convert the recursive children objects into sorted arrays
  function convert(node) {
    if (node.isDirectory) {
      const childrenArray = Object.values(node.children).map(convert);
      // Sort: directories first, then files alphabetically
      childrenArray.sort((a, b) => {
        if (a.isDirectory && !b.isDirectory) return -1;
        if (!a.isDirectory && b.isDirectory) return 1;
        return a.name.localeCompare(b.name);
      });
      node.children = childrenArray;
    }
    return node;
  }

  return convert(root).children;
}
