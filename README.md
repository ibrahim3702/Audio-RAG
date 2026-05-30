# Audio-RAG — Video & Audio Lecture RAG Platform

A premium, minimalist web application that transforms lecture audio and video files into an interactive, context-aware Q&A engine. Upload your lectures, automatically transcribe and index them, and chat with your content in real-time.

Built using a completely **free-tier and zero-local-hardware compute stack**, offloading heavy processing entirely to cloud middleware and open-source models.

---

## 🏗️ Architecture Stack

### Frontend

* React
* Tailwind CSS
* Lucide Icons
* Browser `localStorage` for state persistence

### Backend

* FastAPI (Python 3.12)
* Google Colab / Kaggle Runtime

### Infrastructure

* Ngrok Static Domain
* Zilliz Cloud (Milvus Serverless)

### AI & ML Components

* AssemblyAI (Whisper-powered transcription)
* `BAAI/bge-small-en-v1.5` embeddings via Sentence Transformers
* Groq Cloud LLM Inference
* `llama-3.3-70b-versatile`

---

## 📁 Repository Structure

```text
samajh/
├── backend/
│   └── Audio_Rag.ipynb
│
└── frontend/
    ├── public/
    ├── src/
    ├── package.json
    ├── tailwind.config.js
    └── .env.example
```

---

# 🚀 Complete Setup Guide

## Phase 1 — Create Required Accounts & API Keys

You will need free accounts from the following services.

### 1. Ngrok

1. Create an account.
2. Obtain your Auth Token.
3. Claim a free static domain.

Example:

```text
your-subdomain.ngrok-free.app
```

---

### 2. AssemblyAI

1. Create an account.
2. Copy your API key.

This will be used for lecture transcription.

---

### 3. Groq Cloud

1. Create an account.
2. Generate an API key.

This will be used for LLM inference.

---

### 4. Zilliz Cloud (Milvus)

1. Create an account.
2. Create a Serverless Cluster.
3. Copy:

```text
Public Endpoint URI
API Token
```

These credentials will be used by the vector database.

---

# Phase 2 — Backend Setup (Google Colab)

The backend is designed to run on Google Colab to avoid local hardware requirements.

---

## Step 1: Upload Notebook

Upload:

```text
backend/lecture_rag_backend.ipynb
```

to Google Colab.

---

## Step 2: Install Dependencies

Run the following cell:

```bash
!pip install fastapi \
uvicorn \
pyngrok \
python-multipart \
assemblyai \
pymilvus \
langchain-text-splitters \
groq \
sentence-transformers
```

---

## Step 3: Configure Environment Variables

Locate the configuration block and replace the placeholders.

```python
NGROK_AUTH_TOKEN = "your_ngrok_token_here"
NGROK_STATIC_DOMAIN = "your-subdomain.ngrok-free.app"

aai.settings.api_key = "your_assemblyai_key_here"

groq_client = Groq(
    api_key="your_groq_api_key_here"
)

ZILLIZ_URI = "your_zilliz_uri_here"
ZILLIZ_TOKEN = "your_zilliz_token_here"
```

---

## Step 4: Run Notebook

Run all notebook cells.

---

## Step 5: Verify Backend Startup

At the bottom of the notebook output you should see:

```text
🚀 SECURE BACKEND RUNNING AT:
https://your-subdomain.ngrok-free.app
```

Keep the Colab tab open while using the application.

---

# Phase 3 — Frontend Setup

Open a terminal and move into the frontend directory.

```bash
cd frontend
```

---

## Step 1: Install Dependencies

```bash
npm install
```

---

## Step 2: Create Environment File

Linux / macOS:

```bash
touch .env
```

Windows PowerShell:

```powershell
New-Item .env
```

---

## Step 3: Configure API URL

Add the Ngrok URL generated in Phase 2.

### Vite

```env
VITE_API_URL=https://your-subdomain.ngrok-free.app
```

### Next.js

```env
NEXT_PUBLIC_API_URL=https://your-subdomain.ngrok-free.app
```

---

## Step 4: Start Frontend

```bash
npm run dev
```

Expected output:

```text
Local: http://localhost:5173
```

---

# 💻 Usage

### 1. Open the Application

Navigate to:

```text
http://localhost:5173
```

---

### 2. Upload Lecture

Drag and drop:

* MP4
* MOV
* AVI
* MP3
* WAV
* M4A

files into the upload area.

---

### 3. Processing Pipeline

The backend automatically performs:

```text
Upload
   ↓
AssemblyAI Transcription
   ↓
Text Chunking
   ↓
Embedding Generation
   ↓
Vector Storage (Zilliz)
   ↓
Ready for Chat
```

---

### 4. Ask Questions

Once processing completes, ask questions such as:

```text
What was the professor's explanation of TCP congestion control?

Summarize the lecture in 5 bullet points.

What examples were given for operating system scheduling?

Generate revision notes from the lecture.
```

The system retrieves relevant transcript chunks from Milvus and uses Groq's LLM to generate grounded responses.

---

# 🔍 RAG Pipeline Overview

```text
Lecture File
      │
      ▼
AssemblyAI
(Transcription)
      │
      ▼
Text Splitter
      │
      ▼
BGE Small Embeddings
      │
      ▼
Zilliz Cloud (Milvus)
      │
      ▼
Similarity Search
      │
      ▼
Groq LLM
      │
      ▼
Final Answer
```

---

# 🛠️ Tech Stack Summary

| Layer         | Technology              |
| ------------- | ----------------------- |
| Frontend      | React                   |
| Styling       | Tailwind CSS            |
| Icons         | Lucide                  |
| Backend       | FastAPI                 |
| Hosting       | Google Colab            |
| Tunnel        | Ngrok                   |
| Transcription | AssemblyAI              |
| Embeddings    | BAAI/bge-small-en-v1.5  |
| Vector DB     | Zilliz Cloud            |
| LLM           | Groq                    |
| Model         | llama-3.3-70b-versatile |

---

# 📌 Notes

* The backend remains active only while the Colab runtime is alive.
* Closing the notebook or losing the runtime will stop the API.
* Free-tier limits of AssemblyAI, Groq, Ngrok, and Zilliz apply.
* Using a static Ngrok domain prevents frontend URL changes between sessions.

---

# 📄 License

This project is intended for educational and research purposes.

Feel free to fork, modify, and extend the platform for your own learning and experimentation.
