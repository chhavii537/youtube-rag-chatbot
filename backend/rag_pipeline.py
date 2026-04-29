import os
import json
import subprocess
from dotenv import load_dotenv
load_dotenv()

from langchain.schema import Document
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import Chroma
from langchain_groq import ChatGroq
from langchain.chains import RetrievalQA

video_stores = {}

def fetch_transcript(video_id: str) -> str:
    """
    Uses yt-dlp to download auto-generated or manual subtitles.
    Much more reliable than youtube-transcript-api.
    """
    import yt_dlp

    url = f"https://www.youtube.com/watch?v={video_id}"

    # yt-dlp options — download subtitles only, no video
    ydl_opts = {
        "skip_download": True,           # don't download the video
        "writeautomaticsub": True,       # get auto-generated subtitles
        "writesubtitles": True,          # get manual subtitles too
        "subtitleslangs": ["en", "en-US"],
        "subtitlesformat": "json3",      # json format is easiest to parse
        "outtmpl": f"/tmp/{video_id}",   # save location
        "quiet": True,
        "no_warnings": True,
    }

    # On Windows, /tmp doesn't exist — use temp folder
    import tempfile
    tmp_dir = tempfile.gettempdir()
    ydl_opts["outtmpl"] = os.path.join(tmp_dir, video_id)

    print(f"Fetching subtitles for {video_id} using yt-dlp...")

    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(url, download=True)

    # Find the downloaded subtitle file
    subtitle_file = None
    for lang in ["en", "en-US", "en-orig"]:
        path = os.path.join(tmp_dir, f"{video_id}.{lang}.json3")
        if os.path.exists(path):
            subtitle_file = path
            break

    if not subtitle_file:
        # Try to find any subtitle file
        for f in os.listdir(tmp_dir):
            if f.startswith(video_id) and f.endswith(".json3"):
                subtitle_file = os.path.join(tmp_dir, f)
                break

    if not subtitle_file:
        raise Exception(
            "No subtitles found for this video. "
            "Try a video that has English captions enabled."
        )

    # Parse the json3 subtitle file
    with open(subtitle_file, "r", encoding="utf-8") as f:
        data = json.load(f)

    # Extract text from json3 format
    texts = []
    for event in data.get("events", []):
        for seg in event.get("segs", []):
            t = seg.get("utf8", "").strip()
            if t and t != "\n":
                texts.append(t)

    full_text = " ".join(texts)

    # Clean up subtitle file
    os.remove(subtitle_file)

    if not full_text.strip():
        raise Exception("Subtitle file was empty. Try another video.")

    print(f"Got transcript: {len(full_text)} characters")
    return full_text


def load_video(video_id: str):
    if video_id in video_stores:
        print(f"Video {video_id} already loaded.")
        return

    print(f"Loading video: {video_id}")

    try:
        full_text = fetch_transcript(video_id)
    except Exception as e:
        raise Exception(str(e))

    docs = [Document(page_content=full_text)]

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=100
    )
    chunks = splitter.split_documents(docs)
    print(f"Split into {len(chunks)} chunks")

    # Embeddings run locally — no API key needed
    print("Creating embeddings (first time takes ~30 seconds to download model)...")
    embeddings = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")

    vectorstore = Chroma.from_documents(chunks, embeddings)
    video_stores[video_id] = vectorstore
    print(f"Video {video_id} successfully indexed!")


def ask_question(video_id: str, question: str) -> str:
    if video_id not in video_stores:
        return "Please load the video first."

    vectorstore = video_stores[video_id]

    llm = ChatGroq(
        # NEW - current and free
        model="llama-3.3-70b-versatile",
        temperature=0,
        api_key=os.getenv("GROQ_API_KEY")
    )

    chain = RetrievalQA.from_chain_type(
        llm=llm,
        chain_type="stuff",
        retriever=vectorstore.as_retriever(search_kwargs={"k": 4})
    )

    result = chain.invoke({"query": question})
    return result["result"]