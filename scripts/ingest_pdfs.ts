import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import * as sqliteVec from "sqlite-vec";
import { GoogleGenAI } from "@google/genai";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const Database = require("better-sqlite3");
const pdf = require("pdf-parse");

dotenv.config();

const API_KEY = process.env.VITE_GEMINI_API_KEY;
if (!API_KEY || API_KEY.startsWith("AIzaSyDummy")) {
  console.error("Error: Please provide a valid VITE_GEMINI_API_KEY in your .env file.");
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

// Local paths
const DOCS_DIR = path.join(process.cwd(), "documents");
const DB_PATH = path.join(process.cwd(), "src", "data", "tax_kb.db");

// Ensure documents directory exists
if (!fs.existsSync(DOCS_DIR)) {
  fs.mkdirSync(DOCS_DIR, { recursive: true });
}

// Pure JS Recursive Character Text Splitter
function splitTextIntoChunks(text: string, chunkSize: number = 1000, chunkOverlap: number = 200): string[] {
  const chunks: string[] = [];
  let startIndex = 0;
  
  // Clean whitespace/newlines a bit to clean up pdf noise
  const cleanedText = text.replace(/\r\n/g, "\n").replace(/ +/g, " ");

  while (startIndex < cleanedText.length) {
    let endIndex = startIndex + chunkSize;
    if (endIndex > cleanedText.length) {
      endIndex = cleanedText.length;
    } else {
      // Look for a reasonable separator near the boundary to avoid cutting words/sentences
      const separatorIdx = cleanedText.substring(startIndex, endIndex).lastIndexOf("\n");
      const spaceIdx = cleanedText.substring(startIndex, endIndex).lastIndexOf(" ");
      
      const relativeSplit = separatorIdx > chunkSize * 0.7 ? separatorIdx : (spaceIdx > chunkSize * 0.7 ? spaceIdx : -1);
      if (relativeSplit !== -1) {
        endIndex = startIndex + relativeSplit;
      }
    }
    
    const chunk = cleanedText.substring(startIndex, endIndex).trim();
    if (chunk.length > 50) { // Skip trivial chunks
      chunks.push(chunk);
    }
    
    startIndex = endIndex - chunkOverlap;
    if (startIndex < 0) startIndex = 0;
    if (endIndex === cleanedText.length) break;
  }
  
  return chunks;
}

async function runIngestion() {
  console.log("Initializing SQLite Database...");
  const db = new Database(DB_PATH);
  
  console.log("Loading sqlite-vec extension...");
  sqliteVec.load(db);

  // Enable WAL mode for performance
  db.pragma("journal_mode = WAL");

  // Create tables
  db.prepare(`
    CREATE TABLE IF NOT EXISTS tax_chunks (
      rowid INTEGER PRIMARY KEY AUTOINCREMENT,
      chunk_key TEXT UNIQUE,
      category TEXT,
      title TEXT,
      content TEXT
    )
  `).run();

  db.prepare(`
    CREATE VIRTUAL TABLE IF NOT EXISTS vec_tax_chunks USING vec0(
      rowid INTEGER PRIMARY KEY,
      embedding float[3072] distance_metric=cosine
    )
  `).run();

  console.log("Scanning documents directory...");
  const files = fs.readdirSync(DOCS_DIR).filter(f => f.endsWith(".pdf"));

  if (files.length === 0) {
    console.log(`\n========================================================================`);
    console.log(`⚠️ No PDF documents found in: ${DOCS_DIR}`);
    console.log(`Please copy your tax PDF files (e.g. 400-page tax manuals) into that folder.`);
    console.log(`Then run: npx.cmd tsx scripts/ingest_pdfs.ts`);
    console.log(`========================================================================\n`);
    db.close();
    return;
  }

  console.log(`Found ${files.length} PDF files to process.`);

  // Resolve correct parser constructor
  const PDFParseClass = pdf.PDFParse || (typeof pdf === "function" ? pdf : pdf.default);

  for (const file of files) {
    console.log(`\n---------------------------------------------------------`);
    console.log(`Processing file: ${file}`);
    const filePath = path.join(DOCS_DIR, file);
    
    const dataBuffer = fs.readFileSync(filePath);
    console.log("Extracting text from PDF (this might take a moment)...");
    
    const parser = new PDFParseClass({ data: dataBuffer });
    const info = await parser.getInfo();
    const pageCount = info.numpages || info.pages || "Unknown";
    
    const textResult = await parser.getText();
    const textContent = textResult.text;
    
    console.log(`Extracted text successfully. Pages: ${pageCount}, Char count: ${textContent.length}`);
    
    console.log("Chunking document...");
    const rawChunks = splitTextIntoChunks(textContent, 1000, 200);
    console.log(`Generated ${rawChunks.length} raw chunks.`);

    const keywords = [
      "securities transaction tax", "stt",
      "capital gain", "ltcg", "stcg", "short-term capital", "long-term capital",
      "futures", "options", "f&o", "derivative", "speculative", "intraday",
      "equity", "mutual fund", "dividend", "section 111a", "section 112a",
      "stamp duty", "tax regime"
    ];

    const chunks = rawChunks.filter(chunk => {
      const lower = chunk.toLowerCase();
      return keywords.some(kw => lower.includes(kw));
    });
    console.log(`Filtered: Retained ${chunks.length} chunks containing trading tax keywords (skipped ${rawChunks.length - chunks.length}).`);

    // Prepare inserts
    const insertChunk = db.prepare(`
      INSERT OR REPLACE INTO tax_chunks(chunk_key, category, title, content)
      VALUES (?, ?, ?, ?)
    `);

    const insertVec = db.prepare(`
      INSERT OR REPLACE INTO vec_tax_chunks(rowid, embedding)
      VALUES (?, ?)
    `);

    console.log("Generating embeddings and writing to SQLite...");
    let successCount = 0;
    
    for (let i = 0; i < chunks.length; i++) {
      const chunkText = chunks[i];
      const chunkKey = `${file}_chunk_${i}`;
      
      // Auto-retry block for robust API integration
      let retries = 3;
      let embedding: number[] | null = null;
      
      while (retries > 0) {
        try {
          const response = await ai.models.embedContent({
            model: "gemini-embedding-2",
            contents: chunkText,
          });
          
          const responseCast = response as any;
          if (responseCast.embeddings && responseCast.embeddings[0] && responseCast.embeddings[0].values) {
            embedding = responseCast.embeddings[0].values;
            break;
          }
        } catch (error: any) {
          retries--;
          const isRateLimit = error.message?.includes("429") || error.message?.includes("quota") || error.message?.includes("RESOURCE_EXHAUSTED");
          const waitTime = isRateLimit ? 15000 : 2000;
          console.warn(`  Warning: API call failed for chunk ${i} (Retries left: ${retries}). Error: ${error.message || error}. Waiting ${waitTime/1000}s...`);
          if (retries > 0) {
            await new Promise(resolve => setTimeout(resolve, waitTime));
          }
        }
      }
      
      if (embedding) {
        try {
          const category = "Official PDF Manual";
          const title = `${file} (Section ${i + 1})`;
          
          const info = insertChunk.run(chunkKey, category, title, chunkText);
          const rowid = info.lastInsertRowid;
          
          insertVec.run(BigInt(rowid), JSON.stringify(embedding));
          successCount++;
        } catch (dbError) {
          console.error(`  Database Error writing chunk ${i}:`, dbError);
        }
      }
      
      // Progress logging
      if ((i + 1) % 10 === 0 || i === chunks.length - 1) {
        console.log(`  Progress: ${i + 1}/${chunks.length} chunks processed (${successCount} saved)...`);
      }
      
      // Strict 750ms delay to stay well under the 100 requests-per-minute rate limit
      await new Promise(resolve => setTimeout(resolve, 750));
    }
    
    await parser.destroy();
    console.log(`Completed processing ${file}. Saved ${successCount}/${chunks.length} chunks.`);
  }

  console.log("\nAll documents ingested successfully!");
  
  // Verify total row count
  const count = db.prepare("SELECT count(*) as count FROM tax_chunks").get() as any;
  console.log(`Total chunks in SQLite database: ${count.count}`);
  
  db.close();
}

runIngestion().catch(error => {
  console.error("Ingestion failed with critical error:", error);
});
