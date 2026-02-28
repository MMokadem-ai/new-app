"use strict";

require("dotenv").config();

const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");
const { optimizeCV } = require("./groqService");

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Validate environment ─────────────────────────────────────────────────────
if (!process.env.GROQ_API_KEY) {
  console.error("[FATAL] GROQ_API_KEY is not set. Please configure your .env file.");
  process.exit(1);
}

// ─── Static files ─────────────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, "../public")));
app.use(express.json());

// ─── Multer configuration ─────────────────────────────────────────────────────
const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword",
];

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter(req, file, cb) {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Invalid file type. Only PDF and DOCX are accepted."));
    }
  },
});

// ─── Helper: extract text from uploaded buffer ────────────────────────────────
async function extractText(buffer, mimetype) {
  if (mimetype === "application/pdf") {
    const data = await pdfParse(buffer);
    return data.text;
  }
  // DOCX
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

// ─── Routes ───────────────────────────────────────────────────────────────────

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Main optimize endpoint
app.post("/api/optimize", upload.single("cv"), async (req, res) => {
  try {
    // Validate inputs
    if (!req.file) {
      return res.status(400).json({ error: "No CV file uploaded." });
    }

    const jobDescription = (req.body.jobDescription || "").trim();
    if (!jobDescription) {
      return res.status(400).json({ error: "Job description is required." });
    }
    if (jobDescription.length < 50) {
      return res.status(400).json({ error: "Job description is too short (minimum 50 characters)." });
    }

    const strictMode = req.body.strictMode === "true";

    // Extract CV text
    let cvText;
    try {
      cvText = await extractText(req.file.buffer, req.file.mimetype);
    } catch (err) {
      return res.status(422).json({ error: "Failed to extract text from CV: " + err.message });
    }

    if (!cvText || cvText.trim().length < 50) {
      return res.status(422).json({ error: "Could not extract readable text from the uploaded CV." });
    }

    // Call Groq
    const result = await optimizeCV(cvText, jobDescription, strictMode);

    return res.json({ success: true, data: result });
  } catch (err) {
    console.error("[/api/optimize error]", err.message);

    // Groq API errors
    if (err.response) {
      const status = err.response.status;
      if (status === 401) {
        return res.status(502).json({ error: "Invalid Groq API key." });
      }
      if (status === 429) {
        return res.status(429).json({ error: "Groq rate limit reached. Please try again shortly." });
      }
      return res.status(502).json({ error: "Groq API error: " + (err.response.data?.error?.message || status) });
    }

    return res.status(500).json({ error: "Internal server error: " + err.message });
  }
});

// ─── Multer error handler ─────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ error: "File exceeds 5MB limit." });
    }
    return res.status(400).json({ error: err.message });
  }
  if (err) {
    return res.status(400).json({ error: err.message });
  }
  next();
});

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`[server] CV ATS Optimizer running at http://localhost:${PORT}`);
});
