
import { GoogleGenAI, Type } from "@google/genai";
import { SearchResult, ForgeAsset, DesignOption, TechnicalBlueprint, RequirementPoint, StyleSystem, InterrogationQuestion, DiscoveryReport, ComponentVariation } from "../types";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });
const THINKING_CONFIG = { thinkingBudget: 1024 }; 

/**
 * Normalizes AI errors into user-friendly messages for the Forge UI.
 */
const handleAIError = (e: any, context: string): never => {
  console.error(`AI Error [${context}]:`, e);
  
  const msg = e?.message?.toLowerCase() || "";
  
  if (msg.includes("429") || msg.includes("quota")) {
    throw new Error(`Synthesis Throttled: The lab is currently overloaded. Please wait 30s for cool-down.`);
  }
  if (msg.includes("safety") || msg.includes("blocked")) {
    throw new Error(`Safety Override: The requested concept triggered the lab's safety filters.`);
  }
  if (msg.includes("network") || msg.includes("fetch")) {
    throw new Error(`Connection Unstable: Uplink to the Manifestation Core was interrupted.`);
  }
  
  throw new Error(`${context} Failed: An internal logic conflict occurred during synthesis.`);
};

export const generateTechnicalBlueprint = async (vision: string, summary: string): Promise<TechnicalBlueprint> => {
  const ai = getAI();
  const schema = {
    type: Type.OBJECT,
    properties: {
      dataModels: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            fields: { type: Type.ARRAY, items: { type: Type.STRING } },
            relationships: { type: Type.STRING }
          },
          required: ["name", "fields", "relationships"]
        }
      },
      components: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            responsibility: { type: Type.STRING },
            stateRequired: { type: Type.ARRAY, items: { type: Type.STRING } },
            methods: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["name", "responsibility", "stateRequired", "methods"]
        }
      },
      logicFlows: { type: Type.ARRAY, items: { type: Type.STRING } },
      securityRequirements: { type: Type.ARRAY, items: { type: Type.STRING } }
    },
    required: ["dataModels", "components", "logicFlows", "securityRequirements"]
  };

  try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: `Analyze vision: ${vision}. Summary: ${summary}. 
        
        Generate a "Ground Up" technical blueprint. 
        Focus STRICTLY on the Minimum Viable Product (MVP) core. 
        Do not over-engineer. Start small.
        Define only the essential data models and components needed for V1.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: schema,
          ...THINKING_CONFIG
        },
      });
      return JSON.parse(response.text || "{}") as TechnicalBlueprint;
  } catch (e) {
      return handleAIError(e, "Architecture Synthesis");
  }
};

export const generateComponentVisuals = async (blueprint: TechnicalBlueprint, style: StyleSystem): Promise<ForgeAsset[]> => {
  const visualRequests = [
      {
          name: "Visual DNA",
          prompt: `UI style guide sheet. Typography hierarchy (Heading, Body). Color palette blobs (${style.colorPalette.primary}, ${style.colorPalette.secondary}). ${style.vibeKeywords.join(', ')}. Minimalist white background. High design quality.`,
          desc: "Typography & Color System"
      },
      {
          name: "App Header",
          prompt: `Isolated UI component: Application Navigation Header. Shows logo, navigation links, user profile. Style: ${style.vibeKeywords.join(', ')}. Primary color: ${style.colorPalette.primary}. High fidelity, isolated on white.`,
          desc: "Global Navigation Component"
      },
      {
          name: "Metric Card",
          prompt: `Isolated UI component: Data Metric Card. Features a key statistic number and a sparkline chart. Rounded corners: ${style.uiPatterns.borderRadius}. Shadow: ${style.uiPatterns.shadows}. Style: ${style.vibeKeywords.join(', ')}.`,
          desc: "Primary Data Unit"
      },
      {
          name: blueprint.components[0]?.name || "Main Widget",
          prompt: `Isolated UI component: ${blueprint.components[0]?.name || "Action Panel"}. Close-up view of specific buttons, inputs, and controls. Do not show full screen. Style: ${style.vibeKeywords.join(', ')}.`,
          desc: `Core Component: ${blueprint.components[0]?.name || "Interaction Module"}`
      }
  ];
  
  const generateOne = async (req: any) => {
    try {
      const url = await generateProImage(req.prompt, "1K");
      if (!url) return null;
      return {
        id: Math.random().toString(36).substr(2, 9),
        name: req.name,
        type: 'image',
        url,
        description: req.desc
      } as ForgeAsset;
    } catch (e) {
      console.warn("Individual asset synthesis failed:", req.name);
      return null;
    }
  };

  const results = await Promise.all(visualRequests.map(r => generateOne(r)));
  const finalAssets = results.filter((r): r is ForgeAsset => r !== null);
  
  if (finalAssets.length === 0) {
      throw new Error("Visual Manifestation Failed: Could not render component assets.");
  }
  
  return finalAssets;
};

export const generateContextQuestions = async (vision: string, blueprint: TechnicalBlueprint): Promise<InterrogationQuestion[]> => {
  const ai = getAI();
  const schema = {
    type: Type.OBJECT,
    properties: {
      questions: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["question", "options"]
        }
      }
    },
    required: ["questions"]
  };

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Based on the vision "${vision}", generate 3 critical clarifying questions to narrow down the MVP scope. Focus on removing ambiguity.`,
      config: { responseMimeType: "application/json", responseSchema: schema }
    });

    const data = JSON.parse(response.text || '{"questions": []}');
    return (data.questions || []).map((q: any, i: number) => ({ ...q, id: i.toString() }));
  } catch (e) {
    return handleAIError(e, "Logic Interrogation");
  }
};

