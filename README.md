# CV ATS Optimizer

A production-ready web application that makes your CV ATS-friendly and aligned to a job description — powered by Groq AI (Llama 3.3 70B). No login. No pricing. No fabricated experience.

---

## Features

- **ATS Optimization** — Rewrites your CV for Applicant Tracking Systems
- **Job Description Alignment** — Matches keywords and structure to the role
- **Zero Fabrication** — Never invents experience, companies, degrees, or dates
- **Match Score** — Visual ATS compatibility score with a progress bar
- **Keyword Analysis** — Shows matched and missing keywords side by side
- **Strict Mode** — Toggle to prevent any content expansion (wording-only refinement)
- **Editable Output** — Fully editable optimized CV with PDF download
- **No Login / No Pricing** — Completely open to use

---

## Tech Stack

- **Backend**: Node.js, Express, Multer, pdf-parse, Mammoth
- **AI**: Groq API (`llama-3.3-70b-versatile`)
- **Frontend**: Vanilla HTML/CSS/JavaScript (no frameworks)

---

## Project Structure

```
cv-ats-optimizer/
│
├── public/
│   ├── index.html      # App UI
│   ├── script.js       # Frontend logic
│   └── styles.css      # Styling
│
├── server/
│   ├── server.js       # Express server & routes
│   └── groqService.js  # Groq API integration
│
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/your-username/cv-ats-optimizer.git
cd cv-ats-optimizer
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

```bash
cp .env.example .env
```

Open `.env` and add your Groq API key:

```
GROQ_API_KEY=your_groq_api_key_here
PORT=3000
```

Get your free API key at [https://console.groq.com](https://console.groq.com)

### 4. Run locally

```bash
npm start
```

Or with auto-reload during development:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Deploy to Render

1. Push this repo to GitHub
2. Go to [https://render.com](https://render.com) → **New Web Service**
3. Connect your GitHub repo
4. Set the following:
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Environment**: Node
5. Add environment variable:
   - `GROQ_API_KEY` = your key
6. Click **Deploy**

---

## Deploy to Vercel

> Note: Vercel is optimized for serverless. For this Express app, use Vercel with a `vercel.json` config.

1. Install Vercel CLI:
   ```bash
   npm i -g vercel
   ```

2. Create `vercel.json` in the root:
   ```json
   {
     "version": 2,
     "builds": [{ "src": "server/server.js", "use": "@vercel/node" }],
     "routes": [
       { "src": "/api/(.*)", "dest": "server/server.js" },
       { "src": "/(.*)", "dest": "public/$1" }
     ]
   }
   ```

3. Deploy:
   ```bash
   vercel --prod
   ```

4. Add `GROQ_API_KEY` in Vercel's **Settings → Environment Variables**

---

## Environment Variables

| Variable       | Required | Description                             |
|----------------|----------|-----------------------------------------|
| `GROQ_API_KEY` | ✅ Yes    | Your Groq API key from console.groq.com |
| `PORT`         | No       | HTTP port (default: 3000)               |

---

## Security Notes

- The Groq API key is **never** exposed to the frontend
- File uploads are validated for type (PDF/DOCX) and size (max 5MB)
- All processing is in-memory — no files are written to disk
- No user data is stored anywhere

---

## License

MIT
