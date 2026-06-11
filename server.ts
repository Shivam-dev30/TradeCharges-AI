import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import fs from "fs";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import * as sqliteVec from "sqlite-vec";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const Database = require("better-sqlite3");

dotenv.config();

const API_KEY = process.env.VITE_GEMINI_API_KEY;
const ai = new GoogleGenAI({ apiKey: API_KEY });

function dotProduct(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    sum += a[i] * b[i];
  }
  return sum;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Load SQLite vector database if present
  const dbPath = path.join(process.cwd(), "src", "data", "tax_kb.db");
  let db: any = null;
  try {
    if (fs.existsSync(dbPath)) {
      db = new Database(dbPath);
      sqliteVec.load(db);
      console.log("Loaded SQLite Vector RAG Database.");
    } else {
      console.log("No SQLite database found. Ready to use fallback JSON embeddings.");
    }
  } catch (error) {
    console.error("Error loading SQLite RAG Database:", error);
  }

  // Load fallback knowledge base embeddings
  const kbPath = path.join(process.cwd(), "src", "data", "tax_kb_embeddings.json");
  let kb: any[] = [];
  try {
    if (fs.existsSync(kbPath)) {
      kb = JSON.parse(fs.readFileSync(kbPath, "utf-8"));
      console.log(`Loaded Fallback JSON RAG Knowledge Base: ${kb.length} chunks.`);
    } else {
      console.warn("Warning: Fallback JSON RAG Knowledge Base file not found at", kbPath);
    }
  } catch (error) {
    console.error("Error loading Fallback JSON RAG Knowledge Base:", error);
  }

  // API routes
  app.get("/api/stock/search", async (req, res) => {
    const { q } = req.query;
    if (!q) return res.status(400).json({ error: "Query required" });
    
    try {
      const response = await fetch(`https://query2.finance.yahoo.com/v1/finance/search?q=${q}&quotesCount=10&newsCount=0&listsCount=0`, {
        headers: { 'User-Agent': 'Mozilla/5.0' }
      });
      const data = await response.json();
      res.json(data);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch stock data" });
    }
  });

  app.get("/api/stock/price", async (req, res) => {
    const { symbol } = req.query;
    if (!symbol) return res.status(400).json({ error: "Symbol required" });
    
    try {
      const response = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${symbol}`, {
        headers: { 'User-Agent': 'Mozilla/5.0' }
      });
      const data = await response.json();
      res.json(data);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch stock price" });
    }
  });

  // RAG AI Chat Endpoint
  app.post("/api/chat", express.json(), async (req, res) => {
    const { prompt } = req.body;
    if (!prompt) return res.status(400).json({ error: "Prompt required" });

    try {
      let retrievedContext = "No specific tax context found.";
      
      if (API_KEY && !API_KEY.startsWith("AIzaSyDummy")) {
        // 1. Get embedding for the prompt
        const embedResponse = await ai.models.embedContent({
          model: "gemini-embedding-2",
          contents: prompt,
        });

        if (embedResponse.embeddings && embedResponse.embeddings[0] && embedResponse.embeddings[0].values) {
          const queryVector = embedResponse.embeddings[0].values;
          
          let topChunks: any[] = [];
          let searchedDb = false;

          // Try to search SQLite vector database
          if (db) {
            try {
              const queryVectorJson = JSON.stringify(queryVector);
              const rows = db.prepare(`
                WITH knn_matches AS (
                  SELECT rowid, distance
                  FROM vec_tax_chunks
                  WHERE embedding MATCH ?
                  AND k = 3
                )
                SELECT 
                  tc.category,
                  tc.title,
                  tc.content,
                  knn.distance
                FROM knn_matches knn
                JOIN tax_chunks tc ON tc.rowid = knn.rowid
                ORDER BY knn.distance ASC
              `).all(queryVectorJson);

              if (rows && rows.length > 0) {
                topChunks = rows.map((r: any) => ({
                  category: r.category,
                  title: r.title,
                  content: r.content
                }));
                searchedDb = true;
                console.log(`Retrieved ${topChunks.length} chunks from SQLite vector database.`);
              }
            } catch (dbError) {
              console.error("SQLite vector search error, falling back to JSON:", dbError);
            }
          }

          // Fallback: search JSON in memory
          if (!searchedDb && kb.length > 0) {
            console.log("Searching fallback JSON embeddings...");
            const similarities = kb.map((chunk: any) => ({
              ...chunk,
              similarity: dotProduct(queryVector, chunk.embedding),
            }));
            similarities.sort((a: any, b: any) => b.similarity - a.similarity);
            topChunks = similarities.slice(0, 3);
          }

          // Construct context text
          if (topChunks.length > 0) {
            retrievedContext = topChunks
              .map((c: any) => `Source: [${c.category}] ${c.title}\nContent: ${c.content}`)
              .join("\n\n");
          }
        }
      }

      // 5. Construct system instruction with retrieved context
      const systemInstruction = `
        You are a finance education assistant specializing in Indian stock market trading charges and taxation.
        Your name is TradeCharges AI Assistant.
        
        Use the following retrieved context from the official Indian tax knowledge base to answer the user's question accurately.
        If the context does not contain enough information, use your general knowledge of Indian taxation, but stick to the official rules.
        
        Retrieved Context:
        ${retrievedContext}
        
        Rules:
        - Use simple beginner-friendly language.
        - Provide examples.
        - Avoid complex legal terminology.
        - NEVER provide investment advice, stock tips, or buy/sell recommendations.
        - If asked for advice, say: "I can help explain trading charges and tax rules, but I cannot provide investment advice."
        - Always remind users that calculations are estimates.
      `;

      // 6. Call Gemini model to generate response with fallbacks
      let response;
      const modelsToTry = ["gemini-3.1-flash-lite-preview", "gemini-3.5-flash", "gemini-2.5-flash"];
      let lastError;
      
      for (const modelName of modelsToTry) {
        try {
          console.log(`Attempting generation with model: ${modelName}`);
          response = await ai.models.generateContent({
            model: modelName,
            contents: [{ parts: [{ text: prompt }] }],
            config: {
              systemInstruction,
              temperature: 0.5,
            },
          });
          console.log(`Generation succeeded with model: ${modelName}`);
          break; // Succeeded!
        } catch (err) {
          console.warn(`Model ${modelName} failed. Error:`, err);
          lastError = err;
        }
      }

      if (!response) {
        throw lastError || new Error("All generation models failed");
      }

      res.json({ response: response.text || "I'm sorry, I couldn't generate a response." });
    } catch (error) {
      console.error("RAG Chat Error:", error);
      res.status(500).json({ error: "Failed to generate chat response" });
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
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
