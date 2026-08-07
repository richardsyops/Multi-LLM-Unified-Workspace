import sqlite3
from datetime import datetime
import requests
import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()
OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")

MODEL_FALLBACK_LIST = [
    "openrouter/free",
    "openai/gpt-oss-120b:free",
    "nvidia/nemotron-3-nano-30b-a3b:free"
]

# --- Database Setup ---
def init_db():
    conn = sqlite3.connect("chat_history.db")
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp TEXT,
            user_prompt TEXT,
            ai_response TEXT,
            model_used TEXT
        )
    """)
    conn.commit()
    conn.close()

# --- Save Chat Function ---
def save_chat(user_prompt, ai_response, model_used):
    conn = sqlite3.connect("chat_history.db")
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO messages (timestamp, user_prompt, ai_response, model_used)
        VALUES (?, ?, ?, ?)
    """, (datetime.now().strftime("%Y-%m-%d %H:%M:%S"), user_prompt, ai_response, model_used))
    conn.commit()
    conn.close()

# --- View All History Function ---
def print_chat_history():
    conn = sqlite3.connect("chat_history.db")
    cursor = conn.cursor()
    cursor.execute("SELECT id, timestamp, model_used, user_prompt, ai_response FROM messages")
    rows = cursor.fetchall()
    conn.close()
    
    print("\n================ 📜 CHAT HISTORY 📜 ================")
    for row in rows:
        print(f"[{row[0]}] {row[1]} | Model: {row[2]}")
        print(f"👤 You: {row[3]}")
        print(f"🤖 AI: {row[4]}")
        print("-" * 50)

# --- Fallback Router Engine ---
def send_chat_with_fallback(prompt):
    headers = {
        "Authorization": f"Bearer {OPENROUTER_API_KEY}",
        "Content-Type": "application/json"
    }

    for model in MODEL_FALLBACK_LIST:
        payload = {
            "model": model,
            "messages": [{"role": "user", "content": prompt}]
        }

        try:
            print(f"🔄 Attempting: {model}...")
            response = requests.post(
                "https://openrouter.ai/api/v1/chat/completions",
                headers=headers,
                json=payload,
                timeout=30  # Increased timeout from 15s to 30s
            )

            if response.status_code != 200:
                print(f"⚠️ {model} failed! Status Code: {response.status_code}. Retrying next model...")
                continue

            data = response.json()
            answer = data['choices'][0]['message']['content']
            
            save_chat(prompt, answer, model)
            return answer, model

        except Exception as e:
            print(f"❌ Exception on {model}: {e}")

    return "❌ All AI providers failed.", "None"

# --- Main Program Loop ---
if __name__ == "__main__":
    init_db()
    
    print("Welcome to your Multi-LLM Workspace!")
    print("Type 'history' to view saved chats, or 'exit' to quit.\n")
    
    while True:
        user_input = input("You: ")
        if user_input.lower() == 'exit':
            break
        elif user_input.lower() == 'history':
            print_chat_history()
            continue
        elif not user_input.strip():
            continue
            
        answer, model = send_chat_with_fallback(user_input)
        print(f"\n🤖 AI ({model}): {answer}\n")