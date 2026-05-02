
export enum AIMode {
  FAST = 'fast',
  THINK = 'think',
  SEARCH = 'search',
  ANALYZE = 'analyze'
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface ProjectFile {
  id: string;
  projectId: string;
  name: string;
  language: string;
  content: string;
  extension: string;
  lastModified: number;
  folder?: string; // Support for grouping files (e.g., "Version-2023-10-27")
}

export interface Project {
  id: string;
  title: string;
  description: string;
  theme: string;
  createdAt: number;
  lastModified: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mode?: AIMode;
  timestamp: number;
  image?: string;
  asset?: {
    url: string;
    type: 'glb' | 'other';
    name: string;
  };
  sources?: GroundingSource[];
  thinking?: boolean;
  projectId?: string;
  fileId?: string;
}
