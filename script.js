"use strict";

// ─── DOM References ───────────────────────────────────────────────────────────
const form = document.getElementById("optimize-form");
const fileInput = document.getElementById("file-input");
const dropzone = document.getElementById("dropzone");
const dropzoneTitle = document.getElementById("dropzone-title");
const jobDescTextarea = document.getElementById("job-description");
const strictModeCheckbox = document.getElementById("strict-mode");
const submitBtn = document.getElementById("submit-btn");
const btnText = document.getElementById("btn-text");
const loadingEl = document.getElementById("loading");
const loadingStep = document.getElementById("loading-step");
const errorBanner = document.getElementById("error-banner");
const errorMessage = document.getElementById("error-message");
const resultsSection = document.getElementById("results");
const scoreNumber = document.getElementById("score-number");
const scoreLabel = document.getElementById("score-label");
const scorePctLabel = document.getElementById("score-pct-label");
const scoreBar = document.getElementById("score-bar");
const keywordAlignmentEl = document.getElementById("keyword-alignment");
const missingKeywordsEl = document.getElementById("missing-keywords");
const improvementNotesEl = document.getElementById("improvement-notes");
const optimizedCVTextarea = document.getElementById("optimized-cv-textarea");
const downloadBtn = document.getElementById("download-btn");

// ─── State ────────────────────────────────────────────────────────────────────
let selectedFile = null;

// ─── Loading Steps ────────────────────────────────────────────────────────────
const LOADING_STEPS = [
  "Extracting keywords from job description…",
  "Analyzing CV structure and wording…",
  "Aligning skills and experience…",
  "Scoring ATS compatibility…",
  "Generating optimized version…",
];

let stepInterval = null;

function startLoadingSteps() {
  let idx = 0;
  loadingStep.textContent = LOADING_STEPS[idx];
  stepInterval = setInterval(() => {
    idx = (idx + 1) % LOADING_STEPS.length;
    loadingStep.textContent = LOADING_STEPS[idx];
  }, 2200);
}

function stopLoadingSteps() {
  clearInterval(stepInterval);
  stepInterval = null;
}

// ─── UI Helpers ───────────────────────────────────────────────────────────────
function showError(msg) {
  errorMessage.textContent = msg;
  errorBanner.classList.add("visible");
  errorBanner.scrollIntoView({ behavior: "smooth", block: "center" });
}

function hideError() {
  errorBanner.classList.remove("visible");
}

function setLoading(active) {
  if (active) {
    submitBtn.disabled = true;
    btnText.textContent = "Optimizing…";
    loadingEl.classList.add("visible");
    resultsSection.classList.remove("visible");
    hideError();
    startLoadingSteps();
  } else {
    submitBtn.disabled = false;
    btnText.textContent = "Optimize My CV";
    loadingEl.classList.remove("visible");
    stopLoadingSteps();
  }
}

function updateDropzone(file) {
  if (file) {
    dropzone.classList.add("has-file");
    dropzone.classList.remove("drag-over");
    dropzoneTitle.innerHTML = `<span class="file-name">✓ ${escapeHtml(file.name)}</span>`;
  } else {
    dropzone.classList.remove("has-file", "drag-over");
    dropzoneTitle.textContent = "Drag & drop your CV here";
  }
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

// ─── Drag & Drop ──────────────────────────────────────────────────────────────
dropzone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropzone.classList.add("drag-over");
});

dropzone.addEventListener("dragleave", () => {
  dropzone.classList.remove("drag-over");
});

dropzone.addEventListener("drop", (e) => {
  e.preventDefault();
  const file = e.dataTransfer.files[0];
  if (file && isValidFile(file)) {
    selectedFile = file;
    fileInput.files = e.dataTransfer.files;
    updateDropzone(file);
  } else {
    showError("Invalid file. Please upload a PDF or DOCX (max 5MB).");
  }
});

fileInput.addEventListener("change", () => {
  const file = fileInput.files[0];
  if (file && isValidFile(file)) {
    selectedFile = file;
    updateDropzone(file);
  } else if (file) {
    fileInput.value = "";
    selectedFile = null;
    updateDropzone(null);
    showError("Invalid file. Please upload a PDF or DOCX (max 5MB).");
  }
});

