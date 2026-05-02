
import React, { useState, useEffect, useRef } from 'react';
import { ProjectFile } from '../types';
import JSZip from 'jszip';
import { 
  FileCode, 
  ChevronDown, 
  ChevronRight, 
  FolderArchive, 
  Download,
  Trash2,
  FolderOpen,
  ChevronLeft,
  Plus,
  FileUp,
  FolderPlus,
  XCircle,
  CheckCircle2,
  Upload,
  Play,
  MoreVertical,
  MoreHorizontal
} from 'lucide-react';

interface FileExplorerProps {
  files: ProjectFile[];
  activeFileId: string | null;
  onFileSelect: (id: string) => void;
  onDeleteFiles: (ids: string[]) => void;
  onDeleteFolder: (folderName: string | null) => void;
  onRenameFolder: (oldName: string | null, newName: string) => void;
  onMoveFile: (fileId: string, newFolder: string | undefined) => void;
  onMoveFolder: (oldFolderPath: string, newParentFolder: string | undefined) => void;
  onAddFolder: (folderName: string) => void;
  onFileUpload: (file: { name: string, content: string, extension: string, language: string }) => void;
  onFolderUpload: (files: { name: string, content: string, path: string }[]) => void;
  onFolderPreview: (folderPath: string | null) => void;
  onCollapse: () => void;
  isHistoryMode?: boolean;
  rootName?: string;
}

interface FileTreeNode {
  name: string;
  path: string;
  files: ProjectFile[];
  children: Record<string, FileTreeNode>;
}

const getLanguageFromExt = (ext: string): string => {
  const mapping: Record<string, string> = {
    '.js': 'javascript',
    '.ts': 'typescript',
    '.jsx': 'jsx',
    '.tsx': 'tsx',
    '.html': 'html',
    '.css': 'css',
    '.json': 'json',
    '.py': 'python',
    '.md': 'markdown'
  };
  return mapping[ext.toLowerCase()] || 'text';
};

