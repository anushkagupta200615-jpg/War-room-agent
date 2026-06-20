# War Room Agent

### An AI system that pressure-tests your documents in real-time.

**🚀 Live Demo:** [https://frontend-red-alpha-78.vercel.app](https://frontend-red-alpha-78.vercel.app)

---

## The problem

Strategic plans, business proposals, and critical documents often lack objective, adversarial review. We build echo chambers around our ideas, and by the time real-world pressure hits, it's too late to fix the fundamental flaws. You need a team to tear your document apart before it ever sees the light of day.

---

## What it does

**War Room Agent** is a full-stack system that ingests your critical documents (PDF/Markdown) and streams the live thought processes of an adversarial AI agent attacking your strategy.

It uses Retrieval-Augmented Generation (RAG) to deeply understand your text, and Google Gemini to ruthlessly analyze it. As the agent processes the document, you watch its thoughts stream live on the dashboard, giving you real-time visibility into the weaknesses of your strategy.

---

## Architecture

The system is built on a modern, decoupled architecture:

```mermaid
graph TD
    User([User]) -->|Uploads Document| UI[React + Vite Frontend]
    User -->|Views Live Stream| UI
    
    UI -->|POST /api/upload| API[FastAPI Backend]
    UI -->|GET /api/stream-attack| API
    
    subgraph Backend Services
        API -->|Extract & Chunk| DocProcessor[Document Processor]
        DocProcessor -->|Store Embeddings| DB[(ChromaDB Vector Store)]
        
        API -->|Initiate Attack| Agent[LangChain Attack Agent]
        Agent <-->|Query Context| DB
        Agent <-->|LLM Calls| Gemini[Google Gemini API]
    end
```

### Components

- **Frontend (React + Vite):** A blazing-fast, Tailwind-styled interface that handles document uploads and renders the Server-Sent Events (SSE) stream of the agent's thought process.
- **Backend (FastAPI):** A high-performance Python API that manages the orchestration.
- **Vector Database (ChromaDB):** Stores the embedded document chunks for rapid contextual retrieval.
- **AI Engine (Google Gemini):** Powers the core adversarial reasoning, orchestrated via LangChain.