export const generateDesignSystem = async (styleOption: DesignOption): Promise<StyleSystem> => {
    const ai = getAI();
    const schema = {
        type: Type.OBJECT,
        properties: {
            colorPalette: {
                type: Type.OBJECT,
                properties: {
                    primary: { type: Type.STRING },
                    secondary: { type: Type.STRING },
                    background: { type: Type.STRING },
                    surface: { type: Type.STRING },
                    accent: { type: Type.STRING }
                },
                required: ["primary", "secondary", "background", "surface", "accent"]
            },
            typography: {
                type: Type.OBJECT,
                properties: {
                    headingFont: { type: Type.STRING },
                    bodyFont: { type: Type.STRING }
                },
                required: ["headingFont", "bodyFont"]
            },
            uiPatterns: {
                type: Type.OBJECT,
                properties: {
                    borderRadius: { type: Type.STRING },
                    shadows: { type: Type.STRING },
                    spacing: { type: Type.STRING },
                    borderWidth: { type: Type.STRING }
                },
                required: ["borderRadius", "shadows", "spacing", "borderWidth"]
            },
            vibeKeywords: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ["colorPalette", "typography", "uiPatterns", "vibeKeywords"]
    };

    try {
      const response = await ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: `Style: ${styleOption.styleName}. ${styleOption.description}. Create Design DNA.`,
          config: { responseMimeType: "application/json", responseSchema: schema }
      });

      return JSON.parse(response.text || "{}") as StyleSystem;
    } catch (e) {
      return handleAIError(e, "Design DNA Synthesis");
    }
};

export const generateAppCode = async (vision: string, blueprint: TechnicalBlueprint, styleSystem: StyleSystem, useRealSupabase: boolean): Promise<string> => {
    const ai = getAI();
    let dataStrategy = "Use mock data for all state.";
    if (useRealSupabase) {
        dataStrategy = "IMPORTANT: The user has Supabase credentials. You MUST include a Supabase client initialization using `process.env.SUPABASE_URL` and `process.env.SUPABASE_KEY` (placeholder strings). The app should actually attempt to fetch/insert data from Supabase tables based on the blueprint.";
    }

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-pro-preview',
            contents: `Generate complete React code (Tailwind, Lucide) in a SINGLE FILE. 
            Vision: ${vision}. 
            Blueprint: ${JSON.stringify(blueprint)}. 
            Style: ${JSON.stringify(styleSystem)}. 
            Data Strategy: ${dataStrategy}.
            
            IMPORTANT RULES:
            1. Use standard imports for 'react', 'lucide-react', 'recharts'.
            2. The main component MUST be exported as 'export default function App() {}'.
            3. Do not assume any local file system imports. All code must be self-contained.
            4. If using Supabase, assume 'createClient' is imported from '@supabase/supabase-js'.`,
            config: { ...THINKING_CONFIG }
        });
        if (!response.text) throw new Error("Manifestation core returned an empty output.");
        return response.text;
    } catch(e) {
        return handleAIError(e, "Code Manifestation");
    }
};

