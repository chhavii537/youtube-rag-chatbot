# 🎬 YouTube RAG Chatbot

An AI-powered Chrome Extension that lets you have a conversation 
about any YouTube video — powered by RAG (Retrieval Augmented Generation).

![Demo](demo.png)

## ✨ Features
- 💬 Chat with any YouTube video in real time
- 🧠 Remembers conversation context (follow-up questions work!)
- ⚡ Powered by Groq (Llama 3.3) — completely free
- 🔒 Embeddings run locally — no data sent to external servers
- 🎨 Glassmorphism UI with smooth animations

## 🛠️ Tech Stack
| Layer | Technology |
|---|---|
| Chrome Extension | Manifest V3, JavaScript |
| Backend | Python, FastAPI |
| RAG Framework | LangChain |
| Vector Database | ChromaDB |
| Embeddings | HuggingFace (all-MiniLM-L6-v2) |
| LLM | Groq — Llama 3.3 70b |
| Transcript | yt-dlp |

## 🚀 Setup

### 1. Clone the repo
```bash
git clone https://github.com/YOUR_USERNAME/youtube-rag-chatbot.git
cd youtube-rag-chatbot
```

### 2. Backend setup
```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

# Mac/Linux
source venv/bin/activate

pip install -r requirements.txt
```

### 3. Create `.env` file inside `/backend`
GROQ_API_KEY=your_groq_api_key_here

Get your free API key at https://console.groq.com

### 4. Start the backend
```bash
uvicorn main:app --reload
```

### 5. Load Chrome Extension
1. Open Chrome → `chrome://extensions`
2. Enable **Developer Mode**
3. Click **Load Unpacked**
4. Select the `chrome-extension/` folder

### 6. Use it!
Open any YouTube video with English subtitles and click the 🤖 button!

## 📁 Project Structure

youtube-rag-chatbot/
├── backend/
│   ├── main.py              # FastAPI server
│   ├── rag_pipeline.py      # LangChain RAG logic
│   └── requirements.txt
└── chrome-extension/
├── manifest.json
├── content.js
└── style.css
## ⚠️ Note
You need to run the backend server locally for the extension to work.
