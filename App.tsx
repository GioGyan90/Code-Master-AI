
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { geminiService } from './services/geminiService';
import { AIMode, ChatMessage as MessageType, ProjectFile, Project } from './types';
import Sidebar from './components/Sidebar';
import FileExplorer from './components/FileExplorer';
import Editor from './components/Editor';
import PreviewWindow from './components/PreviewWindow';
import ChatPanel from './components/ChatPanel';
import { 
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Globe,
  Wand2,
  Search,
  Binary,
  CheckCircle2,
  Scissors
} from 'lucide-react';

const HISTORY_PROJECT_ID = 'system-archive-history';

type HealingPhase = 'IDLE' | 'REFACTORING' | 'CONSOLE_REPAIR' | 'SEARCH_FIX' | 'LOGIC_ANALYSIS' | 'PRUNING' | 'COMPLETED';

const App: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageType[]>([]);
  const [currentMode, setCurrentMode] = useState<AIMode>(AIMode.FAST);
  const [isProcessing, setIsProcessing] = useState(false);
  const [requiresKey, setRequiresKey] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(true);

  // Healing Engine States
  const [autoFixCount, setAutoFixCount] = useState(0);
  const [healingPhase, setHealingPhase] = useState<HealingPhase>('IDLE');
  const [lastUserPrompt, setLastUserPrompt] = useState("");
  const [isAutoFixing, setIsAutoFixing] = useState(false);

  const [isExplorerVisible, setIsExplorerVisible] = useState(true);
  const [isPreviewVisible, setIsPreviewVisible] = useState(true);
  const [explorerWidth, setExplorerWidth] = useState(260);
  const [previewWidth, setPreviewWidth] = useState(450);
  const [currentConsoleLogs, setCurrentConsoleLogs] = useState<{message: string, type: string, time: string}[]>([]);
  
  const isResizingExplorer = useRef(false);
  const isResizingPreview = useRef(false);

  const activeProject = projects.find(p => p.id === activeProjectId);
  const activeFile = files.find(f => f.id === activeFileId);
  const currentProjectFiles = files.filter(f => f.projectId === activeProjectId);
  const filteredMessages = messages.filter(m => !m.projectId || m.projectId === activeProjectId);

  useEffect(() => {
    const checkKey = async () => {
      const aistudio = (window as any).aistudio;
      if (aistudio && typeof aistudio.hasSelectedApiKey === 'function') {
        const hasKey = await aistudio.hasSelectedApiKey();
        setRequiresKey(!hasKey);
      }
    };
    checkKey();
  }, []);

  // --- Optimized Autonomous Healing Loop ---
  useEffect(() => {
    if (isProcessing || isAutoFixing || healingPhase === 'COMPLETED') return;

    const errors = currentConsoleLogs.filter(l => l.type === 'error');
    if (errors.length > 0) {
      const timer = setTimeout(() => {
        if (autoFixCount === 0) {
          handleAutoFix(errors);
        } else if (autoFixCount < 3) {
          handleAlternativePivotFix(errors);
        } else if (healingPhase !== 'LOGIC_ANALYSIS') {
          handleDeepReasoningPivot(errors);
        }
      }, 3000);
      return () => clearTimeout(timer);
    } else if (autoFixCount > 0 && !isProcessing) {
      setHealingPhase('COMPLETED');
    }
  }, [currentConsoleLogs, isProcessing, isAutoFixing, autoFixCount, healingPhase]);

  const handleAutoFix = async (errors: {message: string, type: string, time: string}[]) => {
    setIsAutoFixing(true);
    setHealingPhase('CONSOLE_REPAIR');
    const logSummary = errors.map(l => `[${l.time}] ERROR: ${l.message}`).join('\n');
    const fixPrompt = `[HEALING PASS 1]: Syntax Check\nErrors detected:\n\n${logSummary}\n\nTASK:\n1. Fix these errors.\n2. ASSESSMENT: If an 'Uncaught SyntaxError' is found in non-essential code, PRUNE it (delete it) to save the main application flow.`;
    setAutoFixCount(prev => prev + 1);
    await handleSendMessage(fixPrompt, undefined, undefined, true, AIMode.FAST, true);
    setIsAutoFixing(false);
  };

  const handleAlternativePivotFix = async (errors: {message: string, type: string, time: string}[]) => {
    setIsAutoFixing(true);
    setHealingPhase('SEARCH_FIX');
    const logSummary = errors.map(l => l.message).join('\n');
    const fixPrompt = `[HEALING PASS ${autoFixCount + 1}]: INTELLIGENT PIVOT & CLEANUP\nPrevious repair attempt failed. Error persists:\n\n${logSummary}\n\nTASK:\n1. Search for a stable alternative library or pattern.\n2. PRUNING: If the failing code is non-critical for the page logic, DELETE it to restore stability.`;
    setAutoFixCount(prev => prev + 1);
    await handleSendMessage(fixPrompt, undefined, undefined, true, AIMode.SEARCH, true);
    setIsAutoFixing(false);
  };

  const handleDeepReasoningPivot = async (errors: {message: string, type: string, time: string}[]) => {
    setIsAutoFixing(true);
    setHealingPhase('LOGIC_ANALYSIS');
    const logSummary = errors.map(l => `[${l.time}] ERROR: ${l.message}`).join('\n');
    const logicPrompt = `[DEEP ANALYSIS PIVOT]\nSystem integrity at risk. Error:\n\n${logSummary}\n\nTASK: Analyze architectural impact. If this error blocks the entire application and is non-essential, REMOVE the offending modules entirely and refactor for stability.`;
    await handleSendMessage(logicPrompt, undefined, undefined, true, AIMode.THINK, true);
    setIsAutoFixing(false);
    setHealingPhase('COMPLETED');
  };

  const archiveCurrentWorkspace = () => {
    const currentWorkspace = projects.find(p => p.id !== HISTORY_PROJECT_ID);
    if (!currentWorkspace) return;
    const now = new Date();
    const timestamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    const archiveFolderName = `${currentWorkspace.title} [${timestamp}]`;
    setFiles(prev => prev.map(f => {
      if (f.projectId === currentWorkspace.id) {
        const relativePath = f.folder || '';
        return { ...f, projectId: HISTORY_PROJECT_ID, folder: archiveFolderName + (relativePath ? `/${relativePath}` : '') };
      }
      return f;
    }));
    setProjects(prev => prev.filter(p => p.id === HISTORY_PROJECT_ID));
  };

  const ensureActiveProject = (defaultTitle: string = "Upload Project"): string => {
    if (activeProjectId && activeProjectId !== HISTORY_PROJECT_ID) return activeProjectId;
    const newId = Date.now().toString();
    const newProject: Project = { id: newId, title: defaultTitle, description: "Local Workspace", theme: "Custom", createdAt: Date.now(), lastModified: Date.now() };
    setProjects(prev => [...prev, newProject]);
    setActiveProjectId(newId);
    return newId;
  };

  const handleFileUpload = (fileData: { name: string, content: string, extension: string, language: string }) => {
    const projectId = ensureActiveProject();
    const newFile: ProjectFile = {
      id: Math.random().toString(36).substr(2, 9),
      projectId,
      name: fileData.name,
      content: fileData.content,
      extension: fileData.extension,
      language: fileData.language,
      lastModified: Date.now()
    };
    setFiles(prev => [...prev, newFile]);
    setActiveFileId(newFile.id);
  };

  const handleFolderUpload = (uploadedFiles: { name: string, content: string, path: string }[]) => {
    const projectId = ensureActiveProject();
    const newProjectFiles: ProjectFile[] = uploadedFiles.map(f => {
      const pathParts = f.path.split('/');
      pathParts.pop();
      if (pathParts.length > 0) pathParts.shift();
      const folder = pathParts.length > 0 ? pathParts.join('/') : undefined;
      const extension = '.' + f.name.split('.').pop();
      const name = f.name.replace(extension, '');
      return {
        id: Math.random().toString(36).substr(2, 9),
        projectId,
        name,
        content: f.content,
        extension,
        language: 'javascript',
        folder,
        lastModified: Date.now()
      };
    });
    setFiles(prev => [...prev, ...newProjectFiles]);
    if (newProjectFiles.length > 0) setActiveFileId(newProjectFiles[0].id);
  };

  const handleNewProject = () => {
    archiveCurrentWorkspace();
    setActiveProjectId(null);
    setActiveFileId(null);
    setMessages([]);
    setAutoFixCount(0);
    setHealingPhase('IDLE');
  };

  const handleUpdateFileCode = (newCode: string) => {
    if (!activeFileId) return;
    setFiles(prev => prev.map(f => f.id === activeFileId ? { ...f, content: newCode, lastModified: Date.now() } : f));
  };

  const processAIResponse = (text: string, userPrompt: string, asset?: any) => {
    const codeBlockRegex = /(?:[#*]*\s*(?:File|Path):\s*([a-zA-Z0-9._\-/]+)[#*]*\s*)?```(html|javascript|js|css|typescript|ts|jsx|tsx|json|markdown|md|python|py)?([\s\S]*?)```/gi;
    let match;
    const newFilesBatch: ProjectFile[] = [];

    while ((match = codeBlockRegex.exec(text)) !== null) {
      const filePathHint = match[1];
      const lang = (match[2] || 'js').toLowerCase();
      const content = match[3].trim();
      
      let extension = `.${lang === 'javascript' || lang === 'js' ? 'js' : lang === 'typescript' || lang === 'ts' ? 'ts' : lang}`;
      if (lang === 'jsx') extension = '.jsx';
      if (lang === 'tsx') extension = '.tsx';
      if (lang === 'html') extension = '.html';
      if (lang === 'css') extension = '.css';
      if (lang === 'markdown' || lang === 'md') extension = '.md';
      
      let name = '';
      let folder = undefined;
      
      if (filePathHint) {
        const normalizedPath = filePathHint.replace(/^[./]+/, '');
        const parts = normalizedPath.split('/');
        const fileNameWithExt = parts.pop() || '';
        const realExt = '.' + fileNameWithExt.split('.').pop();
        name = fileNameWithExt.replace(realExt, '');
        extension = realExt;
        folder = parts.length > 0 ? parts.join('/') : undefined;
      } else {
        name = `logic_module_${newFilesBatch.length + 1}`;
      }
      
      newFilesBatch.push({ 
        id: (Date.now() + Math.random()).toString(), 
        projectId: '', 
        name, 
        language: lang, 
        extension, 
        content, 
        lastModified: Date.now(), 
        folder 
      });
    }

    if (newFilesBatch.length === 0) return activeProjectId;

    const historyExists = projects.some(p => p.id === HISTORY_PROJECT_ID);
    if (!historyExists) {
      setProjects(prev => [...prev, { id: HISTORY_PROJECT_ID, title: "Archive", description: "Storage", theme: "Archive", createdAt: Date.now(), lastModified: Date.now() }]);
    }
    if (activeProjectId && activeProjectId !== HISTORY_PROJECT_ID) archiveCurrentWorkspace();

    const targetProjectId = Date.now().toString();
    const newProject: Project = { id: targetProjectId, title: userPrompt.slice(0, 30).trim() || "AI Project", description: "Engineered Workspace", theme: "Dev", createdAt: Date.now(), lastModified: Date.now() };
    setProjects(prev => [...prev.filter(p => p.id === HISTORY_PROJECT_ID), newProject]);
    setActiveProjectId(targetProjectId);

    const finalizedFiles = newFilesBatch.map(f => ({ ...f, projectId: targetProjectId! }));
    setFiles(prev => [...prev, ...finalizedFiles]);
    
    const readme = finalizedFiles.find(f => f.name.toLowerCase() === 'readme');
    const indexHtml = finalizedFiles.find(f => f.folder === 'public' && f.name.toLowerCase() === 'index' && f.extension === '.html');
    setActiveFileId(readme ? readme.id : (indexHtml ? indexHtml.id : finalizedFiles[0].id));
    setIsPreviewVisible(true);
    return targetProjectId;
  };

  const handleSendMessage = async (input: string, image?: string, asset?: any, isHealing: boolean = false, overrideMode?: AIMode, shouldExtractFiles: boolean = true) => {
    if (!input.trim() && !image && !asset) return;
    if (!isHealing) { setLastUserPrompt(input); setAutoFixCount(0); setHealingPhase('IDLE'); }
    
    let enrichedInput = input;
    if (!isHealing && shouldExtractFiles) {
      enrichedInput = `[USER REQUEST]:\n${input}\n\n[MANDATE]: Threshold Check: If the implementation is estimated < 500 lines, provide a SINGLE self-contained 'public/index.html'. Otherwise, strictly separate into 'public/' and 'src/'. Ensure index.html is clean in separated mode.`;
    }

    const userMsg: MessageType = { id: Date.now().toString(), role: 'user', content: input, timestamp: Date.now(), image, asset, projectId: activeProjectId || undefined };
    if (!isHealing) setMessages(prev => [...prev, userMsg]);
    setIsProcessing(true);
    
    try {
      let context = "";
      const currentWorks = files.filter(f => f.projectId === activeProjectId);
      if (currentWorks.length > 0) {
        context = `\n\n[PROJECT CONTEXT]:\n` + currentWorks.map(f => `File: ${f.folder ? f.folder + '/' : ''}${f.name}${f.extension}\n\`\`\`${f.language}\n${f.content}\n\`\`\``).join('\n');
      }
      const response = await geminiService.generateResponse(enrichedInput + context, overrideMode || currentMode, image);
      
      let finalProjectId = activeProjectId;
      if (shouldExtractFiles) {
        finalProjectId = processAIResponse(response.text, isHealing ? lastUserPrompt : input, asset);
      }

      const assistantMsg: MessageType = { id: (Date.now() + 1).toString(), role: 'assistant', content: response.text, mode: overrideMode || currentMode, timestamp: Date.now(), sources: response.sources, projectId: finalProjectId || undefined };
      setMessages(prev => [...prev, assistantMsg]);
    } catch (error: any) {
      setMessages(prev => [...prev, { id: Date.now().toString(), role: 'assistant', content: `Error: ${error.message}`, timestamp: Date.now() }]);
    } finally {
      setIsProcessing(false);
    }
  };

  const getPreviewCode = () => {
    const allProjFiles = currentProjectFiles;
    if (!allProjFiles.length) return "";
    
    let htmlEntry = allProjFiles.find(f => f.folder === 'public' && f.name.toLowerCase() === 'index' && f.extension === '.html');
    if (!htmlEntry) htmlEntry = allProjFiles.find(f => !f.folder && f.name.toLowerCase() === 'index' && f.extension === '.html');
    if (!htmlEntry) htmlEntry = allProjFiles.find(f => f.extension === '.html');

    if (!htmlEntry) return "";

    const jsFiles = allProjFiles.filter(f => ['.js', '.ts', '.jsx', '.tsx'].includes(f.extension));
    const cssFiles = allProjFiles.filter(f => f.extension === '.css');
    
    const jsBundle = jsFiles.map(f => `// File: ${f.folder ? f.folder + '/' : ''}${f.name}${f.extension}\n${f.content}`).join('\n\n');
    const cssBundle = cssFiles.map(f => f.content).join('\n');
    
    let combined = htmlEntry.content;
    combined = combined.replace(/<script\b[^>]*src=["'][^"']*["'][^>]*><\/script>/gi, '');
    combined = combined.replace(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi, '');

    if (cssBundle) {
      const styleTag = `<style>${cssBundle}</style>`;
      combined = combined.includes('</head>') ? combined.replace('</head>', `${styleTag}</head>`) : styleTag + combined;
    }

    if (jsBundle) {
      const scriptTag = `<script type="module">${jsBundle}</script>`;
      combined = combined.includes('</body>') ? combined.replace('</body>', `${scriptTag}</body>`) : combined + scriptTag;
    }
    
    return combined;
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isResizingExplorer.current) setExplorerWidth(Math.max(150, Math.min(500, e.clientX - 64)));
    if (isResizingPreview.current) setPreviewWidth(Math.max(200, Math.min(window.innerWidth / 1.5, window.innerWidth - e.clientX)));
  }, []);

  const stopResizing = useCallback(() => { isResizingExplorer.current = false; isResizingPreview.current = false; document.body.style.cursor = 'default'; }, []);

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', stopResizing);
    return () => { window.removeEventListener('mousemove', handleMouseMove); window.removeEventListener('mouseup', stopResizing); };
  }, [handleMouseMove, stopResizing]);

  return (
    <div className="flex h-screen w-full bg-[#0d1117] overflow-hidden text-[#c9d1d9] font-sans select-none">
      <Sidebar projects={projects} activeProjectId={activeProjectId} onProjectSelect={setActiveProjectId} onNewProject={handleNewProject} onClearHistory={() => { setProjects([]); setFiles([]); setMessages([]); setActiveProjectId(null); }} />

      <div className="flex-1 flex flex-col relative min-w-0">
        <header className="h-12 border-b border-[#30363d] bg-[#161b22] flex items-center justify-between px-4 z-30 shrink-0">
          <div className="flex items-center gap-4 text-xs font-semibold">
            <button onClick={() => setIsExplorerVisible(!isExplorerVisible)} className={`p-1.5 rounded ${isExplorerVisible ? 'text-indigo-400 bg-indigo-500/10' : 'text-[#8b949e]'}`}>
              {isExplorerVisible ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
            </button>
            <div className="flex items-center gap-2 px-2 py-1 bg-[#21262d] rounded border border-[#30363d]">
              <Globe size={14} className="text-blue-400" />
              <span>{activeProject ? activeProject.title : 'Sandbox'}</span>
            </div>
            {isAutoFixing && (
              <span className="flex items-center gap-1.5 px-2 py-0.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded text-[9px] font-bold uppercase animate-pulse">
                {healingPhase === 'CONSOLE_REPAIR' ? <Wand2 size={10} /> : healingPhase === 'SEARCH_FIX' ? <Search size={10} /> : healingPhase === 'PRUNING' ? <Scissors size={10} /> : <Binary size={10} />}
                {healingPhase} (Pass {autoFixCount})
              </span>
            )}
            {!isAutoFixing && healingPhase === 'COMPLETED' && <span className="flex items-center gap-1.5 px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded text-[9px] font-black uppercase"><CheckCircle2 size={12} /> Autonomous Guard</span>}
          </div>
          <div className="flex items-center gap-4">
            {requiresKey && <button onClick={async () => { const aistudio = (window as any).aistudio; if (aistudio) { await aistudio.openSelectKey(); setRequiresKey(false); } }} className="px-3 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-500 rounded text-[10px] font-bold uppercase">Key Required</button>}
            <button onClick={() => setIsPreviewVisible(!isPreviewVisible)} className={`p-1.5 rounded ${isPreviewVisible ? 'text-indigo-400 bg-indigo-500/10' : 'text-[#8b949e]'}`}>
              {isPreviewVisible ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
            </button>
          </div>
        </header>

        <div className="flex-1 flex overflow-hidden relative">
          {isExplorerVisible && (
            <div style={{ width: explorerWidth }} className="flex shrink-0">
              <FileExplorer 
                files={currentProjectFiles} 
                activeFileId={activeFileId} 
                onFileSelect={setActiveFileId} 
                onDeleteFiles={(ids) => setFiles(p => p.filter(f => !ids.includes(f.id)))} 
                onDeleteFolder={(f) => setFiles(p => p.filter(file => file.folder !== f))} 
                onRenameFolder={() => {}} 
                onMoveFile={(id, f) => setFiles(p => p.map(file => file.id === id ? { ...file, folder: f } : file))} 
                onMoveFolder={() => {}} 
                onAddFolder={(folderName) => {
                  const projectId = ensureActiveProject();
                  const dummyFile: ProjectFile = { id: Math.random().toString(36).substr(2, 9), projectId, name: '.keep', content: '', extension: '', language: 'text', folder: folderName, lastModified: Date.now() };
                  setFiles(prev => [...prev, dummyFile]);
                }} 
                onFileUpload={handleFileUpload} 
                onFolderUpload={handleFolderUpload} 
                onFolderPreview={() => {}} 
                onCollapse={() => setIsExplorerVisible(false)} 
                isHistoryMode={activeProjectId === HISTORY_PROJECT_ID} 
                rootName={activeProject?.title} 
              />
              <div className="w-1 cursor-col-resize hover:bg-indigo-500/50 transition-colors" onMouseDown={() => { isResizingExplorer.current = true; document.body.style.cursor = 'col-resize'; }} />
            </div>
          )}
          <div className="flex-1 flex flex-col bg-[#0d1117] min-w-0">
            <Editor file={activeFile} onCodeChange={handleUpdateFileCode} logs={currentConsoleLogs} />
          </div>
          {isPreviewVisible && (
            <div style={{ width: previewWidth }} className="flex shrink-0">
              <div className="w-1 cursor-col-resize hover:bg-indigo-500/50 transition-colors" onMouseDown={() => { isResizingPreview.current = true; document.body.style.cursor = 'col-resize'; }} />
              <PreviewWindow 
                code={getPreviewCode()} 
                isOpen={true} 
                onClose={() => setIsPreviewVisible(false)} 
                assetUrl={messages.find(m => m.asset?.url)?.asset?.url} 
                isStandalone={false} 
                onAnalyzeLogs={(l) => {
                  setIsChatOpen(true);
                  handleSendMessage(`Diagnostic Analysis:\n${l}\n\nTask: Assess if these SyntaxErrors impact core logic. If not, suggest pruning or deleting the broken parts.`, undefined, undefined, false, AIMode.SEARCH, false);
                }} 
                onLogsChange={setCurrentConsoleLogs} 
              />
            </div>
          )}
        </div>
        <ChatPanel messages={filteredMessages} isProcessing={isProcessing || isAutoFixing} onSendMessage={handleSendMessage} isOpen={isChatOpen} setIsOpen={setIsChatOpen} currentMode={currentMode} onModeChange={setCurrentMode} />
      </div>
    </div>
  );
};

export default App;
