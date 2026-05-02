
import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage as MessageType, AIMode } from '../types';
import ChatMessage from './ChatMessage';
import { 
  Terminal, 
  Send, 
  ChevronUp, 
  ChevronDown, 
  Paperclip,
  Loader2, 
  Sparkles,
  Maximize2,
  Minimize2,
  Zap,
  Brain,
  X,
  FileCode
} from 'lucide-react';

interface ChatPanelProps {
  messages: MessageType[];
  isProcessing: boolean;
  onSendMessage: (input: string, image?: string, asset?: any) => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  currentMode: AIMode;
  onModeChange: (mode: AIMode) => void;
}

const ChatPanel: React.FC<ChatPanelProps> = ({ 
  messages, 
  isProcessing, 
  onSendMessage, 
  isOpen, 
  setIsOpen,
  currentMode,
  onModeChange
}) => {
  const [input, setInput] = useState('');
  const [isMaximized, setIsMaximized] = useState(false);
  const [showModeMenu, setShowModeMenu] = useState(false);
  const [pendingFile, setPendingFile] = useState<{name: string, content: string, type: 'image' | 'text'} | null>(null);
  
  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isProcessing]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() && !pendingFile) return;
    
    let finalInput = input;
    let imageBase64: string | undefined = undefined;

    if (pendingFile) {
      if (pendingFile.type === 'text') {
        finalInput = `Refactoring/Analyzing ${pendingFile.name}:\n\`\`\`\n${pendingFile.content}\n\`\`\`\n\nInstructions: ${input}`;
      } else {
        imageBase64 = pendingFile.content;
      }
    }

    onSendMessage(finalInput, imageBase64);
    setInput('');
    setPendingFile(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isImage = file.type.startsWith('image/');
    const isText = file.type.startsWith('text/') || 
                   /\.(js|ts|jsx|tsx|py|css|html|json|md|c|cpp|java|go|rs|rb|php)$/i.test(file.name);

    const reader = new FileReader();
    reader.onload = (re) => {
      const content = re.target?.result as string;
      setPendingFile({
        name: file.name,
        content: content,
        type: isImage ? 'image' : 'text'
      });
    };

    if (isImage) {
      reader.readAsDataURL(file);
    } else {
      reader.readAsText(file);
    }
    
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const panelHeight = !isOpen ? 'h-10' : isMaximized ? 'h-2/3' : 'h-1/3';

  return (
    <div className={`fixed bottom-0 left-0 right-0 ${panelHeight} bg-[#0d1117] border-t border-[#30363d] flex flex-col transition-all duration-300 z-40 shadow-[0_-10px_30px_rgba(0,0,0,0.5)]`}>
      <div 
        className="h-10 flex items-center justify-between px-6 bg-[#161b22] border-b border-[#30363d] cursor-pointer"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex items-center gap-3">
          <Terminal size={14} className="text-indigo-400" />
          <span className="text-[10px] font-black text-[#8b949e] uppercase tracking-[0.2em]">Intelligence Console</span>
          {messages.length > 0 && (
            <span className="px-1.5 py-0.5 rounded bg-[#21262d] text-[8px] text-[#8b949e]">{messages.length} signals</span>
          )}
        </div>
        
        <div className="flex items-center gap-3">
          {isOpen && (
            <button 
              onClick={(e) => { e.stopPropagation(); setIsMaximized(!isMaximized); }}
              className="p-1 hover:bg-[#21262d] rounded text-[#8b949e]"
            >
              {isMaximized ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>
          )}
          <button className="p-1 hover:bg-[#21262d] rounded text-[#8b949e]">
            {isOpen ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
          </button>
        </div>
      </div>

      {isOpen && (
        <>
          <div className="flex-1 overflow-y-auto p-6 scroll-smooth bg-[#0d1117]">
            <div className="max-w-4xl mx-auto space-y-4">
              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full opacity-20 py-12">
                   <Sparkles size={48} className="mb-4" />
                   <p className="text-sm font-bold uppercase tracking-widest italic text-center">Neural Link Established.<br/>Awaiting Instructions.</p>
                </div>
              )}
              {messages.map(msg => (
                <ChatMessage key={msg.id} message={msg} />
              ))}
              {isProcessing && (
                <div className="flex gap-4 p-4 animate-pulse">
                  <div className="w-8 h-8 rounded bg-[#21262d] flex items-center justify-center">
                    <Loader2 size={16} className="animate-spin text-indigo-400" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-[#21262d] rounded w-1/4"></div>
                    <div className="h-2 bg-[#21262d] rounded w-1/2"></div>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
          </div>

          <div className="p-4 bg-[#161b22] border-t border-[#30363d]">
            <div className="max-w-4xl mx-auto flex items-start gap-4">
              <div className="relative pt-0">
                <button 
                  onClick={() => setShowModeMenu(!showModeMenu)}
                  className={`w-11 h-11 rounded-xl bg-gradient-to-b from-[#30363d] to-[#21262d] border ${showModeMenu ? 'border-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.3)]' : 'border-[#484f58]'} flex items-center justify-center shrink-0 transition-all active:scale-95`}
                >
                  <div className="relative">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className={currentMode === AIMode.THINK ? 'text-purple-400' : 'text-[#8b949e]'}>
                      <path d="M12 21C16.9706 21 21 16.9706 21 12C21 7.02944 16.9706 3 12 3C7.02944 3 3 7.02944 3 12C3 16.9706 7.02944 21 12 21Z" stroke="currentColor" strokeWidth="1.5" />
                      <path d="M12 18V15" stroke="currentColor" strokeWidth="1.5" />
                      <path d="M12 7V9" stroke="currentColor" strokeWidth="1.5" />
                    </svg>
                    <div className={`absolute -top-1 -right-1 w-3 h-3 rounded-full border-2 border-[#161b22] flex items-center justify-center ${currentMode === AIMode.THINK ? 'bg-purple-500' : 'bg-emerald-500'}`}>
                      {currentMode === AIMode.THINK ? <Brain size={6} className="text-white" /> : <Zap size={6} className="text-white" />}
                    </div>
                  </div>
                </button>
                
                {showModeMenu && (
                  <div className="absolute bottom-full left-0 mb-3 w-40 bg-[#161b22] border border-[#30363d] rounded-xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-2">
                    <button 
                      onClick={() => { onModeChange(AIMode.FAST); setShowModeMenu(false); }}
                      className={`w-full px-4 py-3 flex items-center gap-3 text-xs font-bold transition-colors ${currentMode === AIMode.FAST ? 'bg-indigo-600 text-white' : 'text-[#8b949e] hover:bg-[#21262d]'}`}
                    >
                      <Zap size={14} className={currentMode === AIMode.FAST ? 'text-white' : 'text-yellow-400'} />
                      <span>FAST MODE</span>
                    </button>
                    <button 
                      onClick={() => { onModeChange(AIMode.THINK); setShowModeMenu(false); }}
                      className={`w-full px-4 py-3 flex items-center gap-3 text-xs font-bold transition-colors ${currentMode === AIMode.THINK ? 'bg-indigo-600 text-white' : 'text-[#8b949e] hover:bg-[#21262d]'}`}
                    >
                      <Brain size={14} className={currentMode === AIMode.THINK ? 'text-white' : 'text-purple-400'} />
                      <span>THINK MODE</span>
                    </button>
                  </div>
                )}
              </div>

              <form onSubmit={handleSubmit} className="flex-1 flex gap-3 items-start h-auto">
                <div className="flex-1 relative min-h-[44px] flex flex-wrap items-center bg-[#0d1117] border border-[#30363d] rounded-xl px-4 py-2 transition-all focus-within:ring-1 focus-within:ring-indigo-500/50">
                  {pendingFile && (
                    <div className="flex items-center gap-2 bg-[#21262d] border border-[#30363d] px-2 py-1 rounded-lg mb-1 mr-2 shrink-0 animate-in zoom-in-95">
                      {pendingFile.type === 'image' ? (
                        <div className="w-6 h-6 rounded overflow-hidden border border-[#484f58]">
                          <img src={pendingFile.content} className="w-full h-full object-cover" alt="Preview" />
                        </div>
                      ) : (
                        <FileCode size={14} className="text-indigo-400" />
                      )}
                      <span className="text-[10px] text-[#8b949e] truncate max-w-[80px]">{pendingFile.name}</span>
                      <button type="button" onClick={() => setPendingFile(null)} className="text-[#8b949e] hover:text-red-400 transition-colors">
                        <X size={12} />
                      </button>
                    </div>
                  )}
                  
                  <input 
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={pendingFile ? "Describe how to use this file..." : "Send a message, @file or mention CONSOLE..."}
                    className="flex-1 min-w-[150px] bg-transparent text-sm focus:outline-none placeholder:text-[#484f58] py-1"
                    disabled={isProcessing}
                  />

                  <button 
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="p-1.5 text-[#8b949e] hover:text-white transition-colors ml-auto"
                    title="Upload image or code"
                  >
                    <Paperclip size={18} />
                  </button>
                  
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    onChange={handleFileChange} 
                    accept="image/*,text/*,.js,.ts,.jsx,.tsx,.py,.css,.html,.json,.md,.c,.cpp,.java,.go,.rs,.rb,.php"
                  />
                </div>

                <button 
                  type="submit"
                  disabled={isProcessing || (!input.trim() && !pendingFile)}
                  className="w-11 h-11 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 text-white rounded-xl shadow-xl transition-all active:scale-95 flex items-center justify-center shrink-0"
                >
                  <Send size={18} />
                </button>
              </form>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default ChatPanel;
