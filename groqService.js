"use strict";

const axios = require("axios");

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "llama-3.3-70b-versatile";

const SYSTEM_PROMPT = `You are an expert ATS CV optimizer.
You must:
- Improve ATS readability
- Align keywords to job description
- Never fabricate experience
- Never add degrees, companies, or years
- Only optimize wording and structure

Provide output ONLY as valid JSON with this exact structure:
{
  "optimized_cv": "full optimized CV text",
  "match_score": "a number between 0 and 100",
  "keyword_alignment": ["keyword1", "keyword2"],
  "missing_keywords": ["missing1", "missing2"],
  "improvement_notes": ["note1", "note2"]
}

Do not include any text outside the JSON object. Do not wrap in markdown code blocks.`;

/**
 * Calls the Groq API to optimize a CV against a job description.
 * @param {string} cvText - The extracted CV text
 * @param {string} jobDescription - The job description text
 * @param {boolean} strictMode - If true, do not expand bullet points
 * @returns {Promise<object>} - Parsed JSON response from Groq
 */
async function optimizeCV(cvText, jobDescription, strictMode = false) {
  const strictInstruction = strictMode
    ? "\nIMPORTANT: Do not expand bullet points. Only refine wording."
    : "";

  const userMessage = `
CV TO OPTIMIZE:
${cvText}

JOB DESCRIPTION:
${jobDescription}
${strictInstruction}

Analyze the CV against the job description and return the optimized result as JSON.
`.trim();

  const response = await axios.post(
    GROQ_API_URL,
    {
      model: GROQ_MODEL,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userMessage },
      ],
      temperature: 0.3,
      max_tokens: 4096,
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      timeout: 60000,
    }
  );

  const raw = response.data.choices?.[0]?.message?.content;
  if (!raw) {
    throw new Error("Empty response from Groq API.");
  }

  // Strip markdown code fences if model wraps in them
  const cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error("Groq returned malformed JSON. Raw: " + cleaned.slice(0, 300));
  }

  // Normalize types
  parsed.match_score = String(parsed.match_score ?? "0").replace(/[^0-9]/g, "") || "0";
  parsed.keyword_alignment = Array.isArray(parsed.keyword_alignment)
    ? parsed.keyword_alignment
    : [];
  parsed.missing_keywords = Array.isArray(parsed.missing_keywords)
    ? parsed.missing_keywords
    : [];
  parsed.improvement_notes = Array.isArray(parsed.improvement_notes)
    ? parsed.improvement_notes
    : [];

  return parsed;
}

module.exports = { optimizeCV };
