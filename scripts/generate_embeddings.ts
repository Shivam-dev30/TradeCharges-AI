import { GoogleGenAI } from "@google/genai";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

const API_KEY = process.env.VITE_GEMINI_API_KEY;

if (!API_KEY || API_KEY.startsWith("AIzaSyDummy")) {
  console.error("Error: Please provide a valid VITE_GEMINI_API_KEY in your .env file before running this script.");
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

interface TaxChunk {
  id: string;
  category: string;
  title: string;
  content: string;
}

interface EmbededChunk extends TaxChunk {
  embedding: number[];
}

async function generateEmbeddings() {
  const kbPath = path.join(process.cwd(), "src", "data", "tax_kb.json");
  const outputPath = path.join(process.cwd(), "src", "data", "tax_kb_embeddings.json");

  if (!fs.existsSync(kbPath)) {
    console.error(`Error: Knowledge base file not found at ${kbPath}`);
    process.exit(1);
  }

  console.log("Reading knowledge base...");
  const rawData = fs.readFileSync(kbPath, "utf-8");
  const chunks: TaxChunk[] = JSON.parse(rawData);

  console.log(`Generating embeddings for ${chunks.length} chunks...`);
  const embeddedChunks: EmbededChunk[] = [];

  for (const chunk of chunks) {
    console.log(`Processing [${chunk.category}] ${chunk.title}...`);
    try {
      // Create a combined text representation of the chunk for embedding
      const textToEmbed = `Category: ${chunk.category}\nTitle: ${chunk.title}\nContent: ${chunk.content}`;
      
      const response = await ai.models.embedContent({
        model: "gemini-embedding-2",
        contents: textToEmbed,
      });

      const responseCast = response as any;
      if (responseCast.embeddings && responseCast.embeddings[0] && responseCast.embeddings[0].values) {
        embeddedChunks.push({
          ...chunk,
          embedding: responseCast.embeddings[0].values,
        });
      } else {
        throw new Error("Invalid embedding response format");
      }
    } catch (error) {
      console.error(`Failed to generate embedding for chunk ${chunk.id}:`, error);
      process.exit(1);
    }
  }

  console.log(`Saving embedded chunks to ${outputPath}...`);
  fs.writeFileSync(outputPath, JSON.stringify(embeddedChunks, null, 2), "utf-8");
  console.log("Embeddings generated successfully!");
}

generateEmbeddings().catch((err) => {
  console.error("Unhandle error during generation:", err);
  process.exit(1);
});
