
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Octokit } from '@octokit/rest';
import { ForgeProject, UserSettings, RequirementPoint, ForgeStep, DesignOption, InterrogationQuestion, ForgeAsset, ComponentVariation, TechnicalBlueprint } from '../types';

// -- HELPERS --

async function base64ToBlob(base64: string): Promise<Blob> {
    const [header, data] = base64.split(',');
    const mime = header.match(/:(.*?);/)?.[1] || 'image/png';
    const binary = atob(data);
    const array = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        array[i] = binary.charCodeAt(i);
    }
    return new Blob([array], { type: mime });
}

// -- DATA LAYER ABSTRACTION --

class ProjectRepository {
    private supabase: SupabaseClient | null = null;
    private useLocal = true;
    private lastErrorTime = 0;

    constructor(private settings: UserSettings) {
        if (settings.supabaseUrl && settings.supabaseKey) {
            this.supabase = createClient(settings.supabaseUrl, settings.supabaseKey);
            this.useLocal = false; // Prefer remote if configured
        }
    }

    // --- ASSET MANAGEMENT ---
    
    async uploadAsset(projectId: string, assetId: string, base64: string): Promise<string> {
        if (!this.supabase || !base64.startsWith('data:')) return base64; // Fallback to base64 if local
        
        try {
            const blob = await base64ToBlob(base64);
            const path = `${projectId}/${assetId}.${blob.type.split('/')[1]}`;
            
            const { error } = await this.supabase.storage
                .from('assets')
                .upload(path, blob, { upsert: true, contentType: blob.type });

            if (error) throw error;
            
            const { data } = this.supabase.storage.from('assets').getPublicUrl(path);
            return data.publicUrl;
        } catch (e) {
            console.warn("Remote asset upload failed. Using local storage for asset.");
            return base64;
        }
    }

    // --- PROJECT CRUD ---

    async saveProject(project: ForgeProject): Promise<void> {
        // 1. Always save to local storage as an additive resource/backup
        this.saveLocal('projects', project);

        if (this.useLocal) {
            return;
        }

        try {
            const payload: any = {
                id: project.id,
                name: project.name,
                vision: project.vision,
                summary: project.summary,
                status: project.status,
                created_at: new Date(project.created_at).toISOString(),
                last_modified: new Date(project.last_modified).toISOString(),
                tech_stack: project.tech_stack,
                selected_design_id: project.selected_design_id,
                generated_code: project.generated_code,
                repo_url: project.repo_url,
                blueprint: project.blueprint, // JSONB
                style_system: project.style_system, // JSONB
                zenny_earned: project.zenny_earned
            };
            
            if (project.discovery_report !== undefined) {
                payload.discovery_report = project.discovery_report;
            }

            const { error: pError } = await this.supabase!.from('projects').upsert(payload);
            if (pError) throw pError;

            // Transform DesignOptions to snake_case for DB compatibility
            const designOptionsPayload = (project.design_options || []).map(d => ({
                id: d.id,
                project_id: project.id,
                style_name: d.styleName,
                description: d.description,
                image_url: d.imageUrl,
                selected: d.selected
            }));

            await Promise.all([
                this.upsertBatch('requirements', project.requirements.map(r => ({ ...r, project_id: project.id }))),
                this.upsertBatch('steps', project.steps.map(s => ({ ...s, project_id: project.id }))),
                this.upsertBatch('interrogations', project.interrogations.map(q => ({ ...q, project_id: project.id }))),
                this.upsertBatch('design_options', designOptionsPayload),
                this.upsertBatch('assets', project.assets.map(a => ({ ...a, project_id: project.id }))),
                this.upsertBatch('component_variations', project.component_variations?.map(cv => ({...cv, project_id: project.id})) || [])
            ]);

        } catch (e: any) {
            const now = Date.now();
            if (now - this.lastErrorTime > 5000) {
                console.error("Supabase Sync Failed: Ensure your SQL schema is initialized and connection strings are correct.", e.message || e);
                this.lastErrorTime = now;
            }
        }
    }

