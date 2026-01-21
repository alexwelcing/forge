
export enum OODAStage {
  OBSERVE = 'OBSERVE',
  ORIENT = 'ORIENT',
  DECIDE = 'DECIDE',
  ACT = 'ACT',
  IDLE = 'IDLE'
}

export enum ForgePhase {
  IDLE = 'IDLE',
  ANALYZING = 'ANALYZING',
  DISCOVERY_REVIEW = 'DISCOVERY_REVIEW', // New Phase
  ARCHITECTING = 'ARCHITECTING', 
  REQUIREMENTS_MATRIX = 'REQUIREMENTS_MATRIX', 
  STYLE_SELECTION = 'STYLE_SELECTION', 
  STYLE_DEFINING = 'STYLE_DEFINING',
  INTERROGATION = 'INTERROGATION',
  BUILDING = 'BUILDING',         
  DEPLOYED = 'DEPLOYED'          
}

export interface UserSettings {
  supabaseUrl: string;
  supabaseKey: string;
  githubToken: string;
  githubRepo: string;
  githubBranch: string;
  autoMode: boolean;
}

export interface ForgeStep {
  id: string;
  project_id?: string;
  stage: OODAStage;
  message: string;
  timestamp: number;
  type: 'info' | 'success' | 'warning' | 'error';
}

export interface SearchResult {
  title: string;
  uri: string;
}

export interface DiscoveryReport {
  coreProblem: string;
  targetAudience: string;
  distributionStrategy: 'web_saas' | 'mobile_pwa' | 'marketing_site' | 'internal_tool' | 'unknown';
  distributionReasoning: string;
  successMetrics: string[];
}

export interface TechnicalBlueprint {
  dataModels: {
    name: string;
    fields: string[];
    relationships: string;
  }[];
  components: {
    name: string;
    responsibility: string;
    stateRequired: string[];
    methods: string[];
  }[];
  logicFlows: string[];
  securityRequirements: string[];
}

export interface StyleSystem {
  colorPalette: {
    primary: string;
    secondary: string;
    background: string;
    surface: string;
    accent: string;
  };
  typography: {
    headingFont: string;
    bodyFont: string;
  };
  uiPatterns: {
    borderRadius: string;
    shadows: string;
    spacing: string;
    borderWidth: string;
  };
  vibeKeywords: string[];
}

export interface RequirementPoint {
  id: string;
  project_id?: string;
  category: string;
  item: string;
  specification: string; 
  status: 'pending' | 'approved';
}

export interface InterrogationQuestion {
  id: string;
  project_id?: string;
  question: string;
  options: string[];
  answer?: string;
}

export interface DesignOption {
  id: string;
  project_id?: string;
  styleName: string;
  description: string;
  imageUrl: string; 
  selected: boolean;
}

export interface ForgeAsset {
  id: string;
  project_id?: string;
  name: string;
  type: 'image' | 'video';
  url: string;
  description: string;
}

export interface ComponentVariation {
  id: string;
  project_id: string;
  component_name: string;
  code_snippet: string;
  description: string;
  created_at: number;
}

export interface ForgeProject {
  id: string;
  name: string;
  created_at: number;
  last_modified: number;
  status: ForgePhase;
  vision: string;
  summary: string;
  tech_stack: string[];
  
  // Relational Data (Loaded in memory for app usage)
  steps: ForgeStep[];
  requirements: RequirementPoint[];
  interrogations: InterrogationQuestion[];
  design_options: DesignOption[];
  assets: ForgeAsset[];
  component_variations?: ComponentVariation[];
  
  // JSON Blobs (for complex nested structures)
  discovery_report?: DiscoveryReport;
  blueprint?: TechnicalBlueprint;
  style_system?: StyleSystem;
  
  selected_design_id: string | null;
  generated_code?: string;
  repo_url?: string;

  zenny_earned: number;
  highest_rank: 'A' | 'B' | 'C' | 'D' | null;
}

export interface Notification {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
