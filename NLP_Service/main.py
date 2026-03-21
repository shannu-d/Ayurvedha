from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import re
from importlib import resources
from symspellpy import SymSpell, Verbosity
from sentence_transformers import SentenceTransformer, util
import json
import logging

# Configure basic logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Ayurvedh NLP Microservice", description="Extracts symptoms from messy text")

# Add CORS so Node.js or React can call it directly if needed
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# 1. Initialize SymSpell for spell correction
print("Loading SymSpell dictionary...")
sym_spell = SymSpell(max_dictionary_edit_distance=2, prefix_length=7)

# Use importlib.resources to find the dictionary file inside the symspellpy package
with resources.path("symspellpy", "frequency_dictionary_en_82_765.txt") as dictionary_path:
    sym_spell.load_dictionary(str(dictionary_path), term_index=0, count_index=1)
print("SymSpell loaded!")

# 2. Initialize Sentence Transformer for semantic matching
print("Loading SentenceTransformer model (this takes a moment)...")
model = SentenceTransformer('all-MiniLM-L6-v2')
print("Model loaded!")

# 3. Load known symptoms from the dataset
print("Loading symptom dictionary...")
try:
    with open("symptoms.json", "r") as f:
        symptoms_db = json.load(f)
    known_symptoms = list(symptoms_db.keys())
    symptom_embeddings = model.encode(known_symptoms)
    print(f"Loaded {len(known_symptoms)} symptoms into vector space.")
except Exception as e:
    print(f"Error loading symptoms.json: {e}")
    known_symptoms = []

class SymptomRequest(BaseModel):
    text: str

def correct_spelling(text):
    """Tokenizes and corrects spelling by using smart word segmentation"""
    if not text:
        return ""
    
    # word_segmentation natively splits concatenated words like 'backpain' -> 'back pain' 
    # and fixes minor typos without randomly destroying valid unknown terms
    result = sym_spell.word_segmentation(text.lower())
    return result.corrected_string

@app.post("/nlp/extract")
async def extract_symptoms(request: SymptomRequest):
    logger.info(f"Received request: {request.text}")
    
    if not request.text or not request.text.strip():
        raise HTTPException(status_code=400, detail="Input text cannot be empty")
        
    text = request.text.strip()
    
    # Step 1: Spelling & Preprocessing
    cleaned_text = correct_spelling(text)
    logger.info(f"Cleaned text: {cleaned_text}")
    
    # Step 2: Split by common delimiters (and, or, commas)
    # This helps isolate distinct symptoms in a messy sentence
    phrases = re.split(r'\b(?:and|or|with)\b|,|\.', cleaned_text)
    
    detected_symptoms = []
    
    # Step 3: Semantic Matching against Vector DB
    if not known_symptoms:
        # Fallback if DB didn't load
        return {"original_text": text, "cleaned_text": cleaned_text, "detected_symptoms": [cleaned_text]}

    for phrase in phrases:
        phrase = phrase.strip()
        # Ignore extremely short phrases
        if len(phrase) < 3:
            continue
            
        # Encode the phrase and compare it to ALL known symptoms
        phrase_emb = model.encode(phrase)
        cos_scores = util.cos_sim(phrase_emb, symptom_embeddings)[0]
        
        # Find the best match
        best_match_idx = cos_scores.argmax().item()
        best_score = cos_scores[best_match_idx].item()
        
        # Threshold for semantic similarity.
        # e.g., "i cant sleep" to "insomnia" usually scores ~0.55 - 0.70 inside MiniLM
        logger.info(f"Phrase '{phrase}' best match: '{known_symptoms[best_match_idx]}' (Score: {best_score:.3f})")
        
        if best_score > 0.45:  # Tuned threshold for MiniLM on short phrases
            detected_symptoms.append(known_symptoms[best_match_idx])
            
    # Remove duplicates
    detected_symptoms = list(set(detected_symptoms))
    
    return {
        "original_text": text,
        "cleaned_text": cleaned_text,
        "detected_symptoms": detected_symptoms
    }

@app.get("/health")
def health_check():
    return {"status": "ok", "symptoms_loaded": len(known_symptoms)}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
    