    async fetchProjects(): Promise<ForgeProject[]> {
        if (this.useLocal) return this.fetchLocal();

        try {
            const { data, error } = await this.supabase!
                .from('projects')
                .select(`
                    *,
                    requirements(*),
                    steps(*),
                    interrogations(*),
                    design_options(*),
                    assets(*),
                    component_variations(*)
                `)
                .order('last_modified', { ascending: false });

            if (error) throw error;
            
            return data.map((row: any) => ({
                ...row,
                created_at: new Date(row.created_at).getTime(),
                last_modified: new Date(row.last_modified).getTime(),
                requirements: row.requirements || [],
                steps: row.steps || [],
                interrogations: row.interrogations || [],
                // Map snake_case DB columns back to camelCase
                design_options: (row.design_options || []).map((d: any) => ({
                    id: d.id,
                    project_id: d.project_id,
                    styleName: d.style_name,
                    description: d.description,
                    imageUrl: d.image_url,
                    selected: d.selected
                })),
                assets: row.assets || [],
                component_variations: row.component_variations || []
            }));
        } catch (e) {
            console.warn("Relational fetch failed. Reverting to local Archives.");
            return this.fetchLocal();
        }
    }

    // --- INTERNAL UTILS ---

    private async upsertBatch(table: string, rows: any[]) {
        if (!rows.length) return;
        try {
            const { error } = await this.supabase!.from(table).upsert(rows);
            if (error) throw error;
        } catch(e: any) {
            console.warn(`Sync failed for table '${table}':`, e.message);
        }
    }

    // --- LOCAL STORAGE SIMULATION (SQLite-lite) ---
    
