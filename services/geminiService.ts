import { GoogleGenAI } from "@google/genai";
import { WIKI_CONTEXT } from "../constants";

let ai: GoogleGenAI | null = null;

if (process.env.API_KEY) {
  ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
}

export const getExplanation = async (userPrompt: string): Promise<string> => {
  if (!ai) {
    return "API Key not configured. Please set the API_KEY environment variable.";
  }

  try {
    const model = 'gemini-3-flash-preview';
    const systemInstruction = `You are an expert on Artificial Life and the Boids algorithm.
    Your goal is to explain concepts clearly and concisely to a user watching a simulation.
    Use the following context as your primary knowledge base:
    ${WIKI_CONTEXT}
    
    Keep answers relatively short (under 100 words) unless asked for detail. 
    Focus on connecting the visual behavior (dots moving) to the theoretical rules (Separation, Alignment, Cohesion).`;

    const response = await ai.models.generateContent({
      model,
      contents: userPrompt,
      config: {
        systemInstruction,
        temperature: 0.7,
      }
    });

    return response.text || "I couldn't generate an explanation at this time.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Sorry, I encountered an error while thinking about that.";
  }
};
