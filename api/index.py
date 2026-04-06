from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse, StreamingResponse
from openai import OpenAI
import os
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".env"), override=True)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _get_client():
    """Return an OpenAI client pointed at OpenRouter."""
    api_key = os.environ.get("OPENROUTER_API_KEY")
    if not api_key:
        raise ValueError("OPENROUTER_API_KEY is not set in your .env file")
    return OpenAI(base_url="https://openrouter.ai/api/v1", api_key=api_key)

PROMPT = [
    
    {role: "system",
    "content": """You are a helpful assistant that generates creative and unique business ideas involving AI Agents.
    Your provide clear action and profitable business idea for the user.
    Provide clear heading and subheading for the business idea."""},
    {
    "role": "user",
    "content": "Come up with a creative and unique business idea involving AI Agents.",
}] 
            messages=PROMPT,
            temperature=0.8,
            stream=True,
        )
        for chunk in stream:
            content = chunk.choices[0].delta.content
            if content:
                yield content

    return StreamingResponse(generate(), media_type="text/plain")


@app.get("/health")
def health():
    """Return a simple health check."""
    return {"status": "ok"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)