
import React from 'react';
import { ProjectFile } from '../types';
import { Code, Save, AlertCircle, X } from 'lucide-react';
import EditorComponent from 'react-simple-code-editor';
// @ts-ignore
import Prism from 'prismjs';
import 'prismjs/components/prism-clike';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-markup';
import 'prismjs/components/prism-json';

interface EditorProps {
  file: ProjectFile | undefined;
  onCodeChange: (code: string) => void;
  logs?: {message: string, type: string, time: string}[];
}

const Editor: React.FC<EditorProps> = ({ file, onCodeChange, logs = [] }) => {
  const getPrismLanguage = (lang: string = '') => {
    const l = lang.toLowerCase();
    if (l === 'javascript' || l === 'js') return 'js';
    if (l === 'typescript' || l === 'ts') return 'ts';
    if (l === 'html' || l === 'markup') return 'markup';
    if (l === 'css') return 'css';
    if (l === 'json') return 'json';
    if (l === 'textscript' || l === 'tsf') return 'textscript';
    return 'js';
  };

  const highlightCode = (code: string) => {
    const lang = getPrismLanguage(file?.language);
    return Prism.highlight(code, Prism.languages[lang] || Prism.languages.js, lang);
  };

  const fileErrors = logs.filter(l => 
    l.type === 'error' && 
    (file ? (l.message.includes(file.name) || l.message.includes('line')) : false)
  );

  if (!file) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-[#484f58] bg-[#0d1117]">
        <Code size={64} className="opacity-10 mb-4" />
        <p className="text-sm font-medium">Select a file from the explorer to begin engineering.</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden relative">
      <div className="h-10 flex items-center justify-between px-4 bg-[#161b22] border-b border-[#30363d] shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[#c9d1d9]">{file.name}{file.extension}</span>
          <span className="px-1.5 py-0.5 rounded bg-[#21262d] text-[10px] text-[#8b949e] uppercase font-bold tracking-tighter">
            {file.language}
          </span>
        </div>
        <div className="flex items-center gap-2 text-[#8b949e] text-[10px] font-bold">
           <Save size={14} /> Auto-Saving
        </div>
      </div>
      
      <div className="flex-1 overflow-auto bg-[#0d1117] custom-editor-container relative">
        <EditorComponent
          value={file.content}
          onValueChange={onCodeChange}
          highlight={highlightCode}
          padding={24}
          style={{
            fontFamily: '"Fira Code", monospace',
            fontSize: 14,
            minHeight: '100%',
            backgroundColor: 'transparent',
            color: '#e6edf3'
          }}
          className="fira-code focus:outline-none"
        />
      </div>

      {fileErrors.length > 0 && (
        <div className="absolute bottom-0 left-0 right-0 max-h-32 bg-[#1c1c1c] border-t border-red-500/30 overflow-y-auto z-20 animate-in slide-in-from-bottom-full transition-all duration-300">
          <div className="sticky top-0 bg-[#251e1e] px-4 py-1 flex items-center justify-between border-b border-red-500/10">
            <div className="flex items-center gap-2 text-red-400 text-[10px] font-black uppercase tracking-widest">
              <AlertCircle size={12} /> Runtime Diagnostic: {fileErrors.length} Issues
            </div>
          </div>
          <div className="p-3 space-y-2">
            {fileErrors.map((err, idx) => (
              <div key={idx} className="text-xs font-mono text-red-300 flex gap-2">
                <span className="opacity-40 shrink-0">[{err.time}]</span>
                <span className="break-all">{err.message}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      
      <style>{`
        .custom-editor-container textarea {
          outline: none !important;
          caret-color: #6366f1;
        }
        .custom-editor-container pre {
          pointer-events: none;
        }
      `}</style>
    </div>
  );
};

export default Editor;
