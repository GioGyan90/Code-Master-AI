
import React from 'react';
import { Project } from '../types';
import { 
  Plus, 
  Trash2,
  Box,
  Timer
} from 'lucide-react';

interface SidebarProps {
  projects: Project[];
  activeProjectId: string | null;
  onProjectSelect: (id: string | null) => void;
  onNewProject: () => void;
  onClearHistory: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  projects,
  activeProjectId,
  onProjectSelect,
  onNewProject,
  onClearHistory
}) => {
  const currentWorkspace = projects.find(p => p.id !== 'system-archive-history');
  const historyArchive = projects.find(p => p.id === 'system-archive-history');

  return (
    <div className="w-16 bg-[#161b22] border-r border-[#30363d] flex flex-col items-center py-4 gap-4 shrink-0">
      <div className="mb-4 flex flex-col items-center">
        <span className="text-xl font-black tracking-tighter bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent leading-none">GIO</span>
        <span className="text-[8px] font-black text-[#8b949e] uppercase tracking-[0.2em] mt-0.5">HTML</span>
      </div>

      <div className="w-full flex-1 flex flex-col items-center gap-6 px-2 overflow-y-auto overflow-x-hidden no-scrollbar">
        {/* Main Action: New Project */}
        <button 
          onClick={onNewProject}
          title="New Workspace (Archives Current)"
          className="w-10 h-10 flex items-center justify-center text-[#8b949e] hover:text-white hover:bg-indigo-600 rounded-xl transition-all border border-dashed border-[#30363d] hover:border-indigo-400"
        >
          <Plus size={20} />
        </button>

        <div className="w-8 h-[1px] bg-[#30363d]"></div>

        {/* Tab 1: Current Workspace */}
        <div className="flex flex-col items-center gap-1">
          <span className="text-[7px] font-bold text-[#484f58] uppercase tracking-widest">Active</span>
          <button
            onClick={() => currentWorkspace && onProjectSelect(currentWorkspace.id)}
            disabled={!currentWorkspace}
            title={currentWorkspace?.title || "No Active Workspace"}
            className={`w-10 h-10 flex items-center justify-center rounded-xl transition-all relative group ${
              currentWorkspace && activeProjectId === currentWorkspace.id 
                ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/50 shadow-[0_0_15px_rgba(99,102,241,0.2)]' 
                : 'text-[#8b949e] hover:bg-[#21262d] hover:text-white disabled:opacity-20'
            }`}
          >
            <Box size={20} />
            {currentWorkspace && activeProjectId === currentWorkspace.id && (
              <div className="absolute left-0 top-2 bottom-2 w-1 rounded-r bg-indigo-500"></div>
            )}
            {currentWorkspace && (
              <div className="absolute left-14 px-2 py-1 bg-slate-800 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50 transition-opacity font-bold uppercase tracking-widest shadow-xl">
                Workspace: {currentWorkspace.title}
              </div>
            )}
          </button>
        </div>

        {/* Tab 2: History Archive */}
        <div className="flex flex-col items-center gap-1">
          <span className="text-[7px] font-bold text-[#484f58] uppercase tracking-widest">Archive</span>
          <button
            onClick={() => historyArchive && onProjectSelect(historyArchive.id)}
            disabled={!historyArchive}
            title="History Archive"
            className={`w-10 h-10 flex items-center justify-center rounded-xl transition-all relative group ${
              historyArchive && activeProjectId === historyArchive.id 
                ? 'bg-purple-600/20 text-purple-400 border border-purple-500/50 shadow-[0_0_15px_rgba(168,85,247,0.2)]' 
                : 'text-[#8b949e] hover:bg-[#21262d] hover:text-white disabled:opacity-20'
            }`}
          >
            <Timer size={20} />
            {historyArchive && activeProjectId === historyArchive.id && (
              <div className="absolute left-0 top-2 bottom-2 w-1 rounded-r bg-purple-500"></div>
            )}
            <div className="absolute left-14 px-2 py-1 bg-slate-800 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50 transition-opacity font-bold uppercase tracking-widest shadow-xl">
              History Archive
            </div>
          </button>
        </div>
      </div>

      <button
        onClick={onClearHistory}
        title="Nuke All Storage"
        className="w-10 h-10 flex items-center justify-center text-[#484f58] hover:text-red-400 hover:bg-red-400/10 rounded-xl transition-all"
      >
        <Trash2 size={20} />
      </button>
    </div>
  );
};

export default Sidebar;
