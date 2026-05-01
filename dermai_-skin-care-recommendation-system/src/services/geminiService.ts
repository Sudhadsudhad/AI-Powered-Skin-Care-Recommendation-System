import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface AnalysisResult {
  skinType: "Acne" | "Oily" | "Dry" | "Normal";
  concerns: string[];
  morningRoutine: string[];
  nightRoutine: string[];
  recommendations: {
    name: string;
    brand: string;
    type: string;
    description: string;
    price: string;
  }[];
  indianSkincare: {
    homeRemedies: string[];
    ayurvedicTips: string[];
  };
  weatherTips: string[];
}

export const analyzeSkin = async (imageBase64: string, weatherData?: any): Promise<AnalysisResult> => {
  const model = "gemini-3-flash-preview";
  const prompt = `
    Analyze this face image for skincare purposes. 
    1. Detect skin type: Acne, Oily, Dry, or Normal.
    2. Identify skin concerns (e.g., redness, dark circles, pores).
    3. Provide a personalized Morning and Night routine.
    4. Recommend 3 specific products (Brand, Name, Type, Description, Price Range).
    5. Provide Indian skincare suggestions (Home remedies and Ayurvedic tips).
    6. Given the weather condition: ${JSON.stringify(weatherData || "Unknown")}, provide 2 specific weather-based tips.
    
    Return the result in strictly valid JSON format matching this structure:
    {
      "skinType": "one of the types",
      "concerns": ["concern1", "..."],
      "morningRoutine": ["step1", "..."],
      "nightRoutine": ["step1", "..."],
      "recommendations": [{"name": "string", "brand": "string", "type": "string", "description": "string", "price": "string"}],
      "indianSkincare": {"homeRemedies": ["remedy1", "..."], "ayurvedicTips": ["tip1", "..."]},
      "weatherTips": ["tip1", "tip2"]
    }
  `;

  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        parts: [
          { text: prompt },
          { inlineData: { mimeType: "image/jpeg", data: imageBase64.split(",")[1] || imageBase64 } }
        ]
      }
    ],
    config: {
      responseMimeType: "application/json"
    }
  });

  return JSON.parse(response.text || "{}");
};

export const chatWithDermAI = async (message: string, history: { role: string; content: string }[] = []) => {
  const chat = ai.chats.create({
    model: "gemini-3-flash-preview",
    config: {
      systemInstruction: "You are DermAI, a helpful and knowledgeable skincare assistant. Provide strictly short and concise answers (maximum 1-2 lines). Avoid long explanations. Be direct and expert."
    }
  });

  const response = await chat.sendMessage({ message });
  return response.text;
};