const FileExplorer: React.FC<FileExplorerProps> = ({ 
  files, 
  activeFileId, 
  onFileSelect, 
  onDeleteFiles,
  onDeleteFolder, 
  onMoveFile,
  onMoveFolder,
  onAddFolder,
  onFileUpload,
  onFolderUpload,
  onFolderPreview,
  onCollapse,
  isHistoryMode = false,
  rootName = 'Workspace'
}) => {
  const [collapsedFolders, setCollapsedFolders] = useState<Record<string, boolean>>({});
  const [isAddMenuOpen, setIsAddMenuOpen] = useState(false);
  const [isActionsMenuOpen, setIsActionsMenuOpen] = useState(false);
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newNameInput, setNewNameInput] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectedFolders, setSelectedFolders] = useState<Set<string>>(new Set());
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{id: string, type: 'file' | 'folder', x: number, y: number} | null>(null);
  
  const explorerRef = useRef<HTMLDivElement>(null);
  const fileRefs = useRef<Record<string, HTMLButtonElement>>({});
  const folderRefs = useRef<Record<string, HTMLButtonElement>>({});
  const [selectionBox, setSelectionBox] = useState<{ x1: number, y1: number, x2: number, y2: number } | null>(null);

  const addMenuRef = useRef<HTMLDivElement>(null);
  const actionsMenuRef = useRef<HTMLDivElement>(null);
  const individualFileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (addMenuRef.current && !addMenuRef.current.contains(event.target as Node)) setIsAddMenuOpen(false);
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(event.target as Node)) setIsActionsMenuOpen(false);
      if (contextMenu) {
        const target = event.target as HTMLElement;
        if (!target.closest('.context-menu-area')) setContextMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [contextMenu]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('button') || (e.target as HTMLElement).closest('input')) return;
    const rect = explorerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const startX = e.clientX - rect.left;
    const startY = e.clientY - rect.top + (explorerRef.current?.scrollTop || 0);
    setSelectionBox({ x1: startX, y1: startY, x2: startX, y2: startY });
    const handleMouseMove = (moveEvent: MouseEvent) => {
      const currentX = moveEvent.clientX - rect.left;
      const currentY = moveEvent.clientY - rect.top + (explorerRef.current?.scrollTop || 0);
      setSelectionBox(prev => prev ? { ...prev, x2: currentX, y2: currentY } : null);
    };
    const handleMouseUp = (upEvent: MouseEvent) => {
      if (!selectionBox) return;
      const box = {
        left: Math.min(selectionBox.x1, selectionBox.x2),
        top: Math.min(selectionBox.y1, selectionBox.y2),
        right: Math.max(selectionBox.x1, selectionBox.x2),
        bottom: Math.max(selectionBox.y1, selectionBox.y2)
      };
      const newFileSelection = new Set<string>();
      const newFolderSelection = new Set<string>();
      Object.entries(fileRefs.current).forEach(([id, el]) => {
        if (!el) return;
        const elRect = (el as HTMLElement).getBoundingClientRect();
        const elLocal = {
          left: elRect.left - rect.left,
          top: elRect.top - rect.top + (explorerRef.current?.scrollTop || 0),
          right: elRect.right - rect.left,
          bottom: elRect.bottom - rect.top + (explorerRef.current?.scrollTop || 0)
        };
        if (elLocal.left < box.right && elLocal.right > box.left && elLocal.top < box.bottom && elLocal.bottom > box.top) newFileSelection.add(id);
      });
      Object.entries(folderRefs.current).forEach(([path, el]) => {
        if (!el) return;
        const elRect = (el as HTMLElement).getBoundingClientRect();
        const elLocal = {
          left: elRect.left - rect.left,
          top: elRect.top - rect.top + (explorerRef.current?.scrollTop || 0),
          right: elRect.right - rect.left,
          bottom: elRect.bottom - rect.top + (explorerRef.current?.scrollTop || 0)
        };
        if (elLocal.left < box.right && elLocal.right > box.left && elLocal.top < box.bottom && elLocal.bottom > box.top) newFolderSelection.add(path);
      });
      const isModifier = upEvent.shiftKey || upEvent.metaKey || upEvent.ctrlKey;
      setSelectedIds(prev => {
        const updated = new Set(isModifier ? prev : []);
        newFileSelection.forEach(id => updated.add(id));
        return updated;
      });
      setSelectedFolders(prev => {
        const updated = new Set(isModifier ? prev : []);
        newFolderSelection.forEach(path => updated.add(path));
        return updated;
      });
      setSelectionBox(null);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const handleDragStart = (e: React.DragEvent, type: 'file' | 'folder', id: string) => {
    e.dataTransfer.setData('type', type);
    e.dataTransfer.setData('id', id);
    e.stopPropagation();
    if (type === 'file' && !selectedIds.has(id)) { setSelectedIds(new Set([id])); setSelectedFolders(new Set()); }
    else if (type === 'folder' && !selectedFolders.has(id)) { setSelectedFolders(new Set([id])); setSelectedIds(new Set()); }
  };

  const handleDragOver = (e: React.DragEvent, targetPath: string) => { e.preventDefault(); e.stopPropagation(); setDropTarget(targetPath); };
  const handleDragLeave = (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); setDropTarget(null); };
  const handleDrop = (e: React.DragEvent, targetFolder: string | undefined) => {
    e.preventDefault(); e.stopPropagation(); setDropTarget(null);
    const target = (targetFolder === 'root' || !targetFolder) ? undefined : targetFolder;
    selectedIds.forEach(id => onMoveFile(id, target));
    selectedFolders.forEach(path => { if (path !== target) onMoveFolder(path, target); });
  };

  const handleDownloadItem = async (type: 'file' | 'folder', id: string) => {
    if (type === 'file') {
      const file = files.find(f => f.id === id);
      if (!file) return;
      const blob = new Blob([file.content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `${file.name}${file.extension}`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
    } else {
      const targetFiles = files.filter(f => f.folder === id || f.folder?.startsWith(id + '/'));
      if (targetFiles.length === 0) { alert("This folder is empty."); setContextMenu(null); return; }
      const zip = new JSZip();
      targetFiles.forEach(file => {
        let internalPath = id === 'root' ? (file.folder ? `${file.folder}/${file.name}${file.extension}` : `${file.name}${file.extension}`) :
          `${id.split('/').pop()}/${file.folder === id ? '' : file.folder?.slice(id.length + 1) + '/'}${file.name}${file.extension}`;
        zip.file(internalPath, file.content);
      });
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `${id === 'root' ? 'project' : id.split('/').pop()}.zip`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
    }
    setContextMenu(null);
  };

  const handleDownloadSelection = async () => {
    const selectedFiles = files.filter(f => selectedIds.has(f.id) || (f.folder && Array.from(selectedFolders).some(path => f.folder === path || f.folder?.startsWith(path + '/'))) || (!f.folder && selectedFolders.has('root')));
    if (selectedFiles.length === 0) return;
    const zip = new JSZip();
    selectedFiles.forEach(file => { const path = file.folder ? `${file.folder}/${file.name}${file.extension}` : `${file.name}${file.extension}`; zip.file(path, file.content); });
    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `export_${Date.now()}.zip`; a.click(); setIsActionsMenuOpen(false);
  };

  const handleDeleteSelection = () => {
    if (selectedIds.size > 0) onDeleteFiles(Array.from(selectedIds));
    selectedFolders.forEach(folder => onDeleteFolder(folder === 'root' ? null : folder));
    setSelectedIds(new Set()); setSelectedFolders(new Set()); setIsActionsMenuOpen(false);
  };

  const handleCreateFolderSubmit = (e: React.FormEvent) => {
    e.preventDefault(); if (newNameInput.trim()) { onAddFolder(newNameInput.trim()); setIsCreatingFolder(false); setNewNameInput(""); }
  };

  const handleFolderUploadChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const filesList = e.target.files; if (!filesList || filesList.length === 0) return;
    const uploadedFiles: { name: string, content: string, path: string }[] = [];
    for (let i = 0; i < filesList.length; i++) {
      const file = filesList[i]; const path = (file as any).webkitRelativePath || file.name;
      if (file.name === '.DS_Store' || file.name.startsWith('._')) continue;
      const content = await file.text(); uploadedFiles.push({ name: file.name, content, path });
    }
    if (uploadedFiles.length > 0) onFolderUpload(uploadedFiles);
    if (folderInputRef.current) folderInputRef.current.value = '';
  };

  const handleFileUploadChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = (re) => {
      const content = re.target?.result as string;
      const extension = '.' + file.name.split('.').pop();
      onFileUpload({ name: file.name.replace(extension, ''), content, extension, language: getLanguageFromExt(extension) });
    };
    reader.readAsText(file);
    if (individualFileInputRef.current) individualFileInputRef.current.value = '';
  };

  const buildTree = (): FileTreeNode => {
    const root: FileTreeNode = { name: 'root', path: 'root', files: [], children: {} };
    files.forEach(file => {
      if (!file.folder) { root.files.push(file); return; }
      const parts = file.folder.split('/'); let current = root; let currentPath = '';
      parts.forEach((part, index) => {
        currentPath = currentPath ? `${currentPath}/${part}` : part;
        if (!current.children[part]) current.children[part] = { name: part, path: currentPath, files: [], children: {} };
        current = current.children[part]; if (index === parts.length - 1) current.files.push(file);
      });
    });
    return root;
  };

  const renderFile = (file: ProjectFile, level: number) => {
    const isFileSelected = selectedIds.has(file.id);
    return (
      <button
        key={file.id} ref={el => { if (el) fileRefs.current[file.id] = el; }} draggable
        onDragStart={(e) => handleDragStart(e, 'file', file.id)}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey) { setSelectedIds(prev => { const n = new Set(prev); n.has(file.id) ? n.delete(file.id) : n.add(file.id); return n; }); }
          else onFileSelect(file.id);
        }}
        className={`w-full flex items-center gap-2 px-4 py-1.5 text-xs text-left transition-colors relative group outline-none ${isFileSelected ? 'bg-indigo-600/20' : activeFileId === file.id ? 'bg-[#21262d] text-indigo-400' : 'text-[#c9d1d9] hover:bg-[#21262d]'}`}
        style={{ paddingLeft: `${(level + 1) * 16}px` }}
      >
        <FileCode size={14} className={isFileSelected || activeFileId === file.id ? 'text-indigo-400' : 'text-[#8b949e]'} />
        <span className="truncate pr-8">{file.name}{file.extension}</span>
        <div className="absolute right-2 opacity-0 group-hover:opacity-100 flex items-center gap-1 transition-opacity">
            <button onClick={(e) => { e.stopPropagation(); setContextMenu({id: file.id, type: 'file', x: e.clientX - 10, y: e.clientY}); }} className="p-1 hover:bg-[#30363d] rounded text-[#8b949e] transition-all"><MoreVertical size={14} /></button>
        </div>
      </button>
    );
  };

  const renderTreeNode = (node: FileTreeNode, level: number = 0) => {
    const isRoot = node.path === 'root'; const isCollapsed = collapsedFolders[node.path]; const isSelected = selectedFolders.has(node.path); const isDropTarget = dropTarget === node.path;
    if (isRoot && isHistoryMode) return (
      <div key="history-flattened" className="flex flex-col">
        {Object.values(node.children).sort((a,b) => a.name.localeCompare(b.name)).map(child => renderTreeNode(child, 0))}
        {node.files.sort((a,b) => a.name.localeCompare(b.name)).map(file => renderFile(file, 0))}
      </div>
    );
    return (
      <div key={node.path} onDragOver={(e) => handleDragOver(e, node.path)} onDragLeave={handleDragLeave} onDrop={(e) => handleDrop(e, isRoot ? undefined : node.path)} className={`relative transition-all duration-200 ${isDropTarget ? 'm-1 ring-2 ring-dashed ring-indigo-500 rounded-lg bg-indigo-500/5' : ''}`}>
        <div className={`group flex items-center transition-colors relative ${isSelected ? 'bg-indigo-600/20 text-indigo-400' : 'text-[#8b949e] hover:bg-[#21262d]'}`} style={{ paddingLeft: `${Math.max(1, level) * 16}px` }}>
          <button ref={el => { if (el) folderRefs.current[node.path] = el; }} draggable={!isRoot} onDragStart={(e) => handleDragStart(e, 'folder', node.path)} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) { setSelectedFolders(prev => { const n = new Set(prev); n.has(node.path) ? n.delete(node.path) : n.add(node.path); return n; }); } else setCollapsedFolders(p => ({ ...p, [node.path]: !p[node.path] })); }} className="flex-1 flex items-center gap-2 py-2 px-4 text-xs overflow-hidden outline-none">
            {isCollapsed ? <ChevronRight size={14} className="shrink-0" /> : <ChevronDown size={14} className="shrink-0" />}
            {isRoot ? <FolderOpen size={14} className="text-blue-400 shrink-0" /> : <FolderArchive size={14} className="text-amber-500/70 shrink-0" />}
            <span className={`font-semibold uppercase tracking-widest text-[10px] truncate ${isSelected ? 'text-indigo-400' : ''}`}>{isRoot ? rootName : node.name}</span>
          </button>
          <div className="absolute right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button onClick={(e) => { e.stopPropagation(); onFolderPreview(isRoot ? null : node.path); }} className="p-1 hover:bg-indigo-500 hover:text-white rounded transition-all text-indigo-400" title="Activate Preview"><Play size={12} fill="currentColor" /></button>
            <button onClick={(e) => { e.stopPropagation(); setContextMenu({id: node.path, type: 'folder', x: e.clientX - 10, y: e.clientY}); }} className="p-1 hover:bg-[#30363d] rounded text-[#8b949e] transition-all"><MoreVertical size={14} /></button>
          </div>
        </div>
        {!isCollapsed && (
          <div className={`${!isRoot ? 'border-l border-[#30363d]/30' : ''}`} style={!isRoot ? { marginLeft: `${(level + 1) * 16}px` } : {}}>
            {Object.values(node.children).sort((a,b) => a.name.localeCompare(b.name)).map(child => renderTreeNode(child, level + 1))}
            {node.files.sort((a,b) => a.name.localeCompare(b.name)).map(file => renderFile(file, level))}
          </div>
        )}
      </div>
    );
  };

  const tree = buildTree(); const hasAnySelection = selectedIds.size > 0 || selectedFolders.size > 0;
  return (
    <div className="w-full h-full bg-[#0d1117] border-r border-[#30363d] flex flex-col shrink-0 overflow-y-auto overflow-x-hidden relative scroll-smooth no-scrollbar" onMouseDown={handleMouseDown} ref={explorerRef}>
      {selectionBox && <div className="absolute border border-indigo-500 bg-indigo-500/20 z-50 pointer-events-none rounded-sm" style={{ left: Math.min(selectionBox.x1, selectionBox.x2), top: Math.min(selectionBox.y1, selectionBox.y2), width: Math.abs(selectionBox.x2 - selectionBox.x1), height: Math.abs(selectionBox.y2 - selectionBox.y1) }} />}
      {contextMenu && (
        <div className="context-menu-area fixed bg-[#1c2128] border border-[#444c56] rounded-lg shadow-2xl z-[100] py-1.5 min-w-[160px]" style={{ top: Math.min(window.innerHeight - 100, contextMenu.y), left: Math.min(window.innerWidth - 170, contextMenu.x) }} onClick={e => e.stopPropagation()}>
          <button onClick={() => handleDownloadItem(contextMenu.type, contextMenu.id)} className="w-full px-4 py-2 text-xs flex items-center gap-3 text-[#adbac7] hover:bg-[#316dca] hover:text-white"><Download size={14} /> {contextMenu.type === 'file' ? 'Download File' : 'Download ZIP'}</button>
          <div className="h-[1px] bg-[#444c56] my-1 mx-2 opacity-50"></div>
          <button onClick={() => { if (contextMenu.type === 'file') onDeleteFiles([contextMenu.id]); else onDeleteFolder(contextMenu.id === 'root' ? null : contextMenu.id); setContextMenu(null); }} className="w-full px-4 py-2 text-xs flex items-center gap-3 text-[#ff6a69] hover:bg-[#ff6a69] hover:text-white"><Trash2 size={14} /> Delete</button>
        </div>
      )}
      <div className="h-10 flex items-center justify-between px-4 border-b border-[#30363d] bg-[#161b22] sticky top-0 z-10">
        <div className="flex items-center gap-2 text-[10px] font-bold text-[#8b949e] uppercase tracking-widest">Explorer {hasAnySelection && <span className="text-indigo-400">({selectedIds.size + selectedFolders.size})</span>}</div>
        <div className="flex items-center gap-0.5">
          <div className="relative" ref={addMenuRef}>
            <button onClick={() => setIsAddMenuOpen(!isAddMenuOpen)} className={`p-1.5 rounded transition-all ${isAddMenuOpen ? 'bg-indigo-600 text-white' : 'hover:bg-[#30363d] text-[#8b949e] hover:text-indigo-400'}`}><Plus size={16} /></button>
            {isAddMenuOpen && (
              <div className="absolute top-8 right-0 w-48 bg-[#1c2128] border border-[#444c56] rounded-lg shadow-2xl z-50 py-1">
                <button onClick={() => { setIsAddMenuOpen(false); setIsCreatingFolder(true); setNewNameInput("New Folder"); }} className="w-full flex items-center gap-2 px-3 py-2 text-[10px] font-bold text-[#adbac7] hover:bg-[#21262d] uppercase tracking-widest"><FolderPlus size={14} className="text-amber-500" /> New Folder</button>
                <button onClick={() => { setIsAddMenuOpen(false); folderInputRef.current?.click(); }} className="w-full flex items-center gap-2 px-3 py-2 text-[10px] font-bold text-[#adbac7] hover:bg-[#21262d] uppercase tracking-widest"><Upload size={14} className="text-emerald-500" /> Upload Folder</button>
                <button onClick={() => { setIsAddMenuOpen(false); individualFileInputRef.current?.click(); }} className="w-full flex items-center gap-2 px-3 py-2 text-[10px] font-bold text-[#adbac7] hover:bg-[#21262d] uppercase tracking-widest"><FileUp size={14} className="text-blue-400" /> Upload File</button>
              </div>
            )}
          </div>
          <div className="relative" ref={actionsMenuRef}><button onClick={() => setIsActionsMenuOpen(!isActionsMenuOpen)} className={`p-1.5 rounded transition-all ${isActionsMenuOpen ? 'bg-indigo-600 text-white' : 'hover:bg-[#30363d] text-[#8b949e] hover:text-indigo-400'}`}><MoreHorizontal size={16} /></button>
            {isActionsMenuOpen && (
              <div className="absolute top-8 right-0 w-48 bg-[#1c2128] border border-[#444c56] rounded-lg shadow-2xl z-50 py-1">
                <button onClick={() => { setSelectedIds(new Set(files.map(f => f.id))); const allFolders = new Set<string>(); const getPaths = (n: FileTreeNode) => { allFolders.add(n.path); Object.values(n.children).forEach(getPaths); }; getPaths(tree); setSelectedFolders(allFolders); setIsActionsMenuOpen(false); }} className="w-full flex items-center gap-2 px-3 py-2 text-[10px] font-bold text-[#adbac7] hover:bg-[#21262d] uppercase tracking-widest"><CheckCircle2 size={14} className="text-emerald-400" /> Select All</button>
                <button onClick={handleDeleteSelection} disabled={!hasAnySelection} className="w-full flex items-center gap-2 px-3 py-2 text-[10px] font-bold text-red-400 hover:bg-red-600 hover:text-white uppercase tracking-widest"><Trash2 size={14} /> Delete Selection</button>
              </div>
            )}
          </div>
          <button onClick={onCollapse} className="p-1.5 hover:bg-[#30363d] rounded text-[#8b949e] hover:text-white"><ChevronLeft size={16} /></button>
        </div>
      </div>
      <div className="flex-1 py-2">
        {isCreatingFolder && (
          <form onSubmit={handleCreateFolderSubmit} className="px-4 py-2 flex items-center gap-2 bg-[#21262d]/50 sticky top-10 z-10"><FolderPlus size={14} className="text-amber-500 shrink-0" /><input autoFocus className="bg-[#0d1117] border border-indigo-500 rounded px-2 py-0.5 text-xs text-[#c9d1d9] w-full focus:outline-none" value={newNameInput} onChange={(e) => setNewNameInput(e.target.value)} onBlur={() => { if (!newNameInput.trim()) setIsCreatingFolder(false); }} /></form>
        )}
        {renderTreeNode(tree)}
      </div>
      <input type="file" ref={individualFileInputRef} className="hidden" onChange={handleFileUploadChange} />
      <input type="file" ref={folderInputRef} className="hidden" /* @ts-ignore */ webkitdirectory="true" directory="true" multiple onChange={handleFolderUploadChange} />
    </div>
  );
};

export default FileExplorer;
