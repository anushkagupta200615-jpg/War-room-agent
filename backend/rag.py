import os
import uuid
import chromadb
from langchain_community.document_loaders import PyPDFLoader, TextLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_google_genai import GoogleGenerativeAIEmbeddings

# Initialize ChromaDB client
# Use a local persistent directory
CHROMA_PERSIST_DIR = os.path.join(os.path.dirname(__file__), "chroma_db")
chroma_client = chromadb.PersistentClient(path=CHROMA_PERSIST_DIR)

# We will use Gemini embeddings (Requires GOOGLE_API_KEY env var)
# If no key, we fallback to a simpler embedding or throw error
try:
    embeddings = GoogleGenerativeAIEmbeddings(model="models/embedding-001")
except Exception as e:
    print(f"Warning: Failed to initialize Google Embeddings. Ensure GOOGLE_API_KEY is set. Error: {e}")
    embeddings = None

def get_collection(collection_name: str = "war_room_docs"):
    return chroma_client.get_or_create_collection(name=collection_name)

async def process_document(file_path: str) -> str:
    """
    Parses a PDF or Markdown file, splits it into chunks, and stores in ChromaDB.
    Returns a unique document ID.
    """
    if file_path.endswith('.pdf'):
        loader = PyPDFLoader(file_path)
    else:
        loader = TextLoader(file_path)
        
    docs = loader.load()
    
    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200,
        length_function=len,
    )
    
    chunks = text_splitter.split_documents(docs)
    
    # Generate unique ID for this document run
    doc_id = str(uuid.uuid4())
    
    collection = get_collection()
    
    if embeddings:
        # Get embeddings and add to chroma
        texts = [chunk.page_content for chunk in chunks]
        metadatas = [{"source": file_path, "chunk": i, "doc_id": doc_id} for i in range(len(chunks))]
        ids = [f"{doc_id}_{i}" for i in range(len(chunks))]
        
        # We manually compute embeddings and add to collection to keep it simple without Langchain's vectorstore wrapper overhead
        emb_vectors = embeddings.embed_documents(texts)
        collection.add(
            embeddings=emb_vectors,
            documents=texts,
            metadatas=metadatas,
            ids=ids
        )
    else:
        # Fallback to chroma's default embeddings
        texts = [chunk.page_content for chunk in chunks]
        metadatas = [{"source": file_path, "chunk": i, "doc_id": doc_id} for i in range(len(chunks))]
        ids = [f"{doc_id}_{i}" for i in range(len(chunks))]
        collection.add(
            documents=texts,
            metadatas=metadatas,
            ids=ids
        )
        
    return doc_id

def get_context_for_doc(doc_id: str, query: str = "", n_results: int = 5) -> str:
    """
    Retrieves the context from ChromaDB for a specific document ID.
    """
    collection = get_collection()
    
    if embeddings:
        query_embedding = embeddings.embed_query(query)
        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=n_results,
            where={"doc_id": doc_id}
        )
    else:
        results = collection.query(
            query_texts=[query],
            n_results=n_results,
            where={"doc_id": doc_id}
        )
        
    if not results or not results['documents'] or not results['documents'][0]:
        return "No relevant context found."
        
    return "\n\n".join(results['documents'][0])
