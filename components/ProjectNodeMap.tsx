
import React from 'react';
import { Project, ProjectFile } from '../types';
import { FileCode, Clock, ChevronRight, Hash, Database, Calendar, Sparkles, FolderCode, Play } from 'lucide-react';

interface ProjectNodeMapProps {
  project: Project;
  files: ProjectFile[];
  onFileSelect: (id: string) => void;
  onRunAll: () => void;
}

const ProjectNodeMap: React.FC<ProjectNodeMapProps> = ({ project, files, onFileSelect, onRunAll }) => {
  const getLangColor = (lang: string) => {
    switch(lang.toLowerCase()) {
      case 'javascript': return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      case 'html': return 'bg-orange-500/10 text-orange-500 border-orange-500/20';
      case 'css': return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'typescript': return 'bg-blue-600/10 text-blue-400 border-blue-600/20';
      default: return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  return (
    <div className="p-8 h-full overflow-y-auto bg-slate-950">
      <div className="max-w-6xl mx-auto">
        {/* Library Header */}
        <header className="mb-12 bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 rounded-[3rem] p-12 relative overflow-hidden group shadow-2xl">
          <div className="absolute -top-24 -right-24 w-64 h-64 bg-indigo-600/10 blur-[100px] group-hover:bg-indigo-600/20 transition-all duration-700"></div>
          <div className="absolute bottom-0 right-0 p-12 opacity-[0.03] group-hover:opacity-[0.06] transition-opacity">
            <Database size={240} />
          </div>
          
          <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-8">
            <div className="space-y-6 max-w-3xl">
              <div className="flex items-center gap-3 px-4 py-1.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-full w-fit text-[10px] font-black uppercase tracking-[0.2em]">
                <Sparkles size={14} /> Resource Library Active
              </div>
              <h1 className="text-5xl font-black text-white tracking-tighter leading-none">
                {project.title}
              </h1>
              <p className="text-slate-400 text-lg font-medium leading-relaxed max-w-2xl">
                {project.description}
              </p>
              
              <button 
                onClick={onRunAll}
                className="flex items-center gap-3 px-8 py-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl font-black uppercase tracking-widest text-sm transition-all shadow-xl shadow-emerald-600/20 active:scale-95"
              >
                <Play size={18} fill="currentColor" /> Live Project Preview
              </button>
            </div>

            <div className="flex flex-col gap-4 text-right shrink-0">
              <div className="flex items-center justify-end gap-2 text-slate-500 text-xs font-black uppercase tracking-widest">
                <Calendar size={14} className="text-indigo-500" />
                <span>Indexed: {new Date(project.createdAt).toLocaleString()}</span>
              </div>
              <div className="px-6 py-3 bg-indigo-600/5 rounded-2xl border border-indigo-500/20 inline-flex flex-col items-end">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.1em] mb-1">Library Theme</span>
                <span className="text-indigo-400 font-black text-lg">{project.theme}</span>
              </div>
            </div>
          </div>
        </header>

        <div className="flex items-center justify-between mb-10 px-4">
            <div className="flex items-center gap-4">
                <div className="p-3 bg-slate-900 rounded-2xl border border-slate-800">
                    <FolderCode size={24} className="text-indigo-500" />
                </div>
                <div>
                    <h2 className="text-2xl font-black text-white tracking-tight">Code Resources</h2>
                    <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Storage indexed: {files.length} components</p>
                </div>
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {files.map((file) => (
            <button
              key={file.id}
              onClick={() => onFileSelect(file.id)}
              className="group relative bg-slate-900/40 border border-slate-800/80 rounded-[2.5rem] p-8 text-left transition-all hover:bg-slate-900 hover:scale-[1.02] hover:shadow-2xl hover:shadow-indigo-500/10 hover:border-indigo-500/40"
            >
              <div className="flex items-start justify-between mb-10">
                <div className={`p-5 rounded-2xl border ${getLangColor(file.language)} group-hover:scale-110 transition-transform duration-500`}>
                  <FileCode size={32} />
                </div>
                <div className="p-2.5 bg-slate-800 rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition-all duration-300">
                  <ChevronRight size={18} />
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-2xl font-black text-white group-hover:text-indigo-400 transition-colors tracking-tight">
                  {file.name}{file.extension}
                </h3>
                <div className="flex items-center gap-3">
                    <span className="px-2 py-0.5 bg-slate-800 text-slate-400 text-[9px] font-black uppercase rounded border border-slate-700">
                        {file.language}
                    </span>
                    <span className="text-[10px] text-slate-500 font-bold tracking-widest uppercase">
                        {Math.round(file.content.length / 1024 * 10) / 10} KB
                    </span>
                </div>
              </div>

              <div className="mt-10 pt-6 border-t border-slate-800/50 flex items-center justify-between text-slate-500">
                <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest">
                  <Clock size={12} className="text-indigo-500" /> {new Date(file.lastModified).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ProjectNodeMap;