    private saveLocal(table: string, data: any) {
        if (typeof window === 'undefined' || !window.localStorage) return;
        const key = `forge_local_${table}`;

        try {
            if (table === 'projects') {
                const projects = this.fetchLocal();
                const idx = projects.findIndex(p => p.id === data.id);
                if (idx >= 0) projects[idx] = data;
                else projects.push(data);
                
                try {
                    localStorage.setItem(key, JSON.stringify(projects));
                } catch (e: any) {
                    if (this.isQuotaError(e)) {
                        console.warn("LocalStorage quota reached. Pruning archives...");
                        
                        // Strategy 1: Strip heavy assets from other projects
                        let optimizedProjects = projects.map(p => {
                            if (p.id !== data.id) {
                                return { 
                                    ...p, 
                                    steps: [], 
                                    assets: p.assets.map(a => ({...a, url: a.url.startsWith('data:') ? '' : a.url})),
                                    component_variations: [] 
                                }; 
                            }
                            return p;
                        });

                        try {
                            localStorage.setItem(key, JSON.stringify(optimizedProjects));
                        } catch (e2) {
                            if (this.isQuotaError(e2)) {
                                // Strategy 2: Remove oldest 30% of projects
                                console.warn("Quota critical. Evicting old projects.");
                                const sorted = optimizedProjects.sort((a, b) => b.last_modified - a.last_modified);
                                const keepCount = Math.max(1, Math.floor(sorted.length * 0.7));
                                const keptProjects = sorted.slice(0, keepCount);
                                
                                try {
                                    localStorage.setItem(key, JSON.stringify(keptProjects));
                                } catch (e3) {
                                    if (this.isQuotaError(e3)) {
                                         // Strategy 3: Nuclear option - Keep only current project
                                         console.warn("Quota emergency. Retaining only active project.");
                                         const activeOnly = projects.filter(p => p.id === data.id);
                                         try {
                                             localStorage.setItem(key, JSON.stringify(activeOnly));
                                         } catch (e4) {
                                             console.error("Local Storage failure. Project state too large to save.");
                                         }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        } catch (e) {
            console.error("Local storage access denied.", e);
        }
    }

    private isQuotaError(e: any): boolean {
        return e && (
            e.name === 'QuotaExceededError' || 
            e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || 
            e.code === 22 || 
            e.code === 1014
        );
    }

    private fetchLocal(): ForgeProject[] {
        if (typeof window === 'undefined' || !window.localStorage) return [];

        try {
            const raw = localStorage.getItem('forge_local_projects');
            return raw ? JSON.parse(raw) : [];
        } catch (e) { 
            return []; 
        }
    }
}

// -- EXPORTS --

export const getRepository = (settings: UserSettings) => new ProjectRepository(settings);

export const generateBlueprintToSQL = (blueprint: TechnicalBlueprint | undefined): string => {
    if (!blueprint || !blueprint.dataModels || blueprint.dataModels.length === 0) {
        return "-- No data models detected in blueprint.";
    }

    let sql = `-- Generated SQL for ${blueprint.dataModels.length} models\n\n`;

    blueprint.dataModels.forEach(model => {
        const tableName = model.name.toLowerCase().replace(/\s+/g, '_');
        sql += `CREATE TABLE IF NOT EXISTS public.${tableName} (\n`;
        sql += `  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,\n`;
        sql += `  created_at TIMESTAMPTZ DEFAULT NOW(),\n`;
        
        model.fields.forEach(field => {
            // Simple type inference
            const colName = field.split(':')[0]?.trim().toLowerCase().replace(/\s+/g, '_') || 'unknown';
            let type = 'TEXT';
            const fLower = field.toLowerCase();
            if (fLower.includes('number') || fLower.includes('count') || fLower.includes('price')) type = 'NUMERIC';
            if (fLower.includes('bool') || fLower.includes('is_')) type = 'BOOLEAN';
            if (fLower.includes('date') || fLower.includes('time')) type = 'TIMESTAMPTZ';
            if (fLower.includes('json') || fLower.includes('meta')) type = 'JSONB';
            
            sql += `  ${colName} ${type},\n`;
        });
        
        // Remove trailing comma
        sql = sql.replace(/,\n$/, '\n');
        sql += `);\n\n`;
        
        sql += `ALTER TABLE public.${tableName} ENABLE ROW LEVEL SECURITY;\n`;
        sql += `CREATE POLICY "Public read access" ON public.${tableName} FOR SELECT USING (true);\n`;
        sql += `CREATE POLICY "Public insert access" ON public.${tableName} FOR INSERT WITH CHECK (true);\n\n`;
    });

    return sql;
};

export const getUserProfile = async (token: string) => {
    try {
        const octokit = new Octokit({ auth: token });
        const { data } = await octokit.users.getAuthenticated();
        return { login: data.login, avatar_url: data.avatar_url, name: data.name };
    } catch (e) { 
        console.error("GitHub Profile Fetch Failed: Check your token permissions.");
        return null; 
    }
};

export const listUserRepos = async (token: string) => {
    try {
        const octokit = new Octokit({ auth: token });
        const { data } = await octokit.repos.listForAuthenticatedUser({ sort: 'updated', per_page: 100 });
        return data.map(repo => repo.full_name);
    } catch (e) { 
        return []; 
    }
};

export const listRepoBranches = async (token: string, repoFullName: string) => {
    try {
        const octokit = new Octokit({ auth: token });
        const [owner, repo] = repoFullName.split('/');
        const { data } = await octokit.repos.listBranches({ owner, repo });
        return data.map(b => b.name);
    } catch (e) { 
        return []; 
    }
};

export const commitToGithub = async (project: ForgeProject, message: string, settings: UserSettings) => {
    if (!settings.githubToken || !settings.githubRepo) {
        throw new Error("Missing GitHub Token or Repository configuration.");
    }
    
    // We do NOT wrap this in a top-level try-catch so the UI can display the specific error message
    const octokit = new Octokit({ auth: settings.githubToken });
    const [owner, repo] = settings.githubRepo.split('/');
    const branch = settings.githubBranch || 'main';
    
    const files: { path: string; content: string }[] = [];

    // 1. Core Documentation
    if (project.blueprint) {
        files.push({ path: 'docs/blueprint.json', content: JSON.stringify(project.blueprint, null, 2) });
        
        // Generate Markdown Architecture
        const blueprintMd = `# Technical Architecture\n\n## Components\n${project.blueprint.components.map(c => `### ${c.name}\n*${c.responsibility}*\n- State: ${c.stateRequired.join(', ')}\n`).join('\n')}\n\n## Data Models\n${project.blueprint.dataModels.map(m => `### ${m.name}\n- Fields: ${m.fields.join(', ')}\n- Rel: ${m.relationships}\n`).join('\n')}`;
        files.push({ path: 'docs/architecture.md', content: blueprintMd });
    }

    // 2. Design System
    if (project.style_system) {
        files.push({ path: 'docs/design_system.json', content: JSON.stringify(project.style_system, null, 2) });
    }

    // 3. Discovery Report
    if (project.discovery_report) {
        const discoveryMd = `# Discovery Report\n\n**Core Problem:** ${project.discovery_report.coreProblem}\n**Target Audience:** ${project.discovery_report.targetAudience}\n**Strategy:** ${project.discovery_report.distributionStrategy}\n\n## Reasoning\n${project.discovery_report.distributionReasoning}\n\n## Success Metrics\n${project.discovery_report.successMetrics.map(m => `- ${m}`).join('\n')}`;
        files.push({ path: 'docs/discovery_report.md', content: discoveryMd });
    }

    // 4. Main App Code
    if (project.generated_code) {
        files.push({ path: 'src/App.tsx', content: project.generated_code });
    }

    // 5. Component Variations (The Library)
    if (project.component_variations && project.component_variations.length > 0) {
        project.component_variations.forEach((v, i) => {
             const cleanName = v.component_name.replace(/[^a-zA-Z0-9]/g, '');
             const filename = `${cleanName}_Var${i + 1}.tsx`;
             files.push({ path: `src/components/variations/${filename}`, content: v.code_snippet });
        });
    }
    
    // 6. Netlify Config
    files.push({
        path: 'netlify.toml',
        content: `[build]\n  command = "npm run build"\n  publish = "dist"\n\n[[redirects]]\n  from = "/*"\n  to = "/index.html"\n  status = 200`
    });
    
    // 7. README
    files.push({
        path: 'README.md',
        content: `# ${project.name}\n\n${project.vision}\n\n## Distribution\nTarget: ${project.discovery_report?.distributionStrategy}\nAudience: ${project.discovery_report?.targetAudience}\n\n## Generated Resources\n- [Architecture](docs/architecture.md)\n- [Discovery Report](docs/discovery_report.md)\n\nGenerated by Agent Forge v4.`
    });

    // --- GIT DATA OPERATIONS ---
    // This sequence handles both existing branches and empty repositories (orphan commits)

    // A. Create Blobs in Parallel
    const treeItems = await Promise.all(files.map(async file => {
        const { data: blob } = await octokit.git.createBlob({ owner, repo, content: file.content, encoding: 'utf-8' });
        return { path: file.path, mode: '100644' as const, type: 'blob' as const, sha: blob.sha };
    }));

    // B. Get current HEAD (if exists)
    let latestSha: string | null = null;
    let baseTreeSha: string | undefined = undefined;

    try {
        const { data: refData } = await octokit.git.getRef({ owner, repo, ref: `heads/${branch}` });
        latestSha = refData.object.sha;
        const { data: commitData } = await octokit.git.getCommit({ owner, repo, commit_sha: latestSha });
        baseTreeSha = commitData.tree.sha;
    } catch (e) {
        // If 404/409, the branch doesn't exist or repo is empty. 
        // We proceed with latestSha = null, effectively creating an initial commit or orphan branch.
        console.log("Git Ref not found. Proceeding with orphan/initial commit.");
    }

    // C. Create Tree
    // If baseTreeSha is undefined, this creates a root tree (good for initial commit)
    const { data: newTree } = await octokit.git.createTree({ 
        owner, 
        repo, 
        base_tree: baseTreeSha, 
        tree: treeItems 
    });

    // D. Create Commit
    const parents = latestSha ? [latestSha] : [];
    const { data: newCommit } = await octokit.git.createCommit({ 
        owner, 
        repo, 
        message: `[Forge] ${message}`, 
        tree: newTree.sha, 
        parents 
    });

    // E. Update or Create Ref
    if (latestSha) {
        await octokit.git.updateRef({ owner, repo, ref: `heads/${branch}`, sha: newCommit.sha });
    } else {
        // Create the branch reference from scratch
        await octokit.git.createRef({ owner, repo, ref: `refs/heads/${branch}`, sha: newCommit.sha });
    }
    
    return `https://github.com/${settings.githubRepo}/tree/${branch}`;
};

export const SQL_SCHEMA_SCRIPT = `
-- 1. Projects Table
CREATE TABLE IF NOT EXISTS public.projects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    vision TEXT,
    summary TEXT,
    status TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_modified TIMESTAMPTZ DEFAULT NOW(),
    tech_stack TEXT[],
    selected_design_id TEXT,
    generated_code TEXT,
    repo_url TEXT,
    blueprint JSONB,
    style_system JSONB,
    discovery_report JSONB,
    zenny_earned INTEGER DEFAULT 0
);

ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS discovery_report JSONB;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS component_variations JSONB;

-- 2. Requirements Table
CREATE TABLE IF NOT EXISTS public.requirements (
    id TEXT PRIMARY KEY,
    project_id TEXT REFERENCES public.projects(id) ON DELETE CASCADE,
    category TEXT,
    item TEXT,
    specification TEXT,
    status TEXT
);

-- 3. Steps (Logs) Table
CREATE TABLE IF NOT EXISTS public.steps (
    id TEXT PRIMARY KEY,
    project_id TEXT REFERENCES public.projects(id) ON DELETE CASCADE,
    stage TEXT,
    message TEXT,
    timestamp BIGINT,
    type TEXT
);

-- 4. Design Options Table
CREATE TABLE IF NOT EXISTS public.design_options (
    id TEXT PRIMARY KEY,
    project_id TEXT REFERENCES public.projects(id) ON DELETE CASCADE,
    style_name TEXT,
    description TEXT,
    image_url TEXT,
    selected BOOLEAN DEFAULT false
);

-- 5. Interrogations Table
CREATE TABLE IF NOT EXISTS public.interrogations (
    id TEXT PRIMARY KEY,
    project_id TEXT REFERENCES public.projects(id) ON DELETE CASCADE,
    question TEXT,
    options TEXT[],
    answer TEXT
);

-- 6. Assets Table
CREATE TABLE IF NOT EXISTS public.assets (
    id TEXT PRIMARY KEY,
    project_id TEXT REFERENCES public.projects(id) ON DELETE CASCADE,
    name TEXT,
    type TEXT,
    url TEXT,
    description TEXT
);

-- 7. Component Variations (Relational)
CREATE TABLE IF NOT EXISTS public.component_variations (
    id TEXT PRIMARY KEY,
    project_id TEXT REFERENCES public.projects(id) ON DELETE CASCADE,
    component_name TEXT,
    code_snippet TEXT,
    description TEXT,
    created_at BIGINT
);

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all" ON public.projects FOR ALL USING (true) WITH CHECK (true);
ALTER TABLE public.requirements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all" ON public.requirements FOR ALL USING (true) WITH CHECK (true);
ALTER TABLE public.steps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all" ON public.steps FOR ALL USING (true) WITH CHECK (true);
ALTER TABLE public.design_options ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all" ON public.design_options FOR ALL USING (true) WITH CHECK (true);
ALTER TABLE public.interrogations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all" ON public.interrogations FOR ALL USING (true) WITH CHECK (true);
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all" ON public.assets FOR ALL USING (true) WITH CHECK (true);
ALTER TABLE public.component_variations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all" ON public.component_variations FOR ALL USING (true) WITH CHECK (true);
`;