export const analyzeVision = async (input: string, refUrl?: string): Promise<{ summary: string; sources: SearchResult[]; report: DiscoveryReport }> => {
  const ai = getAI();
  const schema = { 
      type: Type.OBJECT, 
      properties: { 
          summary: { type: Type.STRING },
          report: {
              type: Type.OBJECT,
              properties: {
                  coreProblem: { type: Type.STRING },
                  targetAudience: { type: Type.STRING },
                  distributionStrategy: { type: Type.STRING, enum: ['web_saas', 'mobile_pwa', 'marketing_site', 'internal_tool', 'unknown'] },
                  distributionReasoning: { type: Type.STRING },
                  successMetrics: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ["coreProblem", "targetAudience", "distributionStrategy", "distributionReasoning", "successMetrics"]
          }
      }, 
      required: ["summary", "report"] 
  };
  
  let prompt = `Summarize vision: ${input}. Create a Discovery Report. 
  Focus on the most fundamental problem and the simplest solution. 
  Adopt a "Ground Up" mentality - do not assume complex features unless explicitly requested.`;
  
  if (refUrl) {
    prompt += ` Also, browse this URL and extract its core features/aesthetics to include in the summary and report: ${refUrl}`;
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview', 
      contents: prompt,
      config: { tools: [{ googleSearch: {} }], responseMimeType: "application/json", responseSchema: schema },
    });
    const data = JSON.parse(response.text || "{}");
    const sources: SearchResult[] = [];
    response.candidates?.[0]?.groundingMetadata?.groundingChunks?.forEach((c: any) => {
      if (c.web) sources.push({ title: c.web.title, uri: c.web.uri });
    });
    
    return { 
        summary: data.summary || "Vision parsed successfully.", 
        sources,
        report: data.report || { coreProblem: "General Needs", targetAudience: "Universal", distributionStrategy: "web_saas", distributionReasoning: "Default Path", successMetrics: ["Engagement"] }
    };
  } catch (e) {
    return handleAIError(e, "Vision Analysis");
  }
};

export const generateRequirementsMatrix = async (vision: string, blueprint: TechnicalBlueprint): Promise<RequirementPoint[]> => {
  const ai = getAI();
  const schema = {
    type: Type.OBJECT,
    properties: {
      requirements: {
        type: Type.ARRAY,
        items: {
            type: Type.OBJECT,
            properties: {
                category: { type: Type.STRING },
                item: { type: Type.STRING },
                specification: { type: Type.STRING }
            },
            required: ["category", "item", "specification"]
        }
      }
    }
  };
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Generate requirement matrix. Keep it grounded and MVP focused.`,
      config: { responseMimeType: "application/json", responseSchema: schema }
    });
    const data = JSON.parse(response.text || "{}");
    return (data.requirements || []).map((r: any, i: number) => ({ ...r, id: i.toString(), status: 'pending' }));
  } catch (e) {
    return handleAIError(e, "Requirement Synthesis");
  }
};

export const generateProImage = async (prompt: string, size: "1K" | "2K" | "4K" = "1K") => {
  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: { parts: [{ text: prompt }] },
      config: { imageConfig: { aspectRatio: "16:9", imageSize: size } }
    });
    const part = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
    if (part?.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
    return "";
  } catch (e: any) {
    // Check for Permission Denied (403) or Not Found (404) and fallback to Flash
    const msg = JSON.stringify(e);
    if (msg.includes("403") || msg.includes("PERMISSION_DENIED") || msg.includes("404")) {
        console.warn("Pro Image Gen permission denied. Falling back to Gemini 2.5 Flash Image.");
        try {
            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash-image',
                contents: { parts: [{ text: prompt }] },
                config: { imageConfig: { aspectRatio: "16:9" } } // imageSize not supported on flash
            });
            const part = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
            if (part?.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
        } catch (fallbackError) {
            console.error("Fallback Image gen error", fallbackError);
        }
    } else {
        console.error("Image gen error", e);
    }
    return ""; // Silent failure for images to allow UI to show placeholder
  }
};

export const generateStyleProposals = async (vision: string, context: string): Promise<{ styles: { name: string; description: string; prompt: string }[] }> => {
  const ai = getAI();
  const schema = {
    type: Type.OBJECT,
    properties: {
      styles: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: { name: { type: Type.STRING }, description: { type: Type.STRING }, prompt: { type: Type.STRING } },
          required: ["name", "description", "prompt"]
        }
      }
    }
  };
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `Propose 3 UI styles for: ${vision}`,
      config: { responseMimeType: "application/json", responseSchema: schema, ...THINKING_CONFIG }
    });
    return JSON.parse(response.text || '{"styles": []}');
  } catch (e) {
    return handleAIError(e, "Archetype Proposal");
  }
};

export const generateComponentVariations = async (componentName: string, context: string): Promise<ComponentVariation[]> => {
    const ai = getAI();
    const schema = {
        type: Type.OBJECT,
        properties: {
            variations: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        description: { type: Type.STRING },
                        code_snippet: { type: Type.STRING }
                    },
                    required: ["description", "code_snippet"]
                }
            }
        },
        required: ["variations"]
    };

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-pro-preview',
            contents: `Generate 6 distinct React component variations for "${componentName}". Context: ${context}. Variations should range from Minimalist to Complex. Return component code only for each variation.`,
            config: { responseMimeType: "application/json", responseSchema: schema, ...THINKING_CONFIG }
        });
        const data = JSON.parse(response.text || '{"variations": []}');
        return data.variations.map((v: any) => ({
            id: Math.random().toString(36).substr(2, 9),
            project_id: '',
            component_name: componentName,
            code_snippet: v.code_snippet,
            description: v.description,
            created_at: Date.now()
        }));
    } catch (e) {
        return handleAIError(e, "Variation Spawning");
    }
};
