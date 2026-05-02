
import React, { useState } from 'react';
import { ChatMessage as MessageType, AIMode } from '../types';
import { Bot, User, Globe, Brain, Zap, Image as ImageIcon, ExternalLink, Play, Download, Box, ChevronDown, ChevronRight } from 'lucide-react';
// @ts-ignore
import Prism from 'prismjs';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-markup';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-python';

interface ChatMessageProps {
  message: MessageType;
  onRunCode?: (code: string) => void;
}

// Add simple TextScript highlighting support
Prism.languages.textscript = {
    'comment': /\/\/.*/,
    'string': {
        pattern: /(["'])(?:\\(?:\r\n|[\s\S])|(?!\1)[^\\\r\n])*\1/,
        greedy: true
    },
    'keyword': /\b(?:if|else|while|for|return|break|continue|func|var|let|const|import|export|from|new|class|extends|super)\b/,
    'boolean': /\b(?:true|false|null|undefined)\b/,
    'number': /\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b/,
    'operator': /[-+*/%&|^!<>]=?|&&|\|\|/,
    'punctuation': /[()\[\]{},.:]/
};

const ChatMessage: React.FC<ChatMessageProps> = ({ message, onRunCode }) => {
  const isAssistant = message.role === 'assistant';
  const [isCollapsed, setIsCollapsed] = useState(false);

  const getModeIcon = () => {
    switch (message.mode) {
      case AIMode.FAST: return <Zap size={14} className="text-yellow-400" />;
      case AIMode.THINK: return <Brain size={14} className="text-purple-400" />;
      case AIMode.SEARCH: return <Globe size={14} className="text-blue-400" />;
      case AIMode.ANALYZE: return <ImageIcon size={14} className="text-green-400" />;
      default: return null;
    }
  };

  const codeRegex = /```(html|javascript|js|css|json|typescript|ts|python|py|textscript|tsf)?([\s\S]*?)```/gi;
  
  const handleDownload = (lang: string, code: string) => {
    const extensions: Record<string, string> = {
      html: 'html', js: 'js', javascript: 'js', json: 'json', css: 'css', ts: 'ts', typescript: 'ts', py: 'py', python: 'py', tsf: 'tsf', textscript: 'tsf', txt: 'txt'
    };
    const ext = extensions[lang] || 'txt';
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gio_export_${Date.now()}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const renderContent = () => {
    const parts = [];
    let lastIndex = 0;
    let match;

    codeRegex.lastIndex = 0;

    while ((match = codeRegex.exec(message.content)) !== null) {
      if (match.index > lastIndex) {
        parts.push(
          <div key={`text-${match.index}`} className="whitespace-pre-wrap leading-relaxed mb-4">
            {message.content.substring(lastIndex, match.index)}
          </div>
        );
      }

      const rawLang = (match[1] || 'javascript').toLowerCase();
      const lang = rawLang === 'tsf' ? 'textscript' : rawLang;
      const code = match[2].trim();
      const prismLang = Prism.languages[lang] || Prism.languages.javascript;
      const highlighted = Prism.highlight(code, prismLang, lang);

      parts.push(
        <div key={`code-${match.index}`} className="relative group my-4 rounded-xl overflow-hidden border border-[#30363d] bg-[#0d1117]">
          <div className="flex items-center justify-between px-4 py-2 bg-[#161b22] border-b border-[#30363d]">
            <span className="text-[10px] font-bold text-[#8b949e] uppercase tracking-widest">{lang}</span>
            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button 
                onClick={() => handleDownload(lang, code)}
                className="p-1.5 hover:bg-[#21262d] rounded text-[#8b949e] transition-colors"
                title="Download"
              >
                <Download size={14} />
              </button>
              {onRunCode && (lang === 'html' || lang === 'js' || lang === 'javascript') && (
                <button 
                  onClick={() => onRunCode(code)}
                  className="flex items-center gap-1.5 px-2 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 rounded text-[9px] font-bold uppercase transition-all"
                >
                  <Play size={10} fill="currentColor" /> Render
                </button>
              )}
            </div>
          </div>
          <pre className="p-4 overflow-x-auto text-sm fira-code">
            <code 
              className={`language-${lang}`}
              dangerouslySetInnerHTML={{ __html: highlighted }}
            />
          </pre>
        </div>
      );

      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < message.content.length) {
      parts.push(
        <div key="text-end" className="whitespace-pre-wrap leading-relaxed">
          {message.content.substring(lastIndex)}
        </div>
      );
    }

    return parts;
  };

  return (
    <div className={`flex gap-4 p-5 ${isAssistant ? 'bg-[#161b22]/40' : ''} rounded-2xl mb-2 transition-all border border-transparent ${isAssistant ? 'border-[#30363d]/30 hover:border-[#30363d]/60 shadow-sm' : ''}`}>
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 shadow-lg ${
        isAssistant ? 'bg-indigo-600/90 text-white' : 'bg-[#30363d] text-[#c9d1d9]'
      }`}>
        {isAssistant ? <Bot size={20} /> : <User size={20} />}
      </div>
      
      <div className="flex-1 space-y-2 min-w-0">
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
                <span className="font-bold text-xs tracking-tight text-[#8b949e]">
                    {isAssistant ? 'GIO AI' : 'Engineer'}
                </span>
                {isAssistant && message.mode && (
                    <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#21262d] border border-[#30363d] text-[8px] font-black text-[#8b949e] uppercase tracking-widest">
                    {getModeIcon()}
                    {message.mode}
                    </div>
                )}
            </div>
            {isAssistant && (
              <button 
                onClick={() => setIsCollapsed(!isCollapsed)}
                className="p-1 hover:bg-[#21262d] rounded text-[#484f58] hover:text-[#8b949e] transition-colors"
              >
                {isCollapsed ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
              </button>
            )}
        </div>

        {!isCollapsed && (
          <div className="animate-in fade-in slide-in-from-top-1 duration-200">
            {message.image && (
              <div className="max-w-sm rounded-xl overflow-hidden border border-[#30363d] mb-3 shadow-2xl bg-[#0d1117]">
                <img src={message.image} alt="Upload" className="w-full object-contain max-h-64" />
              </div>
            )}

            {message.asset && message.asset.type === 'glb' && (
              <div className="flex items-center gap-3 p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-2xl text-emerald-400 max-w-xs mb-3 shadow-lg">
                 <div className="p-2 bg-emerald-500/10 rounded-xl">
                   <Box size={24} />
                 </div>
                 <div className="min-w-0">
                   <p className="text-xs font-black uppercase tracking-widest mb-0.5 truncate">{message.asset.name}</p>
                   <p className="text-[10px] opacity-60">3D Asset Connected</p>
                 </div>
              </div>
            )}

            <div className="text-[#c9d1d9] text-[14px] sm:text-[14px] leading-relaxed selection:bg-indigo-500/30">
              {renderContent()}
            </div>

            {message.sources && message.sources.length > 0 && (
              <div className="mt-4 pt-3 border-t border-[#30363d]/50 flex flex-wrap gap-2">
                  {message.sources.map((source, idx) => (
                    <a key={idx} href={source.uri} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#21262d] border border-[#30363d] text-[10px] text-indigo-400 hover:text-indigo-300 hover:border-indigo-400/30 transition-all font-bold uppercase tracking-widest">
                      <span className="truncate max-w-[120px]">{source.title}</span>
                      <ExternalLink size={10} />
                    </a>
                  ))}
              </div>
            )}
          </div>
        )}
        
        {isCollapsed && (
          <div className="text-[10px] text-[#484f58] italic font-medium">Response minimized. Click arrow to expand.</div>
        )}
      </div>
    </div>
  );
};

export default ChatMessage;
