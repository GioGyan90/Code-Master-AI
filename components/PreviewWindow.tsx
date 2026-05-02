
import React, { useEffect, useState, useRef } from 'react';
import { 
  ChevronRight, 
  RotateCcw, 
  Box, 
  Sparkles, 
  X, 
  ExternalLink, 
  Terminal, 
  AlertCircle,
  Copy,
  Check,
  BrainCircuit
} from 'lucide-react';

interface PreviewWindowProps {
  code: string;
  isOpen: boolean;
  onClose: () => void;
  assetUrl?: string;
  isStandalone?: boolean;
  onAnalyzeLogs?: (logs: string) => void;
  onLogsChange?: (logs: {message: string, type: string, time: string}[]) => void;
}

const PreviewWindow: React.FC<PreviewWindowProps> = ({ 
  code, 
  isOpen, 
  onClose, 
  assetUrl, 
  isStandalone = true,
  onAnalyzeLogs,
  onLogsChange
}) => {
  const [iframeKey, setIframeKey] = useState(0);
  const [activeTab, setActiveTab] = useState<'preview' | 'console'>('preview');
  const [logs, setLogs] = useState<{message: string, type: 'error' | 'warn' | 'log', time: string}[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const reload = () => {
    setIframeKey(prev => prev + 1);
    setLogs([]);
    onLogsChange?.([]);
  };

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'iframe-error') {
        const newLog = {
          message: event.data.message,
          type: 'error' as const,
          time: new Date().toLocaleTimeString()
        };
        setLogs(prev => {
            const updated = [...prev, newLog];
            onLogsChange?.(updated);
            return updated;
        });
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onLogsChange]);

  const generateSrcDoc = (content: string) => {
    const isHtml = /<[a-z][\s\S]*>/i.test(content);
    const modelInjection = assetUrl ? `window.UPLOADED_MODEL_URL = "${assetUrl}";` : "";
    
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <script src="https://cdn.tailwindcss.com"></script>
          <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
          <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js"></script>
          <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js"></script>
          <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>
          <script>
            // Override console.error to catch more errors
            const oldError = console.error;
            console.error = function(...args) {
              window.parent.postMessage({
                type: 'iframe-error',
                message: args.map(a => typeof a === 'object' ? JSON.stringify(a) : a).join(' ')
              }, '*');
              oldError.apply(console, args);
            };

            window.onerror = function(message, source, lineno, colno, error) {
              window.parent.postMessage({
                type: 'iframe-error',
                message: message + ' (line ' + lineno + ')'
              }, '*');
              return false;
            };
            ${modelInjection}
          </script>
          <style>
            body { 
              margin: 0; 
              background: #0d1117; 
              color: #f8fafc; 
              overflow-x: hidden; 
              overflow-y: auto; 
              font-family: sans-serif; 
              min-height: 100vh;
            }
            canvas { display: block; }
            ::-webkit-scrollbar { width: 6px; }
            ::-webkit-scrollbar-track { background: #0d1117; }
            ::-webkit-scrollbar-thumb { background: #30363d; border-radius: 10px; }
          </style>
        </head>
        <body>
          <div id="ui"></div>
          ${isHtml ? content : `<script type="module">${content}</script>`}
        </body>
      </html>
    `;
  };

  const copyLog = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleDeepAnalyze = () => {
    if (logs.length === 0) return;
    const logSummary = logs.map(l => `[${l.time}] ${l.type.toUpperCase()}: ${l.message}`).join('\n');
    onAnalyzeLogs?.(logSummary);
  };

  const openInNewWindow = () => {
    const newWindow = window.open('', '_blank');
    if (newWindow) {
      newWindow.document.write(generateSrcDoc(code));
      newWindow.document.close();
    }
  };

  if (!isOpen) return null;

  return (
    <div className={isStandalone ? 
      "fixed inset-y-0 right-0 w-full lg:w-1/2 bg-[#0d1117] border-l border-[#30363d] shadow-2xl flex flex-col z-50 transition-all" : 
      "flex-1 flex flex-col bg-black overflow-hidden border-l border-[#30363d]"
    }>
      <div className="h-10 flex items-center justify-between px-4 border-b border-[#30363d] bg-[#161b22] shrink-0">
        <div className="flex items-center gap-1 h-full">
          <button 
            onClick={() => setActiveTab('preview')}
            className={`h-full px-3 flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest transition-all border-b-2 ${activeTab === 'preview' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-[#8b949e] hover:text-[#c9d1d9]'}`}
          >
            <Box size={12} /> Preview
          </button>
          <button 
            onClick={() => setActiveTab('console')}
            className={`h-full px-3 flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest transition-all border-b-2 ${activeTab === 'console' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-[#8b949e] hover:text-[#c9d1d9]'}`}
          >
            <Terminal size={12} /> Console
            {logs.some(l => l.type === 'error') && <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>}
          </button>
        </div>
        
        <div className="flex items-center gap-1">
          {activeTab === 'console' && logs.length > 0 && (
            <button 
              onClick={handleDeepAnalyze}
              className="flex items-center gap-1.5 px-2 py-1 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 rounded text-[9px] font-black uppercase transition-all mr-2 group"
              title="AI Troubleshoot"
            >
              <BrainCircuit size={12} className="group-hover:animate-pulse" /> Analyze
            </button>
          )}
          <button onClick={openInNewWindow} className="p-1.5 hover:bg-[#21262d] rounded text-[#8b949e]" title="External View">
            <ExternalLink size={14} />
          </button>
          <button onClick={reload} className="p-1.5 hover:bg-[#21262d] rounded text-[#8b949e]" title="Refresh">
            <RotateCcw size={14} />
          </button>
          {isStandalone && (
            <button onClick={onClose} className="p-1.5 hover:text-red-500 rounded text-[#8b949e]">
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 bg-black relative overflow-hidden">
        {activeTab === 'preview' ? (
          code ? (
            <iframe
              key={iframeKey}
              ref={iframeRef}
              title="Sandbox Runtime"
              srcDoc={generateSrcDoc(code)}
              className="w-full h-full border-none bg-[#0d1117]"
              sandbox="allow-scripts allow-modals allow-forms allow-popups allow-same-origin"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0d1117] text-[#484f58]">
              <Sparkles size={48} className="mb-4 opacity-5 animate-pulse" />
              <p className="text-[10px] font-black uppercase tracking-[0.2em]">Runtime Idle</p>
            </div>
          )
        ) : (
          <div className="w-full h-full bg-[#0d1117] p-4 overflow-y-auto font-mono text-xs select-text selection:bg-indigo-500/30">
            {logs.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-[#484f58] opacity-50 select-none">
                <Terminal size={32} className="mb-2" />
                <p>Console is clean</p>
              </div>
            ) : (
              <div className="space-y-1.5">
                {logs.map((log, i) => (
                  <div key={i} className={`group flex flex-col gap-1 p-2 rounded-lg border border-transparent transition-all ${log.type === 'error' ? 'bg-red-500/5 hover:border-red-500/20' : 'hover:bg-[#21262d]'}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[#484f58] font-bold">[{log.time}]</span>
                        {log.type === 'error' && <AlertCircle size={12} className="text-red-400 shrink-0" />}
                        <span className={`text-[10px] font-black uppercase tracking-widest ${log.type === 'error' ? 'text-red-400' : 'text-indigo-400'}`}>
                          {log.type}
                        </span>
                      </div>
                      <button 
                        onClick={() => copyLog(log.message, i)}
                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-white/10 rounded transition-all text-[#8b949e]"
                      >
                        {copiedIndex === i ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                      </button>
                    </div>
                    <span className={`break-all leading-relaxed ${log.type === 'error' ? 'text-red-300' : 'text-[#c9d1d9]'}`}>
                      {log.message}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PreviewWindow;
