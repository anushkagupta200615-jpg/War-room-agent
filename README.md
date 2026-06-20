# War Room Agent

## Brief Description
War Room Agent is a full-stack application that processes documents (PDF/Markdown) and streams the thought processes of agents as they "attack" or analyze the document. It uses a Retrieval-Augmented Generation (RAG) approach to index the document using ChromaDB and generates responses using Google's Gemini models.

## Architecture
The application is divided into two main components:

### Backend (FastAPI)
- **Framework:** FastAPI (Python)
- **Database:** ChromaDB (Vector Database)
- **AI Models:** Google Gemini (`gemini-1.5-pro` / `embedding-001`) via LangChain
- **Key Features:**
  - Document upload and processing (`/api/upload`)
  - Server-Sent Events (SSE) streaming for agent attack thought processes (`/api/stream-attack/{document_id}`)
- **Environment:** Managed via `.env` (excluding from version control for security)

### Frontend (React + Vite)
- **Framework:** React with Vite build tool
- **Styling:** Tailwind CSS (likely, based on the presence of `tailwind.config.js`)
- **Key Features:**
  - Connects to the backend APIs to upload documents.
  - Receives and displays the live streaming thought processes of the agents.
