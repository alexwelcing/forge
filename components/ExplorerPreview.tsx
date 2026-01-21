
import React, { useState, useEffect } from 'react';
import { TechnicalBlueprint, StyleSystem, ForgeAsset, ComponentVariation, DiscoveryReport } from '../types';
import { generateBlueprintToSQL } from '../services/integrations';
import { 
  Code, 
  ExternalLink, 
  Copy, 
  Check, 
  Github, 
  Cpu, 
  FileCode,
  Layers,
  Monitor,
  Layout,
  Box,
  Image as ImageIcon,
  Zap,
  Download,
  Cloud,
  HardDrive,
  Rocket,
  Globe,
  Loader2,
  Terminal,
  Play,
  Database
} from 'lucide-react';

interface ManifestationProps {
  code?: string;
  repoUrl?: string;
  blueprint?: TechnicalBlueprint;
  styleSystem?: StyleSystem;
  assets?: ForgeAsset[];
  componentVariations?: ComponentVariation[];
  discoveryReport?: DiscoveryReport;
  onNewForge: () => void;
  onSpawnVariations: (componentName: string) => void;
  isSpawning?: string | null;
}

export const AncientLedger: React.FC<ManifestationProps> = ({ 
    code, repoUrl, blueprint, styleSystem, assets = [], componentVariations = [], discoveryReport, 
    onNewForge, onSpawnVariations, isSpawning 
}) => {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'runtime' | 'source' | 'architecture' | 'assets' | 'deploy'>('runtime');
  const [showDbGuide, setShowDbGuide] = useState(false);

  const copyCode = () => {
    if (code) {
      navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const openFullResolution = (url: string) => {
      if (!url) return;
      if (url.startsWith('data:')) {
          const win = window.open();
          if (win) {
              win.document.write(`<html><body style="margin:0;background:#18181b;display:flex;align-items:center;justify-content:center;height:100vh;"><img src="${url}" style="max-width:100%;max-height:100%;object-fit:contain;" /></body></html>`);
              win.document.close();
          }
      } else {
          window.open(url, '_blank');
      }
  };

  // --- RUNTIME SANDBOX CONSTRUCTOR ---
  const constructSandboxHtml = (sourceCode: string) => {
      // Basic sanitization and setup for a browser-based React runner (Simulating a Bun/Node env)
      return `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8" />
            <meta name="viewport" content="width=device-width, initial-scale=1.0" />
            <script src="https://cdn.tailwindcss.com"></script>
            <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
            <style>
                body { font-family: 'Inter', sans-serif; background-color: #ffffff; }
                /* Custom scrollbar for the iframe content */
                ::-webkit-scrollbar { width: 6px; }
                ::-webkit-scrollbar-track { background: transparent; }
                ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 3px; }
            </style>
            <!-- Import Map to handle bare module specifiers in the browser -->
            <script type="importmap">
            {
                "imports": {
                    "react": "https://esm.sh/react@18.2.0",
                    "react-dom/client": "https://esm.sh/react-dom@18.2.0/client",
                    "lucide-react": "https://esm.sh/lucide-react@0.263.1",
                    "@supabase/supabase-js": "https://esm.sh/@supabase/supabase-js@2",
                    "recharts": "https://esm.sh/recharts@2.12.0",
                    "framer-motion": "https://esm.sh/framer-motion@10.16.4"
                }
            }
            </script>
            <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
        </head>
        <body>
            <div id="root"></div>
            <script type="text/babel" data-type="module">
                import React, { useState, useEffect, useRef, useMemo } from 'react';
                import { createRoot } from 'react-dom/client';
                import * as Lucide from 'lucide-react';
                import { createClient } from '@supabase/supabase-js';
                import * as Recharts from 'recharts';

                // Error Boundary to catch runtime crashes
                class ErrorBoundary extends React.Component {
                    constructor(props) { super(props); this.state = { hasError: false, error: null }; }
                    static getDerivedStateFromError(error) { return { hasError: true, error }; }
                    render() {
                        if (this.state.hasError) {
                            return (
                                <div className="p-8 text-red-600 font-mono text-sm bg-red-50 h-screen">
                                    <h3 className="font-bold mb-2">Runtime Error</h3>
                                    <pre>{this.state.error.message}</pre>
                                </div>
                            );
                        }
                        return this.props.children;
                    }
                }

                try {
                    // --- INJECTED CODE START ---
                    ${sourceCode.replace(/import .* from .*/g, '')} 
                    // We strip imports because we are using the global scope or importmap manually above.
                    // The LLM is instructed to export default App.
                    // --- INJECTED CODE END ---

                    const root = createRoot(document.getElementById('root'));
                    // Check if 'App' is defined, otherwise look for default export or common names
                    const MainComponent = (typeof App !== 'undefined') ? App : (() => <div className="p-10">Component 'App' not found in generated code.</div>);
                    
                    root.render(
                        <ErrorBoundary>
                            <MainComponent />
                        </ErrorBoundary>
                    );
                } catch (err) {
                    document.body.innerHTML = '<div style="color:red; padding:20px; font-family:monospace;"><h3>Compilation Error</h3>' + err.message + '</div>';
                }
            </script>
        </body>
        </html>
      `;
  };

  return (
    <div className="h-full flex flex-col bg-white">
      <header className="h-14 px-8 flex items-center justify-between border-b border-zinc-200 bg-white shrink-0">
        <div className="flex items-center h-full gap-8">
             <TabButton active={activeTab === 'runtime'} onClick={() => setActiveTab('runtime')} icon={Play} label="Run" />
             <TabButton active={activeTab === 'source'} onClick={() => setActiveTab('source')} icon={FileCode} label="Code" />
             <TabButton active={activeTab === 'architecture'} onClick={() => setActiveTab('architecture')} icon={Layers} label="Blueprint" />
             <TabButton active={activeTab === 'assets'} onClick={() => setActiveTab('assets')} icon={ImageIcon} label="Assets" />
             <TabButton active={activeTab === 'deploy'} onClick={() => setActiveTab('deploy')} icon={Rocket} label="Deploy" />
        </div>
        
        <div className="flex items-center gap-4">
            {repoUrl && (
                <a href={repoUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-4 py-1.5 bg-zinc-100 hover:bg-zinc-200 rounded-xl text-[10px] font-black uppercase border border-zinc-200 tracking-widest transition-all">
                    <Github size={14} /> Repo
                </a>
            )}
            <button onClick={copyCode} className="px-5 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-[10px] font-black uppercase flex items-center gap-2 shadow-soft tracking-widest transition-all">
              {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy'}
            </button>
            <button onClick={onNewForge} className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">
                New
            </button>
        </div>
      </header>

      <div className="flex-1 overflow-hidden relative bg-zinc-100">
        
        {/* RUNTIME SANDBOX TAB */}
        {activeTab === 'runtime' && (
            <div className="absolute inset-0 flex">
                {/* The Sandbox Runner */}
                <div className="flex-1 bg-zinc-200 p-4 flex flex-col items-center justify-center relative">
                    <div className="w-full h-full bg-white rounded-lg shadow-2xl overflow-hidden border border-zinc-300 relative">
                        <div className="h-8 bg-zinc-100 border-b border-zinc-200 flex items-center px-4 gap-2">
                             <div className="flex gap-1.5">
                                 <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
                                 <div className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
                                 <div className="w-2.5 h-2.5 rounded-full bg-green-400" />
                             </div>
                             <div className="flex-1 text-center">
                                 <span className="text-[10px] font-mono text-zinc-400 bg-zinc-50 px-2 py-0.5 rounded border border-zinc-200">bun run dev --port 3000</span>
                             </div>
                        </div>
                        <iframe 
                            srcDoc={constructSandboxHtml(code || '')}
                            className="w-full h-[calc(100%-32px)] border-0"
                            title="Bun Runtime Sandbox"
                            sandbox="allow-scripts allow-same-origin allow-popups"
                        />
                    </div>
                </div>

                {/* DB Instructions Sidebar Toggle */}
                <div className={`w-80 bg-zinc-900 border-l border-zinc-800 flex flex-col transition-all duration-300 ${showDbGuide ? 'translate-x-0' : 'translate-x-full absolute right-0 h-full z-10'}`}>
                    <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
                         <div className="flex items-center gap-2 text-white">
                             <Database size={14} className="text-blue-400" />
                             <span className="text-xs font-bold uppercase tracking-widest">Database Setup</span>
                         </div>
                         <button onClick={() => setShowDbGuide(false)} className="text-zinc-500 hover:text-white"><Zap size={14} /></button>
                    </div>
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                         <div className="bg-zinc-800/50 p-3 rounded-lg border border-zinc-700">
                             <p className="text-[10px] text-zinc-400 leading-relaxed mb-2">
                                 The generated app expects these tables in your Supabase project. Run this in the SQL Editor.
                             </p>
                             <pre className="text-[9px] font-mono text-green-400 whitespace-pre-wrap select-all">
                                 {generateBlueprintToSQL(blueprint)}
                             </pre>
                         </div>
                    </div>
                </div>

                {/* Floating Toggle for DB Guide */}
                {!showDbGuide && (
                    <button 
                        onClick={() => setShowDbGuide(true)}
                        className="absolute top-4 right-4 bg-zinc-900 text-white p-3 rounded-xl shadow-heavy hover:bg-zinc-800 z-20 border border-zinc-700 flex flex-col items-center gap-1"
                    >
                        <Database size={16} className="text-blue-400" />
                        <span className="text-[9px] font-bold uppercase">SQL</span>
                    </button>
                )}
            </div>
        )}

        {activeTab === 'source' && (
            <div className="absolute inset-0 overflow-y-auto p-12 bg-zinc-50 custom-scrollbar">
                <div className="max-w-6xl mx-auto bg-white border border-zinc-200 rounded-[2rem] p-10 shadow-soft overflow-hidden">
                    <div className="flex items-center gap-3 mb-8 border-b border-zinc-100 pb-6">
                        <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">App.tsx</span>
                    </div>
                    <pre className="mono text-[13px] text-zinc-800 leading-relaxed selection:bg-blue-100 whitespace-pre-wrap font-medium">
                        {code || "// Buffering source..."}
                    </pre>
                </div>
            </div>
        )}

        {activeTab === 'architecture' && (
            <div className="absolute inset-0 overflow-y-auto p-12 bg-zinc-50 custom-scrollbar">
                <div className="max-w-5xl mx-auto space-y-16">
                   <section className="space-y-8">
                     <div className="flex items-center gap-4">
                        <h4 className="text-[12px] font-black uppercase tracking-[0.3em] text-zinc-400">Component Hierarchy</h4>
                        <div className="h-px flex-1 bg-zinc-200" />
                     </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                       {blueprint?.components.map((comp, idx) => {
                         const variations = componentVariations.filter(v => v.component_name === comp.name);
                         return (
                         <div key={idx} className="bg-white border border-zinc-200 p-8 rounded-[2rem] shadow-soft flex flex-col gap-6 hover:shadow-heavy transition-all">
                           <div className="flex items-center justify-between">
                             <div className="flex items-center gap-4">
                               <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl"><Layout size={24} /></div>
                               <h5 className="text-lg font-black uppercase tracking-tight text-zinc-900">{comp.name}</h5>
                             </div>
                             {isSpawning === comp.name ? (
                                 <Loader2 size={16} className="animate-spin text-zinc-400" />
                             ) : (
                                <button 
                                    onClick={() => onSpawnVariations(comp.name)}
                                    className="px-3 py-1 bg-zinc-100 hover:bg-zinc-900 hover:text-white rounded-lg text-[9px] font-black uppercase tracking-widest transition-all"
                                >
                                    Spawn 6
                                </button>
                             )}
                           </div>
                           <p className="text-sm text-zinc-500 font-medium leading-relaxed italic">"{comp.responsibility}"</p>
                           
                           {variations.length > 0 && (
                               <div className="space-y-2">
                                   <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">Variations Spawned</span>
                                   <div className="flex flex-col gap-2">
                                       {variations.map(v => (
                                           <div key={v.id} className="p-3 bg-zinc-50 rounded-xl border border-zinc-100 text-[10px]">
                                               <span className="font-bold text-zinc-900 block mb-1">{v.description}</span>
                                               <pre className="text-zinc-500 truncate">{v.code_snippet.substring(0, 50)}...</pre>
                                           </div>
                                       ))}
                                   </div>
                               </div>
                           )}

                           <div className="space-y-4 pt-2 border-t border-zinc-50">
                             <div className="space-y-2">
                               <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-[0.2em] block">State Schema</span>
                               <div className="flex flex-wrap gap-2">
                                 {comp.stateRequired.map((st, si) => <span key={si} className="px-3 py-1 bg-zinc-50 rounded-lg text-[10px] mono border border-zinc-100 font-bold">{st}</span>)}
                               </div>
                             </div>
                           </div>
                         </div>
                       )})}
                     </div>
                   </section>

                   <section className="space-y-8">
                     <div className="flex items-center gap-4">
                        <h4 className="text-[12px] font-black uppercase tracking-[0.3em] text-zinc-400">Persistent Logic</h4>
                        <div className="h-px flex-1 bg-zinc-200" />
                     </div>
                     <div className="grid grid-cols-1 gap-6">
                       {blueprint?.dataModels.map((model, idx) => (
                         <div key={idx} className="bg-white border border-zinc-200 p-10 rounded-[2.5rem] shadow-soft flex items-start justify-between hover:shadow-heavy transition-all">
                           <div className="space-y-6 flex-1">
                             <div className="flex items-center gap-4">
                                <div className="p-3 bg-green-50 text-green-600 rounded-2xl"><Box size={24} /></div>
                                <h5 className="text-xl font-black uppercase text-zinc-900 tracking-tight">{model.name}</h5>
                             </div>
                             <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                               {model.fields.map((f, fi) => (
                                 <div key={fi} className="flex items-center gap-3 text-[11px] mono text-zinc-600 font-bold bg-zinc-50 px-4 py-2 rounded-xl">
                                   <div className="w-1.5 h-1.5 rounded-full bg-blue-500" /> {f}
                                 </div>
                               ))}
                             </div>
                           </div>
                           <div className="text-right pl-12">
                             <span className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em] block mb-2">Relationship</span>
                             <span className="text-sm font-black text-blue-600 bg-blue-50 px-4 py-1.5 rounded-xl border border-blue-100">{model.relationships}</span>
                           </div>
                         </div>
                       ))}
                     </div>
                   </section>
                </div>
            </div>
        )}

        {activeTab === 'assets' && (
          <div className="absolute inset-0 overflow-y-auto p-12 bg-zinc-50 custom-scrollbar">
            <div className="max-w-7xl mx-auto space-y-16">
              <div className="text-center space-y-3">
                <h3 className="text-4xl font-black tracking-tighter uppercase italic">ASSET VAULT</h3>
                <p className="text-sm text-zinc-500 font-bold uppercase tracking-[0.3em]">Materialized design tokens and component mockups.</p>
              </div>

              {assets.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-32 opacity-20 grayscale space-y-6">
                    <RitualLoader message="SYNTHESIZING_VISUALS" />
                    <p className="text-xs font-black uppercase tracking-[0.4em]">Rendering components...</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                  {assets.map(asset => {
                    const isArchived = !asset.url.startsWith('data:image');
                    return (
                        <div key={asset.id} className="bg-white border border-zinc-200 rounded-[2.5rem] overflow-hidden shadow-soft group hover:shadow-heavy transition-all flex flex-col">
                          <div className="aspect-[16/10] bg-zinc-100 relative group overflow-hidden">
                            <img src={asset.url} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt={asset.name} />
                            
                            {/* Status Indicator */}
                            <div className="absolute top-4 left-4 z-20">
                                {isArchived ? (
                                    <div className="flex items-center gap-1.5 px-3 py-1 bg-zinc-900/80 backdrop-blur-sm text-white rounded-full text-[9px] font-black uppercase tracking-widest border border-zinc-700">
                                        <Cloud size={10} className="text-blue-400" /> Archived
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-1.5 px-3 py-1 bg-white/80 backdrop-blur-sm text-zinc-900 rounded-full text-[9px] font-black uppercase tracking-widest border border-zinc-200 animate-pulse">
                                        <HardDrive size={10} className="text-zinc-400" /> Cached
                                    </div>
                                )}
                            </div>

                            <div className="absolute inset-0 bg-zinc-900/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all backdrop-blur-sm">
                              <button 
                                onClick={() => openFullResolution(asset.url)}
                                className="px-6 py-2.5 bg-white text-black text-[10px] font-black rounded-xl uppercase tracking-widest flex items-center gap-2 hover:bg-blue-500 hover:text-white transition-all"
                              >
                                <Download size={14} /> Full Resolution
                              </button>
                            </div>
                          </div>
                          <div className="p-8 space-y-3 flex-1">
                            <div className="flex items-center justify-between">
                                <h5 className="text-sm font-black uppercase italic tracking-tight">{asset.name}</h5>
                                <span className="text-[9px] font-bold px-2 py-0.5 rounded-lg border border-zinc-100 text-zinc-400 uppercase tracking-widest">Mockup</span>
                            </div>
                            <p className="text-xs text-zinc-500 italic font-medium leading-relaxed">"{asset.description}"</p>
                          </div>
                        </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'deploy' && (
            <div className="absolute inset-0 overflow-y-auto p-12 bg-zinc-50 custom-scrollbar">
                <div className="max-w-4xl mx-auto space-y-12">
                     <div className="bg-white border border-zinc-200 rounded-[2.5rem] p-12 shadow-soft space-y-8">
                         <div className="flex items-center gap-4">
                             <div className="w-16 h-16 bg-[#00C7B7] rounded-2xl flex items-center justify-center shadow-lg"><Rocket className="text-white" size={32} /></div>
                             <div>
                                 <h2 className="text-2xl font-black uppercase tracking-tight">Deploy to Netlify</h2>
                                 <p className="text-zinc-500 font-medium">Recommended for {discoveryReport?.distributionStrategy || 'web projects'}</p>
                             </div>
                         </div>
                         
                         <div className="space-y-6">
                             <div className="p-6 bg-zinc-50 rounded-2xl border border-zinc-200 space-y-2">
                                 <h4 className="font-bold text-sm">Step 1: Connect GitHub</h4>
                                 <p className="text-xs text-zinc-500">Ensure your project is synced to a GitHub repository using the button in the top right.</p>
                                 {repoUrl ? (
                                     <div className="flex items-center gap-2 text-green-600 font-bold text-xs"><Check size={14} /> Repository Linked: {repoUrl}</div>
                                 ) : (
                                     <div className="flex items-center gap-2 text-amber-600 font-bold text-xs"><Rocket size={14} /> Waiting for GitHub Sync...</div>
                                 )}
                             </div>

                             <div className="p-6 bg-zinc-50 rounded-2xl border border-zinc-200 space-y-2">
                                 <h4 className="font-bold text-sm">Step 2: Import to Netlify</h4>
                                 <p className="text-xs text-zinc-500">Go to Netlify Dashboard &gt; "Add new site" &gt; "Import an existing project".</p>
                                 <a href="https://app.netlify.com/start" target="_blank" className="inline-flex items-center gap-2 text-blue-600 font-bold text-xs hover:underline"><ExternalLink size={12} /> Open Netlify Dashboard</a>
                             </div>

                             <div className="p-6 bg-zinc-50 rounded-2xl border border-zinc-200 space-y-2">
                                 <h4 className="font-bold text-sm">Step 3: Configure Build</h4>
                                 <p className="text-xs text-zinc-500">We automatically included a <code>netlify.toml</code> in your repo. Netlify should auto-detect settings.</p>
                                 <pre className="p-3 bg-zinc-900 text-white rounded-lg text-[10px] mono">Build Command: npm run build{'\n'}Publish Directory: dist</pre>
                             </div>
                         </div>
                     </div>
                </div>
            </div>
        )}
      </div>
    </div>
  );
};

// Neural loader
const RitualLoader = ({ message }: { message: string }) => (
  <div className="animate-pulse flex flex-col items-center gap-4">
    <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
  </div>
);

const TabButton = ({ active, onClick, icon: Icon, label }: { active: boolean, onClick: () => void, icon: any, label: string }) => (
  <button onClick={onClick} className={`h-full flex items-center gap-3 px-6 text-[10px] font-black uppercase tracking-[0.2em] border-b-2 transition-all ${
      active ? 'border-zinc-900 text-zinc-900 bg-zinc-50' : 'border-transparent text-zinc-400 hover:text-zinc-600'
  }`}><Icon size={14} /> {label}</button>
);
