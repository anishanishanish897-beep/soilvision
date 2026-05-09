import { GoogleGenAI, Type, Content } from "@google/genai";

export interface SoilData {
  n: number;
  p: number;
  k: number;
  ph: number;
  moisture: number;
  region?: string;
  season?: string;
}

export interface CropRecommendation {
  cropName: string;
  description: string;
  suitabilityScore: number;
  growingTips: string[];
}

export interface FertilizerRecommendation {
  fertilizerName: string;
  reason: string;
  applicationGuide: string;
}

export interface AgriculturalAdvice {
  crops: CropRecommendation[];
  fertilizers: FertilizerRecommendation[];
  generalAdvice: string;
  soilHealthStatus: "Excellent" | "Good" | "Fair" | "Poor";
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function getAgriculturalAdvice(data: SoilData): Promise<AgriculturalAdvice> {
  const prompt = `As a professional agricultural scientist, analyze the following soil profile:
  N: ${data.n} mg/kg, P: ${data.p} mg/kg, K: ${data.k} mg/kg, pH: ${data.ph}, Moisture: ${data.moisture}%
  Region: ${data.region || "Not specified"}
  Current Season: ${data.season || "Not specified"}

  Recommendations:
  1. 3 optimal crops suitable for this soil AND current season. For each, give a suitability reason (1 sentence) and 3 short tips with emojis.
  2. Fertilizers with reasons and step-by-step usage guides.
  3. A concise professional executive summary.
  4. Determine overall soil health status (Excellent, Good, Fair, Poor).

  Tone: Professional, expert, encouraging. Language: Simple. Response must be JSON.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            crops: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  cropName: { type: Type.STRING },
                  description: { type: Type.STRING },
                  suitabilityScore: { type: Type.NUMBER },
                  growingTips: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING }
                  }
                },
                required: ["cropName", "description", "suitabilityScore", "growingTips"]
              }
            },
            fertilizers: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  fertilizerName: { type: Type.STRING },
                  reason: { type: Type.STRING },
                  applicationGuide: { type: Type.STRING }
                },
                required: ["fertilizerName", "reason", "applicationGuide"]
              }
            },
            generalAdvice: { type: Type.STRING },
            soilHealthStatus: { type: Type.STRING, enum: ["Excellent", "Good", "Fair", "Poor"] }
          },
          required: ["crops", "fertilizers", "generalAdvice", "soilHealthStatus"]
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response text returned from AI");
    }
    
    return JSON.parse(text);
  } catch (err: any) {
    console.error("AI Analysis Error Details:", err);
    throw new Error(err?.message || "Failed to communicate with AI advisor.");
  }
}

export async function chatAboutAgriculture(message: string, history: Content[], soilContext?: SoilData): Promise<string> {
  const contextPrompt = soilContext 
    ? `The user's current soil profile is: N=${soilContext.n} mg/kg, P=${soilContext.p} mg/kg, K=${soilContext.k} mg/kg, pH=${soilContext.ph}, moisture=${soilContext.moisture}%, Region=${soilContext.region}, Season=${soilContext.season}. `
    : "";

  // Gemini chat history MUST start with the 'user' role.
  // If the first message in history is from 'model', we skip it for the API call.
  const correctedHistory = history.length > 0 && history[0].role === 'model' 
    ? history.slice(1) 
    : history;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        ...correctedHistory,
        { role: 'user', parts: [{ text: `${contextPrompt}${message}` }] }
      ],
      config: {
        systemInstruction: "You are 'AgroWise Pro', a sophisticated agricultural AI advisor. You provide expert, research-backed farming guidance. Your tone is professional, clear, and authoritative yet encouraging. Explain complex concepts in simple terms for the user. Focus on soil health, sustainability, and maximizing yield based on technical data."
      }
    });

    return response.text || "I apologize, I'm having trouble processing your request at the moment.";
  } catch (err: any) {
    console.error("AI Chat Error Details:", err);
    return "I'm sorry, I'm experiencing some connectivity issues with my Knowledge Base. Please try again in a moment.";
  }
}
