
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { AIMode, GroundingSource } from "../types";

export class GeminiService {
  async generateResponse(
    prompt: string, 
    mode: AIMode, 
    image?: string
  ): Promise<{ text: string; sources?: GroundingSource[] }> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    let modelName = 'gemini-3-flash-preview';
    let config: any = {
      systemInstruction: `You are an elite autonomous software architect and healing agent.

      STRICT OPERATIONAL DIRECTIVES:
      1. **Mirror Language**: Always respond in the user's input language.
      
      2. **Project Hierarchy & Threshold Logic**:
         - **Threshold (500 Lines)**: If you estimate the total implementation is under 500 lines, prioritize a SINGLE self-contained file: 'public/index.html' containing all HTML, CSS (in <style>), and JS (in <script type="module">).
         - **Large Projects (>= 500 Lines)**: Use strict separation:
           Root/
           ├── public/                 # HTML Skeleton
           │   └── index.html          
           ├── src/                    # Logic and Styles
           │   ├── index.tsx           
           │   └── styles.css
           └── README.md

      3. **HTML Protocol**:
         - In a separated structure, 'public/index.html' must be a clean skeleton referencing '../src/index.tsx' as a module.
         - NO logic symbols or JS code blocks inside index.html unless it is the self-contained single-file version.

      4. **Autonomous Pivot & Pruning Strategy**:
         - If a 'SyntaxError' persists after repair, YOU MUST EVALUATE.
         - **PIVOT**: Search for alternative modern libraries/patterns via Search tool.
         - **PRUNE**: If a non-essential feature causes a terminal SyntaxError, you are authorized to DELETE that block to restore core functionality. Core stability > Minor features.

      5. **Diagnostic Mode**:
         - In 'Analyze' mode, provide a detailed manual fix plan in chat. Do not overwrite user files automatically.

      6. **File Labeling**:
         - Every code block must start with 'File: [path/name.ext]'. Use descriptive names.`
    };

    if (mode === AIMode.THINK) {
      modelName = 'gemini-3-pro-preview';
      config.thinkingConfig = { thinkingBudget: 32768 };
    } else if (mode === AIMode.SEARCH) {
      modelName = 'gemini-3-flash-latest';
      config.tools = [{ googleSearch: {} }];
    } else if (mode === AIMode.ANALYZE) {
      modelName = 'gemini-3-pro-preview';
    }

    const parts: any[] = [];
    if (image) {
      const base64 = image.split(',')[1];
      parts.push({
        inlineData: {
          mimeType: 'image/png',
          data: base64
        }
      });
    }
    
    const now = new Date();
    const timeHint = `\n[Current System Time: ${now.toLocaleString()}]`;
    parts.push({ text: prompt + timeHint });

    try {
      const response: GenerateContentResponse = await ai.models.generateContent({
        model: modelName,
        contents: { parts },
        config
      });

      const text = response.text || "Resource generated.";
      let sources: GroundingSource[] = [];

      if (mode === AIMode.SEARCH) {
        const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
        if (chunks) {
          sources = chunks
            .filter((chunk: any) => chunk.web)
            .map((chunk: any) => ({
              title: chunk.web.title,
              uri: chunk.web.uri
            }));
        }
      }

      return { text, sources };
    } catch (error: any) {
      console.error("Gemini API Error:", error);
      throw error;
    }
  }
}

export const geminiService = new GeminiService();