function isValidFile(file) {
  const allowedTypes = [
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/msword",
  ];
  const maxSize = 5 * 1024 * 1024;
  return allowedTypes.includes(file.type) && file.size <= maxSize;
}

// ─── Form Submit ──────────────────────────────────────────────────────────────
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  hideError();

  if (!selectedFile) {
    showError("Please upload your CV (PDF or DOCX).");
    dropzone.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  const jobDescription = jobDescTextarea.value.trim();
  if (!jobDescription) {
    showError("Please paste the job description.");
    jobDescTextarea.focus();
    return;
  }

  if (jobDescription.length < 50) {
    showError("Job description is too short. Please provide more detail.");
    jobDescTextarea.focus();
    return;
  }

  setLoading(true);

  try {
    const formData = new FormData();
    formData.append("cv", selectedFile);
    formData.append("jobDescription", jobDescription);
    formData.append("strictMode", strictModeCheckbox.checked ? "true" : "false");

    const response = await fetch("/api/optimize", {
      method: "POST",
      body: formData,
    });

    const json = await response.json();

    if (!response.ok) {
      throw new Error(json.error || `Server error (${response.status})`);
    }

    if (!json.success || !json.data) {
      throw new Error("Unexpected response from server.");
    }

    renderResults(json.data);
  } catch (err) {
    showError(err.message || "Something went wrong. Please try again.");
  } finally {
    setLoading(false);
  }
});

// ─── Render Results ───────────────────────────────────────────────────────────
function renderResults(data) {
  const score = Math.min(100, Math.max(0, parseInt(data.match_score, 10) || 0));

  // Score
  scoreNumber.innerHTML = `${score}<sup>%</sup>`;
  scorePctLabel.textContent = `${score}%`;
  scoreLabel.textContent = getScoreLabel(score);

  // Animate bar
  requestAnimationFrame(() => {
    setTimeout(() => {
      scoreBar.style.width = `${score}%`;
    }, 100);
  });

  // Keywords matched
  renderTags(keywordAlignmentEl, data.keyword_alignment, "match");

  // Missing keywords
  renderTags(missingKeywordsEl, data.missing_keywords, "missing");

  // Improvement notes
  improvementNotesEl.innerHTML = "";
  const notes = Array.isArray(data.improvement_notes) ? data.improvement_notes : [];
  if (notes.length === 0) {
    improvementNotesEl.innerHTML = "<li>No additional notes provided.</li>";
  } else {
    notes.forEach((note) => {
      const li = document.createElement("li");
      li.textContent = note;
      improvementNotesEl.appendChild(li);
    });
  }

  // Optimized CV
  optimizedCVTextarea.value = data.optimized_cv || "";

  // Show results
  resultsSection.classList.add("visible");
  resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderTags(container, items, type) {
  container.innerHTML = "";
  const list = Array.isArray(items) ? items : [];

  if (list.length === 0) {
    const span = document.createElement("span");
    span.className = "tag empty";
    span.textContent = type === "match" ? "None matched" : "None identified";
    container.appendChild(span);
    return;
  }

  list.forEach((keyword) => {
    const span = document.createElement("span");
    span.className = `tag ${type}`;
    span.textContent = keyword;
    container.appendChild(span);
  });
}

function getScoreLabel(score) {
  if (score >= 85) return "Excellent ATS alignment";
  if (score >= 70) return "Good alignment — minor tweaks needed";
  if (score >= 50) return "Moderate match — consider missing keywords";
  if (score >= 30) return "Low match — significant gaps detected";
  return "Poor alignment — major revision needed";
}

// ─── Download as PDF ──────────────────────────────────────────────────────────
downloadBtn.addEventListener("click", () => {
  const content = optimizedCVTextarea.value.trim();
  if (!content) return;

  // Use browser print API for PDF export
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    alert("Please allow popups to download the PDF.");
    return;
  }

  printWindow.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Optimized CV</title>
  <style>
    body {
      font-family: Georgia, 'Times New Roman', serif;
      font-size: 12pt;
      line-height: 1.7;
      color: #0e0e0e;
      max-width: 800px;
      margin: 40px auto;
      padding: 0 40px;
      white-space: pre-wrap;
    }
    @media print {
      body { margin: 0; }
    }
  </style>
</head>
<body>${escapeHtml(content)}</body>
</html>`);

  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => {
    printWindow.print();
    printWindow.close();
  }, 500);
});
