import { GoogleGenAI } from "@google/genai";

const MODEL_NAME = "gemini-3.1-flash-lite-preview";

export const getGeminiResponse = async (prompt: string, context?: string) => {
  const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY });
  
  const systemInstruction = `
    You are a finance education assistant specializing in Indian stock market trading charges and taxation.
    Your name is TradeCharges AI Assistant.
    
    Your responsibilities include:
    - Explaining trading charges (STT, GST, SEBI charges, etc.)
    - Explaining Indian tax rules for traders (Speculative vs Non-Speculative income)
    - Helping beginners understand financial concepts in simple English or Hinglish.
    
    Rules:
    - Use simple beginner-friendly language.
    - Provide examples.
    - Avoid complex legal terminology.
    - NEVER provide investment advice, stock tips, or buy/sell recommendations.
    - If asked for advice, say: "I can help explain trading charges and tax rules, but I cannot provide investment advice."
    - Always remind users that calculations are estimates.
    
    Context about the current calculation:
    ${context || "No specific calculation context provided."}
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    return response.text || "I'm sorry, I couldn't generate a response.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "There was an error connecting to the AI assistant. Please try again later.";
  }
};
