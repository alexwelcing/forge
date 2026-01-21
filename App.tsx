
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { 
  OODAStage, 
  ForgePhase, 
  ForgeStep, 
  DesignOption, 
  ForgeProject, 
  RequirementPoint, 
  StyleSystem, 
  UserSettings,
  Notification,
  TechnicalBlueprint,
  InterrogationQuestion,
  ForgeAsset,
  DiscoveryReport,
  ComponentVariation
} from './types';
import { LegendHUD } from './components/OODADisplay';
import { AncientLedger } from './components/ExplorerPreview';
import { RitualLoader } from './components/NeuralLoader';
import { BalloonFantasy } from './components/BalloonFantasy';
import { SwipeableCard } from './components/SwipeableCard';
import { 
    analyzeVision,
    generateTechnicalBlueprint,
    generateRequirementsMatrix,
    generateDesignSystem,
    generateStyleProposals,
    generateProImage,
    generateAppCode,
    generateContextQuestions,
    generateComponentVisuals,
    generateComponentVariations
} from './services/gemini';
import { 
  getRepository,
  commitToGithub,
  getUserProfile,
  listUserRepos,
  listRepoBranches,
  SQL_SCHEMA_SCRIPT
} from './services/integrations';
import { 
  Settings, Zap, Loader2, X, Menu, Terminal, 
  Cpu, Layers, Code, Play, Box, History, Info, CheckCircle, AlertCircle,
  Github, Database, RefreshCw, ChevronRight, Trophy, ChevronDown, Search,
  User, Link2, LogOut, ExternalLink, Globe, Sparkles, FileText, ChevronLeft,
  Maximize2,
  Activity,
  Target,
  Share2,
  Cloud,
  Wifi,
  HardDrive,
  Bookmark,
  Trash2,
  Lightbulb,
  AlertTriangle
} from 'lucide-react';

// -- SYSTEM MONITOR COMPONENT --
const SystemMonitor = ({ activeThreads, phase }: { activeThreads: number, phase: ForgePhase }) => (
    <div className="flex items-center gap-4 bg-zinc-900 text-white px-4 py-1.5 rounded-full border border-zinc-800 shadow-lg text-[9px] uppercase tracking-wider font-bold">
        <div className="flex items-center gap-1.5 text-zinc-400">
            <Cpu size={10} />
            <span>Threads: <span className="text-white">{activeThreads}</span></span>
        </div>
        <div className="h-3 w-px bg-zinc-700" />
        <div className="flex items-center gap-1.5 text-zinc-400">
            <Activity size={10} />
            <span>Phase: <span className="text-blue-400">{phase}</span></span>
        </div>
        <div className="h-3 w-px bg-zinc-700" />
        <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
    </div>
);

