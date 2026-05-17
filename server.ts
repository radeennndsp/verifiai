import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";
import process from "process";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // Initialize Gemini
  const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  app.post("/api/analyze", async (req, res) => {
    try {
      const { text, imageBase64, mimeType } = req.body;

      if (!text && !imageBase64) {
        return res.status(400).json({ error: "Missing content to analyze" });
      }

      const prompt = `You are a professional security analyst specializing in digital fraud, phishing, and misinformation. 
      Analyze the following content (text and/or image) and provide a verdict on whether it is a scam, phishing attempt, or contains misinformation.
      
      Respond with exactly this JSON structure:
      {
        "verdict": "Safe" | "Caution" | "Danger",
        "score": number (0-100, where 100 is most dangerous),
        "summary": "Short 1-sentence summary of the finding",
        "reasoning": "Detailed explanation of why this verdict was reached, pointing out specific red flags"
      }
      
      Content to analyze:
      ${text ? 'Text: ' + text : ''}
      ${imageBase64 ? 'Image provided.' : ''}`;

      const contents = [];
      const parts = [];
      
      if (text) {
        parts.push({ text: text });
      }
      
      if (imageBase64) {
        parts.push({
          inlineData: {
            mimeType: mimeType || "image/jpeg",
            data: imageBase64
          }
        });
      }
      
      parts.push({ text: "Analyze the content and return the JSON verdict." });

      const response = await genAI.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: { parts: parts },
        config: {
          systemInstruction: "You are a world-class cybersecurity and fraud detection expert. Your goal is to keep users safe from digital threats.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              verdict: { type: Type.STRING, enum: ["Safe", "Caution", "Danger"] },
              score: { type: Type.NUMBER },
              summary: { type: Type.STRING },
              reasoning: { type: Type.STRING }
            },
            required: ["verdict", "score", "summary", "reasoning"]
          }
        }
      });

      const analysisRaw = response.text;
      const analysis = JSON.parse(analysisRaw);

      res.json(analysis);
    } catch (error) {
      console.error("Analysis error:", error);
      res.status(500).json({ error: "Failed to analyze content" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