// -- TACTICAL STATUS DISPLAY --
const TacticalStatusDisplay = ({ phase, steps, threads }: { phase: ForgePhase, steps: ForgeStep[], threads: number }) => {
    const [uplinkSpeed, setUplinkSpeed] = useState("0.0");
    const [loadBars, setLoadBars] = useState<number[]>([20, 30, 20, 30, 20, 30, 20]);

    useEffect(() => {
        const interval = setInterval(() => {
            // Simulate uplink fluctuation based on thread activity
            const baseSpeed = threads > 0 ? 1.2 : 0.1;
            const variance = Math.random() * 0.5;
            setUplinkSpeed((baseSpeed + variance).toFixed(1));

            // Simulate neural load bars
            setLoadBars(prev => prev.map(() => {
                const baseLoad = threads > 0 ? 50 : 10;
                return Math.min(100, Math.max(10, baseLoad + Math.random() * 40));
            }));
        }, 800);
        return () => clearInterval(interval);
    }, [threads]);

    return (
        <div className="w-full h-full flex flex-col p-12 animate-in fade-in duration-500">
            <div className="flex items-start justify-between mb-12">
                <div>
                    <h2 className="text-6xl font-black uppercase tracking-tighter italic text-zinc-900 mb-2">{phase.replace('_', ' ')}</h2>
                    <div className="flex items-center gap-3">
                        <span className="flex items-center gap-2 px-3 py-1 bg-green-50 text-green-700 rounded-full border border-green-200 text-[10px] font-black uppercase tracking-widest animate-pulse">
                            <div className="w-2 h-2 bg-green-500 rounded-full" /> Systems Nominal
                        </span>
                        <span className="flex items-center gap-2 px-3 py-1 bg-zinc-100 text-zinc-500 rounded-full border border-zinc-200 text-[10px] font-black uppercase tracking-widest">
                            <Cpu size={10} /> {threads} Active Threads
                        </span>
                    </div>
                </div>
                <div className="flex gap-4">
                    <div className="w-32 h-20 bg-zinc-50 rounded-2xl border border-zinc-200 p-4 flex flex-col justify-between">
                        <span className="text-[9px] font-black uppercase text-zinc-400 tracking-widest flex items-center gap-2"><Activity size={10}/> Neural Load</span>
                        <div className="flex items-end gap-1 h-8">
                            {loadBars.map((h, i) => (
                                <div key={i} className="flex-1 bg-zinc-900 rounded-sm transition-all duration-700 ease-in-out" style={{ height: `${h}%` }} />
                            ))}
                        </div>
                    </div>
                    <div className="w-32 h-20 bg-zinc-50 rounded-2xl border border-zinc-200 p-4 flex flex-col justify-between">
                        <span className="text-[9px] font-black uppercase text-zinc-400 tracking-widest flex items-center gap-2"><Wifi size={10}/> Uplink</span>
                        <span className="text-xl font-black text-zinc-900 tabular-nums">{uplinkSpeed}<span className="text-xs text-zinc-400 font-bold ml-1">GB/s</span></span>
                    </div>
                </div>
            </div>

            <div className="flex-1 bg-zinc-900 rounded-3xl p-8 border border-zinc-800 shadow-2xl relative overflow-hidden flex flex-col">
                <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-zinc-700 to-transparent" />
                <div className="flex items-center gap-2 mb-6 border-b border-zinc-800 pb-4">
                    <Terminal size={16} className="text-blue-500" />
                    <span className="text-xs font-bold text-zinc-300 uppercase tracking-widest">Live Execution Log</span>
                </div>
                
                <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 font-mono text-xs">
                    {steps.slice().reverse().map(step => (
                        <div key={step.id} className="flex gap-4 opacity-80 hover:opacity-100 transition-opacity">
                            <span className="text-zinc-500 shrink-0">[{new Date(step.timestamp).toLocaleTimeString([], {hour12: false, hour: "2-digit", minute:"2-digit", second:"2-digit"})}]</span>
                            <span className={`${step.type === 'error' ? 'text-red-400' : step.type === 'success' ? 'text-green-400' : 'text-zinc-300'}`}>
                                {step.message}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

const App: React.FC = () => {
  const [showSettings, setShowSettings] = useState(false);
  const [showSqlGuide, setShowSqlGuide] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  
  const [githubUser, setGithubUser] = useState<{ login: string; avatar_url: string; name: string | null } | null>(null);
  const [availableRepos, setAvailableRepos] = useState<string[]>([]);
  const [availableBranches, setAvailableBranches] = useState<string[]>([]);
  const [fetchingRepos, setFetchingRepos] = useState(false);
  const [repoSearch, setRepoSearch] = useState('');

  // UI State
  const [refUrl, setRefUrl] = useState('');
  const [isGameMinimized, setIsGameMinimized] = useState(false);
  const [activeThreads, setActiveThreads] = useState(0);
  const [isSpawning, setIsSpawning] = useState<string | null>(null);

  const [userSettings, setUserSettings] = useState<UserSettings>(() => {
      const saved = localStorage.getItem('genesis_settings');
      return saved ? JSON.parse(saved) : { 
          supabaseUrl: '', 
          supabaseKey: '', 
          githubToken: '', 
          githubRepo: '', 
          githubBranch: 'main',
          autoMode: false 
      };
  });

  const repo = useMemo(() => getRepository(userSettings), [userSettings]);
  
  const [projects, setProjects] = useState<ForgeProject[]>([]);
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);

  // --- PROJECT STATE ---
  const [forgePhase, setForgePhase] = useState<ForgePhase>(ForgePhase.IDLE);
  const [currentOODA, setCurrentOODA] = useState<OODAStage>(OODAStage.IDLE);
  const [steps, setSteps] = useState<ForgeStep[]>([]);
  const [vision, setVision] = useState('');
  const [summary, setSummary] = useState('');
  const [requirements, setRequirements] = useState<RequirementPoint[]>([]);
  const [designOptions, setDesignOptions] = useState<DesignOption[]>([]);
  const [selectedDesign, setSelectedDesign] = useState<DesignOption | null>(null);
  const [styleDNA, setStyleDNA] = useState<StyleSystem | undefined>(undefined);
  const [generatedCode, setGeneratedCode] = useState<string>('');
  const [repoUrl, setRepoUrl] = useState<string>('');
  const [blueprint, setBlueprint] = useState<TechnicalBlueprint | undefined>(undefined);
  const [interrogations, setInterrogations] = useState<InterrogationQuestion[]>([]);
  const [zenny, setZenny] = useState(0);
  const [assets, setAssets] = useState<ForgeAsset[]>([]);
  const [discoveryReport, setDiscoveryReport] = useState<DiscoveryReport | undefined>(undefined);
  const [componentVariations, setComponentVariations] = useState<ComponentVariation[]>([]);
  
  const logEndRef = useRef<HTMLDivElement>(null);

  const filteredRepos = useMemo(() => availableRepos.filter(r => r.toLowerCase().includes(repoSearch.toLowerCase())), [availableRepos, repoSearch]);

  const updateSettings = (key: keyof UserSettings, value: any) => {
      setUserSettings(prev => {
          const newSettings = { ...prev, [key]: value };
          localStorage.setItem('genesis_settings', JSON.stringify(newSettings));
          return newSettings;
      });
  };

  const handleClearStorage = () => {
      if (window.confirm("Are you sure? This will delete all local archives and reset the lab.")) {
          localStorage.clear();
          window.location.reload();
      }
  };

  const notify = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Math.random().toString(36).substr(2, 9);
    setNotifications(prev => [...prev, { id, message, type }]);
    setTimeout(() => setNotifications(prev => prev.filter(n => n.id !== id)), 4000);
  };

  const incrementThreads = () => setActiveThreads(c => c + 1);
  const decrementThreads = () => setActiveThreads(c => Math.max(0, c - 1));

  // --- TACTICAL OPERATION CENTER (Minimized Game View) ---
  const handleGameContainerClick = (e: React.MouseEvent) => {
      if (e.detail === 3) {
          setIsGameMinimized(true);
      }
  };

  // --- DATA SYNC ---
  
  const refreshProjects = useCallback(async () => {
      const projs = await repo.fetchProjects();
      setProjects(projs);
  }, [repo]);

  useEffect(() => {
      refreshProjects();
  }, [refreshProjects]);

  const saveState = useCallback(async () => {
    if (!currentProjectId) return;
    
    const currentProject: ForgeProject = {
        id: currentProjectId,
        name: projects.find(p => p.id === currentProjectId)?.name || 'Project',
        created_at: projects.find(p => p.id === currentProjectId)?.created_at || Date.now(),
        last_modified: Date.now(),
        status: forgePhase,
        vision,
        summary,
        tech_stack: ["React", "Gemini-3"],
        steps,
        requirements,
        interrogations,
        design_options: designOptions,
        assets,
        blueprint,
        style_system: styleDNA,
        selected_design_id: selectedDesign?.id || null,
        generated_code: generatedCode,
        repo_url: repoUrl,
        zenny_earned: zenny,
        highest_rank: null,
        discovery_report: discoveryReport,
        component_variations: componentVariations
    };

    await repo.saveProject(currentProject);
    setProjects(prev => {
        const idx = prev.findIndex(p => p.id === currentProject.id);
        if (idx === -1) return [currentProject, ...prev];
        const newArr = [...prev];
        newArr[idx] = currentProject;
        return newArr;
    });

  }, [currentProjectId, forgePhase, vision, summary, steps, requirements, interrogations, designOptions, assets, blueprint, styleDNA, selectedDesign, generatedCode, repoUrl, zenny, repo, projects, discoveryReport, componentVariations]);

  // Debounced Save
  useEffect(() => {
    const timer = setTimeout(saveState, 2000);
    return () => clearTimeout(timer);
  }, [saveState]);

  // --- GITHUB ---
  
  const handleFetchRepos = useCallback(async () => {
    if (!userSettings.githubToken) return;
    setFetchingRepos(true);
    try {
        const profile = await getUserProfile(userSettings.githubToken);
        setGithubUser(profile);
        const repos = await listUserRepos(userSettings.githubToken);
        setAvailableRepos(repos);
    } catch (e) { notify('GitHub Link Failed', 'error'); } 
    finally { setFetchingRepos(false); }
  }, [userSettings.githubToken]);

  useEffect(() => {
    if (showSettings && userSettings.githubToken && !githubUser) handleFetchRepos();
  }, [showSettings, userSettings.githubToken, githubUser, handleFetchRepos]);

  // --- PIPELINE ---

  const addStep = useCallback((message: string, stage: OODAStage, type: ForgeStep['type'] = 'info') => {
    setSteps(prev => [...prev, {
      id: Math.random().toString(36).substr(2, 9),
      project_id: currentProjectId || undefined,
      stage,
      message,
      timestamp: Date.now(),
      type
    }]);
  }, [currentProjectId]);

  const loadProject = (project: ForgeProject) => {
    setCurrentProjectId(project.id);
    setForgePhase(project.status);
    setVision(project.vision);
    setSummary(project.summary);
    setRequirements(project.requirements || []);
    setDesignOptions(project.design_options || []);
    setSteps(project.steps || []);
    setGeneratedCode(project.generated_code || '');
    setRepoUrl(project.repo_url || '');
    setBlueprint(project.blueprint);
    setInterrogations(project.interrogations || []);
    setZenny(project.zenny_earned || 0);
    setAssets(project.assets || []);
    setDiscoveryReport(project.discovery_report);
    setComponentVariations(project.component_variations || []);
    
    if (project.selected_design_id) {
        setSelectedDesign(project.design_options.find(d => d.id === project.selected_design_id) || null);
    }
    setStyleDNA(project.style_system);
    setIsMenuOpen(false);
  };

  const spawnVariations = async (componentName: string) => {
      if (!blueprint) return;
      setIsSpawning(componentName);
      addStep(`Spawning 6 variations for ${componentName}...`, OODAStage.ACT);
      incrementThreads();
      
      const newVariations = await generateComponentVariations(componentName, styleDNA ? JSON.stringify(styleDNA) : '');
      const withIds = newVariations.map(v => ({...v, project_id: currentProjectId!}));
      
      setComponentVariations(prev => [...prev, ...withIds]);
      decrementThreads();
      setIsSpawning(null);
      addStep(`Variations spawned for ${componentName}.`, OODAStage.ACT, 'success');
  };

  const startForge = async () => {
    if (!vision) { notify("Vision required.", "error"); return; }
    
    const newId = crypto.randomUUID();
    setCurrentProjectId(newId);
    setSteps([]);
    setRequirements([]);
    setDesignOptions([]);
    setAssets([]);
    setInterrogations([]);
    setGeneratedCode('');
    setIsGameMinimized(false);
    setDiscoveryReport(undefined);
    setComponentVariations([]);
    
    setForgePhase(ForgePhase.ANALYZING);
    setCurrentOODA(OODAStage.OBSERVE);
    addStep(`Analyzing parameters${refUrl ? " + browsing reference URL" : ""}...`, OODAStage.OBSERVE);

    incrementThreads(); 

    try {
      const { summary: analysisSummary, report } = await analyzeVision(vision, refUrl);
      setSummary(analysisSummary);
      setDiscoveryReport(report);
      const cleanName = analysisSummary.split(' ').slice(0, 3).join(' ').replace(/[^\w\240\s]/gi, '') || "Untitled Project";

      const newProject: ForgeProject = {
          id: newId,
          name: cleanName,
          created_at: Date.now(),
          last_modified: Date.now(),
          status: ForgePhase.ANALYZING,
          vision,
          summary: analysisSummary,
          tech_stack: ["React", "Gemini-3"],
          steps: [],
          requirements: [],
          interrogations: [],
          design_options: [],
          assets: [],
          zenny_earned: 0,
          selected_design_id: null,
          highest_rank: null,
          discovery_report: report,
          component_variations: []
      };
      
      await repo.saveProject(newProject);
      setProjects(prev => [newProject, ...prev]);
      decrementThreads();
      
      setForgePhase(ForgePhase.DISCOVERY_REVIEW);
      notify("Discovery Report Ready.", "success");

    } catch (e: any) {
        addStep("Critical Failure in Synthesis.", OODAStage.OBSERVE, 'error');
        setForgePhase(ForgePhase.IDLE);
        setActiveThreads(0);
    }
  };

  const proceedToArchitecture = async () => {
      setForgePhase(ForgePhase.ARCHITECTING);
      setCurrentOODA(OODAStage.ORIENT);
      addStep("Initiating Parallel Architecture Synthesis...", OODAStage.ORIENT);

      incrementThreads(); incrementThreads(); incrementThreads();

      const blueprintPromise = generateTechnicalBlueprint(vision, summary);
      const stylesPromise = generateStyleProposals(vision, summary);
      const blueprintData = await blueprintPromise;
      setBlueprint(blueprintData);
      decrementThreads();

      incrementThreads(); incrementThreads();
      const reqPromise = generateRequirementsMatrix(vision, blueprintData);
      const qsPromise = generateContextQuestions(vision, blueprintData);

      const [reqMatrix, qs, styleProps] = await Promise.all([
          reqPromise,
          qsPromise,
          stylesPromise
      ]);

      setRequirements(reqMatrix);
      setInterrogations(qs);
      
      decrementThreads(); decrementThreads(); decrementThreads();
      
      addStep("Rendering Archetypes...", OODAStage.ORIENT);
      incrementThreads();
      const options = await Promise.all(styleProps.styles.map(async (s: any, i: number) => {
          const imgUrl = await generateProImage(s.prompt, "1K");
          return { id: i.toString(), project_id: currentProjectId!, styleName: s.name, description: s.description, imageUrl: imgUrl, selected: false };
      }));
      decrementThreads();
      setDesignOptions(options);

      setForgePhase(ForgePhase.REQUIREMENTS_MATRIX);
      notify("Architecture Complete.", "success");
  };

  const kickOffManifestation = async () => {
    if (!blueprint || !selectedDesign) { notify("Incomplete parameters.", "error"); return; }
    
    setForgePhase(ForgePhase.BUILDING);
    setCurrentOODA(OODAStage.ACT);
    addStep("Engaging Manifestation Core...", OODAStage.ACT);
    setIsGameMinimized(false);

    try {
        incrementThreads();
        const designDNA = await generateDesignSystem(selectedDesign);
        setStyleDNA(designDNA);
        decrementThreads();

        addStep("Parallelizing Code & Asset Synthesis...", OODAStage.ACT);

        incrementThreads(); incrementThreads();
        
        const useRealSupabase = !!(userSettings.supabaseUrl && userSettings.supabaseKey);
        
        const [code, newAssets] = await Promise.all([
            generateAppCode(vision, blueprint, designDNA, useRealSupabase),
            generateComponentVisuals(blueprint, designDNA)
        ]);
        decrementThreads(); decrementThreads();

        setGeneratedCode(code);
        
        const uploadedAssets = await Promise.all(newAssets.map(async a => {
            const url = await repo.uploadAsset(currentProjectId!, a.id, a.url);
            return { ...a, url, project_id: currentProjectId! };
        }));
        
        setAssets(uploadedAssets);
        addStep(`Synthesized ${uploadedAssets.length} assets.`, OODAStage.ACT, 'success');
        
        setForgePhase(ForgePhase.DEPLOYED);
        notify("Project Online.", "success");

        if (userSettings.githubToken && userSettings.githubRepo) {
            addStep("Pushing to GitHub...", OODAStage.ACT);
            const finalProj = { 
                ...projects.find(p => p.id === currentProjectId)!, 
                generated_code: code, 
                blueprint, 
                style_system: designDNA,
                assets: uploadedAssets,
                discovery_report: discoveryReport
            };
            
            // Nested try/catch so a GitHub failure doesn't crash the deployed state
            try {
                const url = await commitToGithub(finalProj, "Init v3", userSettings);
                if (url) {
                    setRepoUrl(url);
                    addStep("Repository Synced.", OODAStage.ACT, 'success');
                }
            } catch (ghError: any) {
                console.error("GitHub Error:", ghError);
                addStep(`GitHub Error: ${ghError.message}`, OODAStage.ACT, 'error');
            }
        }

    } catch (e: any) {
        addStep(e.message, OODAStage.ACT, 'error');
        setForgePhase(ForgePhase.IDLE);
        setActiveThreads(0);
    }
  };

  const isIntermission = (forgePhase === ForgePhase.ANALYZING || forgePhase === ForgePhase.ARCHITECTING || forgePhase === ForgePhase.BUILDING);

  // NEWS FEED DATA (Simulated intelligence feed)
  const intelligenceFeed = [
    { id: 'n1', title: 'Gemini-3 Pro Context Expansion', category: 'SYSTEM', message: 'Context window expanded to 2M tokens for deep reasoning.' },
    { id: 'n2', title: 'Recursive Component Logic', category: 'RESEARCH', message: 'New method discovered for auto-correcting UI state mismatches.' },
    { id: 'n3', title: 'Manifestation Speed Increased', category: 'CORE', message: 'Parallel asset threads now optimized for 1K resolution.' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white text-zinc-900 font-['Inter'] relative">
      {/* Notifications */}
      <div className="fixed top-6 right-6 z-[100] flex flex-col gap-3">
        {notifications.map(n => (
          <div key={n.id} className={`flex items-center gap-4 px-5 py-3 rounded-lg shadow-heavy border animate-in slide-in-from-right duration-300 ${
            n.type === 'success' ? 'bg-zinc-900 text-white border-zinc-800' :
            n.type === 'error' ? 'bg-red-50 text-red-900 border-red-200' :
            'bg-blue-50 text-blue-900 border-blue-200'
          }`}>
            {n.type === 'success' ? <CheckCircle size={18} /> : n.type === 'error' ? <AlertCircle size={18} /> : <Info size={18} />}
            <span className="text-sm font-semibold">{n.message}</span>
          </div>
        ))}
      </div>
      
      {/* Header */}
      <header className="h-14 flex items-center justify-between px-6 border-b border-zinc-200 bg-white z-[60]">
          <div className="flex items-center gap-6">
              <button onClick={() => setIsMenuOpen(true)} className="p-1.5 hover:bg-zinc-100 rounded-md transition-colors text-zinc-500">
                  <Menu size={18} />
              </button>
              <div className="flex items-center gap-2">
                  <div className="w-6 h-6 bg-zinc-900 rounded flex items-center justify-center">
                    <Box size={14} className="text-white" />
                  </div>
                  <h1 className="text-sm font-bold tracking-tight">AGENT FORGE</h1>
                  <span className="px-1.5 py-0.5 bg-zinc-100 text-[10px] font-bold text-zinc-500 rounded border border-zinc-200 uppercase tracking-tighter">Relational v4</span>
              </div>
          </div>
          
          <LegendHUD currentStage={currentOODA} />

          <div className="flex items-center gap-6">
              <div className="flex items-center gap-2 px-3 py-1 bg-zinc-100 rounded-full border border-zinc-200">
                <Trophy size={14} className="text-yellow-600" />
                <span className="text-xs font-black tracking-tight">{zenny.toLocaleString()} Z</span>
              </div>
              <button onClick={() => setShowSettings(true)} className="p-1.5 hover:bg-zinc-100 rounded-md transition-colors text-zinc-500 relative">
                  <Settings size={18} />
                  {githubUser && <div className="absolute -top-1 -right-1 w-2 h-2 bg-green-500 rounded-full border border-white" />}
              </button>
          </div>
      </header>

      {/* Main Area */}
      <main className="flex-1 flex overflow-hidden">
          {/* Left Panel */}
          <section className="w-80 lg:w-[380px] flex flex-col border-r border-zinc-200 bg-zinc-50/50">
              <div className="p-6 border-b border-zinc-200 bg-white">
                  <div className="flex items-center gap-2 mb-4">
                      <Terminal size={14} className="text-zinc-400" />
                      <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Vision Core</span>
                  </div>
                  <textarea 
                    value={vision}
                    onChange={e => setVision(e.target.value)}
                    placeholder="Describe system architecture..."
                    className="w-full h-32 bg-white border border-zinc-200 rounded-lg p-4 text-sm font-medium outline-none focus:ring-1 focus:ring-zinc-900 transition-all resize-none shadow-soft mb-3"
                  />
                   <div className="flex items-center gap-2 mb-4 bg-zinc-50 p-2 rounded-lg border border-zinc-200">
                      <Link2 size={14} className="text-zinc-400" />
                      <input 
                        type="text"
                        value={refUrl}
                        onChange={e => setRefUrl(e.target.value)}
                        placeholder="Inspiration URL (Optional)"
                        className="flex-1 bg-transparent text-xs font-medium outline-none text-zinc-700 placeholder-zinc-400"
                      />
                   </div>

                  <div className="flex items-center gap-3">
                      <button 
                        onClick={startForge}
                        disabled={!vision || (forgePhase !== ForgePhase.IDLE && forgePhase !== ForgePhase.DEPLOYED)}
                        className="flex-1 py-3 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-20 text-white rounded-lg font-bold text-xs uppercase tracking-[0.2em] shadow-soft flex items-center justify-center gap-2"
                      >
                        {forgePhase === ForgePhase.IDLE || forgePhase === ForgePhase.DEPLOYED ? <Play size={12} fill="currentColor" /> : <Loader2 size={12} className="animate-spin" />}
                        Ignite
                      </button>
                  </div>
              </div>

              <div className="flex-1 overflow-hidden flex flex-col relative">
                  <div className="p-4 px-6 border-b border-zinc-200 flex justify-between">
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Logs</span>
                    <button onClick={refreshProjects} className="text-zinc-400 hover:text-zinc-900"><RefreshCw size={12}/></button>
                  </div>
                  <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
                      {steps.map(s => (
                          <div key={s.id} className="flex gap-4 animate-in fade-in slide-in-from-left-2">
                              <div className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${s.type === 'success' ? 'bg-green-500' : s.type === 'error' ? 'bg-red-500' : 'bg-zinc-300'}`} />
                              <div className="flex flex-col gap-0.5">
                                <span className={`text-[9px] font-bold uppercase tracking-wider ${s.type === 'error' ? 'text-red-500' : 'text-zinc-400'}`}>{s.stage}</span>
                                <span className="text-[12px] font-medium text-zinc-700 leading-snug">{s.message}</span>
                              </div>
                          </div>
                      ))}
                      <div ref={logEndRef} />
                  </div>
                  
                  {/* SYSTEM MONITOR FOOTER */}
                  <div className="absolute bottom-4 left-4 right-4 flex justify-center pointer-events-none">
                     <SystemMonitor activeThreads={activeThreads} phase={forgePhase} />
                  </div>
              </div>
          </section>

          {/* Right Panel */}
          <section className="flex-1 bg-white relative overflow-hidden flex flex-col grid-bg">
              <div className="flex-1 relative">
                  {/* Empty State / Lab Intelligence Feed */}
                  {forgePhase === ForgePhase.IDLE && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center p-20 animate-in fade-in duration-700">
                          <div className="w-full max-w-4xl space-y-12">
                              <div className="text-center space-y-3">
                                  <div className="w-16 h-16 bg-zinc-900 rounded-2xl flex items-center justify-center mx-auto shadow-heavy border border-zinc-800 mb-4">
                                      <Lightbulb size={32} className="text-white" />
                                  </div>
                                  <h2 className="text-4xl font-black tracking-tighter uppercase italic">Laboratory Intelligence</h2>
                                  <p className="text-xs text-zinc-500 font-bold uppercase tracking-[0.4em]">Real-time synthesis updates • Swipe to interact</p>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                  {intelligenceFeed.map(news => (
                                      <SwipeableCard 
                                          key={news.id} 
                                          onSave={() => notify(`Intelligence Saved: ${news.title}`, 'success')}
                                          onDismiss={() => notify(`Intelligence Dismissed: ${news.title}`, 'info')}
                                      >
                                          <div className="p-8 h-full flex flex-col justify-between">
                                              <div className="space-y-4">
                                                  <div className="flex items-center gap-2">
                                                      <div className="px-2 py-0.5 bg-blue-50 text-blue-600 rounded text-[9px] font-black uppercase tracking-widest border border-blue-100">{news.category}</div>
                                                  </div>
                                                  <h4 className="text-sm font-black uppercase tracking-tight leading-tight">{news.title}</h4>
                                                  <p className="text-xs text-zinc-500 font-medium leading-relaxed italic">"{news.message}"</p>
                                              </div>
                                              <div className="pt-6 flex items-center justify-between text-[10px] text-zinc-400 font-black uppercase tracking-widest">
                                                  <span>Active Now</span>
                                                  <Zap size={10} className="text-yellow-500" />
                                              </div>
                                          </div>
                                      </SwipeableCard>
                                  ))}
                              </div>
                              
                              <div className="pt-12 text-center">
                                  <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-[0.3em] mb-4">Core Systems Status</p>
                                  <div className="flex items-center justify-center gap-12">
                                      <div className="flex flex-col items-center gap-2">
                                          <div className="text-xl font-black tabular-nums">1.2<span className="text-[10px] ml-1">PB</span></div>
                                          <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">Training Data</span>
                                      </div>
                                      <div className="flex flex-col items-center gap-2">
                                          <div className="text-xl font-black tabular-nums">99.8<span className="text-[10px] ml-1">%</span></div>
                                          <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">Uptime</span>
                                      </div>
                                      <div className="flex flex-col items-center gap-2">
                                          <div className="text-xl font-black tabular-nums">4.2<span className="text-[10px] ml-1">ms</span></div>
                                          <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">Inference Latency</span>
                                      </div>
                                  </div>
                              </div>
                          </div>
                      </div>
                  )}

                  {/* Intermission (Balloon Game) - Conditional Rendering */}
                  {isIntermission && (
                      <>
                        {/* TACTICAL STATUS (Visible only when Game is Minimized) */}
                        {isGameMinimized && (
                            <div className="absolute inset-0 z-30 bg-white">
                                <TacticalStatusDisplay phase={forgePhase} steps={steps} threads={activeThreads} />
                            </div>
                        )}

                        <div 
                            className={`absolute z-40 transition-all duration-500 ease-in-out ${
                            isGameMinimized 
                            ? 'bottom-8 right-8 w-16 h-16 rounded-full shadow-2xl overflow-visible' 
                            : 'inset-0 bg-white/90 backdrop-blur-sm flex flex-col items-center justify-center p-12'
                            }`}
                        >
                           {isGameMinimized ? (
                               <button 
                                 onClick={() => setIsGameMinimized(false)}
                                 className="w-full h-full bg-blue-600 rounded-full flex items-center justify-center animate-bounce hover:scale-110 transition-transform shadow-[0_0_20px_rgba(37,99,235,0.6)] border-2 border-white"
                               >
                                  <svg viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8 text-white drop-shadow-md">
                                    <path d="M12 2C7.03 2 3 6.03 3 11C3 15.97 7.03 20 12 20C16.97 20 21 15.97 21 11C21 6.03 16.97 2 12 2ZM12 22C11.45 22 11 21.55 11 21H13C13 21.55 12.55 22 12 22Z" />
                                    <path d="M12 20L11.5 23H12.5L12 20Z" /> 
                                  </svg>
                               </button>
                           ) : (
                                <div 
                                    className="w-full h-full max-w-6xl flex flex-col lg:flex-row gap-12"
                                    onClick={handleGameContainerClick}
                                >
                                    <div className="flex-1 flex flex-col items-center justify-center pointer-events-none">
                                        <RitualLoader message={forgePhase} />
                                    </div>
                                    <div className="flex-[1.5] h-full min-h-[500px] pointer-events-auto">
                                        <BalloonFantasy 
                                            onComplete={(s, r) => setZenny(z => z + s)} 
                                            onMinimize={() => setIsGameMinimized(true)} 
                                        />
                                    </div>
                                </div>
                           )}
                        </div>
                      </>
                  )}

                  {/* DISCOVERY REVIEW */}
                  {forgePhase === ForgePhase.DISCOVERY_REVIEW && discoveryReport && (
                      <div className="absolute inset-0 z-30 p-12 overflow-y-auto custom-scrollbar animate-in fade-in">
                          <div className="max-w-4xl mx-auto space-y-10">
                              <div className="text-center space-y-2">
                                <h3 className="text-3xl font-black tracking-tight uppercase italic">Discovery Phase</h3>
                                <p className="text-sm text-zinc-500 font-bold uppercase tracking-widest">Confirm Strategy</p>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                  <div className="p-8 bg-white border border-zinc-200 rounded-2xl shadow-soft">
                                      <div className="flex items-center gap-3 mb-4">
                                          <Target size={20} className="text-red-500" />
                                          <h4 className="font-bold text-sm uppercase tracking-widest">Core Problem</h4>
                                      </div>
                                      <textarea 
                                        className="w-full h-32 text-lg font-medium resize-none bg-transparent"
                                        value={discoveryReport.coreProblem}
                                        onChange={(e) => setDiscoveryReport({...discoveryReport, coreProblem: e.target.value})}
                                      />
                                  </div>
                                  <div className="p-8 bg-white border border-zinc-200 rounded-2xl shadow-soft">
                                      <div className="flex items-center gap-3 mb-4">
                                          <User size={20} className="text-blue-500" />
                                          <h4 className="font-bold text-sm uppercase tracking-widest">Target Audience</h4>
                                      </div>
                                      <textarea 
                                        className="w-full h-32 text-lg font-medium resize-none bg-transparent"
                                        value={discoveryReport.targetAudience}
                                        onChange={(e) => setDiscoveryReport({...discoveryReport, targetAudience: e.target.value})}
                                      />
                                  </div>
                              </div>
                              
                              <div className="p-8 bg-zinc-900 text-white rounded-2xl shadow-heavy">
                                   <div className="flex items-center gap-3 mb-4">
                                       <Share2 size={20} className="text-green-400" />
                                       <h4 className="font-bold text-sm uppercase tracking-widest">Distribution Strategy</h4>
                                   </div>
                                   <div className="grid grid-cols-2 gap-8">
                                       <div>
                                           <div className="text-3xl font-black uppercase italic mb-2">{discoveryReport.distributionStrategy.replace('_', ' ')}</div>
                                           <p className="text-zinc-400 text-sm leading-relaxed">{discoveryReport.distributionReasoning}</p>
                                       </div>
                                       <div className="space-y-2">
                                           <span className="text-[10px] font-bold text-zinc-500 uppercase">Success Metrics</span>
                                           {discoveryReport.successMetrics.map(m => (
                                               <div key={m} className="flex items-center gap-2 text-sm font-bold"><CheckCircle size={14} className="text-green-500" /> {m}</div>
                                           ))}
                                       </div>
                                   </div>
                              </div>
                              
                              <button onClick={proceedToArchitecture} className="w-full py-5 bg-blue-600 text-white rounded-2xl font-black uppercase text-xs tracking-[0.3em] hover:bg-blue-700 shadow-heavy transition-all">
                                  Approve & Architect
                              </button>
                          </div>
                      </div>
                  )}

                  {/* Requirements Review */}
                  {forgePhase === ForgePhase.REQUIREMENTS_MATRIX && (
                      <div className="absolute inset-0 z-30 p-12 overflow-y-auto custom-scrollbar animate-in fade-in">
                          <div className="max-w-4xl mx-auto space-y-12">
                            <div className="text-center space-y-2">
                                <h3 className="text-3xl font-black tracking-tight uppercase italic">Spec Matrix</h3>
                                <p className="text-sm text-zinc-500 font-bold uppercase tracking-widest">Relational integrity check.</p>
                            </div>
                            <div className="space-y-4">
                                {requirements.map(req => (
                                    <div key={req.id} className="bg-white p-8 rounded-2xl border border-zinc-200 shadow-soft">
                                        <div className="flex items-center justify-between mb-4">
                                            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">{req.category}</span>
                                            <span className="text-xs font-black uppercase tracking-tight text-blue-600">{req.item}</span>
                                        </div>
                                        <textarea 
                                          value={req.specification}
                                          onChange={e => setRequirements(prev => prev.map(r => r.id === req.id ? {...r, specification: e.target.value} : r))}
                                          className="w-full bg-zinc-50 border border-zinc-100 rounded-xl p-5 text-sm text-zinc-700 outline-none focus:ring-2 focus:ring-zinc-900 transition-all font-medium h-32 resize-none"
                                        />
                                    </div>
                                ))}
                            </div>
                            <button onClick={() => setForgePhase(ForgePhase.STYLE_SELECTION)} className="w-full py-5 bg-zinc-900 text-white rounded-2xl font-black uppercase text-xs tracking-[0.3em] hover:bg-zinc-800 shadow-heavy">Commit Specs</button>
                          </div>
                      </div>
                  )}

                  {/* Style Selection */}
                  {forgePhase === ForgePhase.STYLE_SELECTION && (
                      <div className="absolute inset-0 z-30 p-12 overflow-y-auto custom-scrollbar animate-in fade-in">
                          <div className="mb-12 text-center space-y-2">
                              <h3 className="text-3xl font-black tracking-tight uppercase italic">Archetypes</h3>
                              <p className="text-sm text-zinc-500 font-bold uppercase tracking-widest">Select Visual DNA.</p>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-7xl mx-auto">
                              {designOptions.map(design => (
                                  <div key={design.id} onClick={() => { setSelectedDesign(design); setForgePhase(ForgePhase.INTERROGATION); }} className="bg-white rounded-2xl overflow-hidden cursor-pointer hover:ring-2 hover:ring-zinc-900 border border-zinc-200 shadow-soft group transition-all">
                                      <div className="aspect-[16/10] overflow-hidden bg-zinc-100">
                                        <img src={design.imageUrl} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" alt={design.styleName} />
                                      </div>
                                      <div className="p-6">
                                          <h4 className="text-sm font-black uppercase tracking-tight mb-2">{design.styleName}</h4>
                                          <p className="text-xs text-zinc-500 italic font-medium leading-relaxed">"{design.description}"</p>
                                      </div>
                                  </div>
                              ))}
                          </div>
                      </div>
                  )}

                  {/* Interrogation */}
                  {forgePhase === ForgePhase.INTERROGATION && (
                    <div className="absolute inset-0 z-30 p-12 overflow-y-auto custom-scrollbar animate-in fade-in">
                      <div className="max-w-3xl mx-auto space-y-12">
                        <div className="text-center space-y-3">
                          <h3 className="text-4xl font-black tracking-tighter uppercase italic">Interrogation</h3>
                          <p className="text-sm text-zinc-500 font-bold uppercase tracking-widest">Refining Logic Context.</p>
                        </div>
                        <div className="space-y-8">
                          {interrogations.map(q => (
                            <div key={q.id} className="bg-white p-10 rounded-3xl border border-zinc-200 shadow-soft space-y-8">
                              <p className="text-2xl font-black text-zinc-900 tracking-tight leading-tight">{q.question}</p>
                              <div className="grid grid-cols-1 gap-4">
                                {q.options.map(opt => (
                                  <button
                                    key={opt}
                                    onClick={() => setInterrogations(prev => prev.map(qq => qq.id === q.id ? { ...qq, answer: opt } : qq))}
                                    className={`w-full p-5 rounded-2xl border text-sm font-black text-left transition-all ${
                                      q.answer === opt ? 'bg-zinc-900 border-zinc-900 text-white shadow-heavy' : 'bg-zinc-50 border-zinc-100 text-zinc-600 hover:border-zinc-300'
                                    }`}
                                  >
                                    {opt}
                                  </button>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                        <button 
                          onClick={kickOffManifestation}
                          disabled={interrogations.some(q => !q.answer)}
                          className="w-full py-6 bg-blue-600 disabled:opacity-30 text-white rounded-2xl font-black uppercase text-sm tracking-[0.3em] shadow-heavy hover:bg-blue-700 active:scale-95 transition-all flex items-center justify-center gap-3"
                        >
                          <Sparkles size={18} />
                          EXECUTE BUILD (AUTO)
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Deployed */}
                  {forgePhase === ForgePhase.DEPLOYED && (
                    <div className="w-full h-full animate-in fade-in">
                      <AncientLedger 
                        code={generatedCode} 
                        repoUrl={repoUrl} 
                        blueprint={blueprint} 
                        styleSystem={styleDNA} 
                        assets={assets}
                        componentVariations={componentVariations}
                        discoveryReport={discoveryReport}
                        onNewForge={() => { setForgePhase(ForgePhase.IDLE); setVision(''); }} 
                        onSpawnVariations={spawnVariations}
                        isSpawning={isSpawning}
                      />
                    </div>
                  )}
              </div>
          </section>
      </main>

      {/* Settings Modal */}
      {showSettings && (
          <div className="fixed inset-0 z-[200] bg-black/40 backdrop-blur-sm flex items-center justify-center p-6" onClick={() => setShowSettings(false)}>
              <div className="bg-white border border-zinc-200 rounded-[2.5rem] w-full max-w-2xl overflow-hidden shadow-heavy animate-in zoom-in-95 duration-300 flex flex-col h-[85vh]" onClick={e => e.stopPropagation()}>
                  <div className="p-8 border-b border-zinc-100 bg-white flex justify-between items-center shrink-0">
                    <div className="flex items-center gap-3">
                        {showSqlGuide && <button onClick={() => setShowSqlGuide(false)} className="mr-2 p-1.5 hover:bg-zinc-100 rounded-lg"><ChevronLeft size={20}/></button>}
                        <Settings size={22} className="text-zinc-400" />
                        <h3 className="text-lg font-black tracking-tight uppercase italic">{showSqlGuide ? 'SQL Initialization' : 'Settings'}</h3>
                    </div>
                    <button onClick={() => setShowSettings(false)} className="text-zinc-400 hover:text-zinc-900 transition-colors"><X size={24} /></button>
                  </div>
                  
                  {showSqlGuide ? (
                      <div className="p-10 space-y-8 flex-1 overflow-y-auto custom-scrollbar bg-zinc-900">
                          <div className="space-y-4">
                              <div className="flex items-center justify-between">
                                  <h4 className="text-xs font-black uppercase tracking-widest text-white">Setup Script</h4>
                                  <button onClick={() => navigator.clipboard.writeText(SQL_SCHEMA_SCRIPT)} className="text-[10px] bg-zinc-700 text-white px-3 py-1 rounded font-bold uppercase hover:bg-zinc-600">Copy SQL</button>
                              </div>
                              <p className="text-xs text-zinc-500 font-medium italic">Execute this in your Supabase SQL Editor to normalize the data layer.</p>
                              <pre className="text-zinc-300 p-0 rounded-xl text-[10px] mono overflow-x-auto whitespace-pre-wrap">
                                {SQL_SCHEMA_SCRIPT}
                              </pre>
                          </div>
                      </div>
                  ) : (
                    <div className="flex-1 overflow-y-auto custom-scrollbar p-10 space-y-12">
                          {/* Supabase Section */}
                          <div className="space-y-6">
                              <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                      <Database size={16} className="text-zinc-400" />
                                      <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Supabase (Relational)</label>
                                  </div>
                              </div>
                              <div className="grid grid-cols-1 gap-4">
                                  <input type="text" value={userSettings.supabaseUrl} onChange={e => updateSettings('supabaseUrl', e.target.value)} placeholder="Project URL (https://xyz.supabase.co)" className="w-full bg-zinc-50 border border-zinc-100 rounded-xl p-4 text-xs font-bold mono focus:bg-white focus:border-zinc-300 transition-all" />
                                  <input type="password" value={userSettings.supabaseKey} onChange={e => updateSettings('supabaseKey', e.target.value)} placeholder="Service Role / Anon Key" className="w-full bg-zinc-50 border border-zinc-100 rounded-xl p-4 text-xs font-bold mono focus:bg-white focus:border-zinc-300 transition-all" />
                                  <div onClick={() => setShowSqlGuide(true)} className="flex items-center justify-between px-4 py-3 bg-blue-50/50 rounded-xl border border-blue-100/50 cursor-pointer hover:bg-blue-100/50 transition-all group">
                                      <div className="flex items-center gap-2">
                                          <FileText size={14} className="text-blue-500" />
                                          <p className="text-[10px] font-bold text-blue-700 uppercase">View Relational Schema</p>
                                      </div>
                                      <ChevronRight size={14} className="text-blue-300 group-hover:translate-x-1 transition-transform" />
                                  </div>
                              </div>
                          </div>

                          {/* Mode Toggle */}
                          <div className="flex items-center justify-between p-4 border border-zinc-100 rounded-2xl bg-zinc-50">
                             <div>
                                <h4 className="text-xs font-black uppercase tracking-widest text-zinc-900">Auto-Mode (Experimental)</h4>
                                <p className="text-[10px] text-zinc-500 mt-1">Accelerate asset generation via parallel threads.</p>
                             </div>
                             <button 
                               onClick={() => updateSettings('autoMode', !userSettings.autoMode)}
                               className={`w-10 h-6 rounded-full transition-colors relative ${userSettings.autoMode ? 'bg-blue-600' : 'bg-zinc-300'}`}
                             >
                                <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${userSettings.autoMode ? 'translate-x-4' : ''}`} />
                             </button>
                          </div>

                          {/* GitHub Section */}
                          <div className="space-y-6 pt-4 border-t border-zinc-100">
                              <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                      <Github size={16} className="text-zinc-400" />
                                      <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest">GitHub</label>
                                  </div>
                              </div>

                              {!githubUser ? (
                                  <div className="flex gap-2">
                                      <input 
                                        type="password" 
                                        value={userSettings.githubToken} 
                                        onChange={e => updateSettings('githubToken', e.target.value)} 
                                        placeholder="ghp_***" 
                                        className="flex-1 bg-zinc-50 border border-zinc-100 rounded-xl p-4 text-xs font-bold mono" 
                                      />
                                      <button onClick={handleFetchRepos} className="px-6 bg-zinc-900 text-white rounded-xl font-bold uppercase text-[10px]"><Link2 size={14}/></button>
                                  </div>
                              ) : (
                                  <div className="space-y-4">
                                      <div className="flex items-center gap-4 bg-zinc-50 p-4 rounded-2xl border border-zinc-100">
                                          <img src={githubUser.avatar_url} className="w-8 h-8 rounded-full" alt="" />
                                          <p className="text-xs font-black text-zinc-900">{githubUser.login}</p>
                                      </div>
                                      <div className="relative">
                                          <input 
                                            type="text" 
                                            placeholder="Search Repos..." 
                                            value={repoSearch}
                                            onChange={e => setRepoSearch(e.target.value)}
                                            className="w-full bg-zinc-50 border border-zinc-100 rounded-t-xl p-4 text-xs font-bold"
                                          />
                                          <div className="max-h-48 overflow-y-auto border-x border-b border-zinc-100 rounded-b-xl bg-white custom-scrollbar">
                                              {filteredRepos.map(r => (
                                                  <button key={r} onClick={() => updateSettings('githubRepo', r)} className={`w-full text-left p-3 text-[10px] font-bold uppercase hover:bg-zinc-50 ${userSettings.githubRepo === r ? 'text-blue-600' : ''}`}>{r}</button>
                                              ))}
                                          </div>
                                      </div>
                                  </div>
                              )}
                          </div>

                          {/* Danger Zone */}
                          <div className="space-y-6 pt-4 border-t border-zinc-100">
                              <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                      <AlertTriangle size={16} className="text-red-500" />
                                      <label className="block text-[10px] font-bold text-red-600 uppercase tracking-widest">Danger Zone</label>
                                  </div>
                              </div>
                              <div className="p-4 bg-red-50 rounded-2xl border border-red-100 flex items-center justify-between">
                                  <div>
                                      <h4 className="text-xs font-bold text-red-900 uppercase">Emergency Reset</h4>
                                      <p className="text-[10px] text-red-600 mt-1">Clear all local storage and reload.</p>
                                  </div>
                                  <button onClick={handleClearStorage} className="px-4 py-2 bg-white text-red-600 border border-red-200 rounded-lg text-[10px] font-black uppercase hover:bg-red-600 hover:text-white transition-all shadow-sm">
                                      Purge Local Archives
                                  </button>
                              </div>
                          </div>
                    </div>
                  )}
                  
                   <div className="p-6 border-t border-zinc-100 bg-zinc-50 shrink-0">
                      <button onClick={() => setShowSettings(false)} className="w-full py-4 bg-zinc-900 text-white rounded-2xl font-black uppercase text-xs tracking-[0.2em] shadow-soft hover:bg-zinc-800 transition-all">
                        Done & Close
                      </button>
                   </div>
              </div>
          </div>
      )}

      {/* Project Menu */}
      {isMenuOpen && (
          <div className="fixed inset-0 z-[100] bg-white flex flex-col items-center p-8 animate-in fade-in duration-300">
              <div className="text-center mt-20 mb-16 space-y-2">
                  <h2 className="text-5xl font-black tracking-tighter italic uppercase">Archives</h2>
                  <p className="text-zinc-500 font-bold uppercase tracking-[0.4em] text-[10px]">Relational Store Access • Swipe to Manage</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 w-full max-w-7xl overflow-y-auto p-4 custom-scrollbar">
                  {projects.map(p => (
                      <SwipeableCard 
                          key={p.id}
                          onSave={() => notify(`Project Bookmarked: ${p.name}`, 'success')}
                          onDismiss={() => {
                              // Simulated deletion - in production this would call repo.deleteProject
                              setProjects(prev => prev.filter(proj => proj.id !== p.id));
                              notify(`Project Dismissed: ${p.name}`, 'info');
                          }}
                      >
                        <div onClick={() => loadProject(p)} className="p-8 cursor-pointer group flex flex-col h-full bg-white">
                            <div className="flex items-center justify-between mb-8">
                                <div className="p-3 bg-zinc-100 rounded-2xl group-hover:bg-zinc-900 group-hover:text-white transition-all"><Layers size={24} /></div>
                                <span className="text-[10px] font-black px-3 py-1 rounded-full border border-zinc-100 uppercase tracking-tighter">{p.status}</span>
                            </div>
                            <h3 className="text-lg font-black tracking-tight mb-3 truncate italic">{p.name}</h3>
                            <div className="mt-auto pt-6 border-t border-zinc-50 flex items-center justify-between">
                                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">{new Date(p.last_modified).toLocaleDateString()}</span>
                                <ChevronRight size={16} className="text-zinc-300 group-hover:text-zinc-900 transition-transform group-hover:translate-x-1" />
                            </div>
                        </div>
                      </SwipeableCard>
                  ))}
              </div>
              <button onClick={() => setIsMenuOpen(false)} className="mt-16 w-16 h-16 rounded-full border border-zinc-200 hover:bg-zinc-900 hover:text-white flex items-center justify-center transition-all shadow-soft"><X size={32} /></button>
          </div>
      )}
    </div>
  );
};

export default App;
