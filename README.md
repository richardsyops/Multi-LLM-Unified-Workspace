# Multi-LLM Unified Workspace

A learning project that brings model requests, conversation sessions and optional web-search context into one browser-based workspace.

## What it does

- Sends prompts to language models through the OpenRouter API.
- Tries a configured fallback list when a model request fails.
- Stores chat sessions and message history in a local SQLite database.
- Supports optional Tavily web-search context.
- Accepts text, Markdown, JSON and CSV uploads as prompt context, with a 1 MiB per-file limit.
- Keeps uploaded files and web-search results in a clearly labelled untrusted reference message rather than a system instruction.
- Supports an optional system prompt for a conversation.

This is an experimental learning project, not a production-ready AI service. Treat it as a single-user local workspace until authentication, authorization, isolation and deployment hardening are implemented.

## Technology

- Python
- FastAPI and Uvicorn
- SQLite
- HTTPX
- OpenRouter
- Tavily (optional)

## Run locally

Use Python 3.10 or newer.

1. Clone the repository and enter its directory.
2. Create and activate a virtual environment:

   ```bash
   python -m venv .venv
   # Linux/macOS
   source .venv/bin/activate
   # Windows PowerShell
   .venv\Scripts\Activate.ps1
   ```

3. Install dependencies:

   ```bash
   pip install -r requirements.txt
   ```

4. Create a `.env` file in the project root:

   ```env
   DEMO_MODE=true
   OPENROUTER_API_KEY=
   TAVILY_API_KEY=
   ```

   Start with `DEMO_MODE=true` to run the complete local chat/session flow without external credentials. Demo responses are deterministic placeholders, not AI-generated answers. Set `DEMO_MODE=false` and provide `OPENROUTER_API_KEY` to activate real model requests. `TAVILY_API_KEY` is optional and enables live web-search context only outside demo mode.

5. Start the development server:

   ```bash
   uvicorn main:app --reload
   ```

6. Open [http://127.0.0.1:8000](http://127.0.0.1:8000).

## Run tests

Install the development dependencies and run the automated security-boundary tests:

```bash
pip install -r requirements-dev.txt
pytest -q
```

The tests cover fallback behaviour, prompt text preservation, upload-size rejection and untrusted external context.

## Demo mode

Set `DEMO_MODE=true` in `.env` to run without OpenRouter or Tavily credentials. The app displays a persistent demo notice, returns a deterministic local placeholder response, saves it to the local SQLite history, and skips live web search and remote title generation. Uploaded text is still subject to the normal file-type and size checks. Demo mode must never be described as a real AI response.

Set `DEMO_MODE=false` and configure `OPENROUTER_API_KEY` to use real model requests. Add `TAVILY_API_KEY` only if live web search is required. Keep all credentials server-side and out of browser code.

## Data and configuration

- Chat history is stored in `chat_history.db` in the application directory.
- Model availability depends on the configured OpenRouter models and your account limits.
- Web search is skipped when Tavily is not configured.

## Security and reliability notes

- Markdown rendering disables embedded raw HTML; code blocks are highlighted for readability.
- Chat titles are escaped before being inserted into the session list.
- Uploaded files are limited to plain-text-friendly formats and are treated as prompt context, not executed.
- The app has no user authentication or per-user data isolation. Do not expose a shared instance or store sensitive conversations.
- Keep API keys in environment variables and rotate any key that has been committed accidentally.

## Before exposing the application

The current application is intended for local, single-user use. Before making it reachable by other people, address each item below:

- **Authentication and authorization:** add server-side identity checks and enforce access rules on every conversation and file operation.
- **Data isolation:** associate each chat, uploaded context item and database record with its owner; verify ownership before reading, changing or deleting it.
- **Secrets:** keep provider keys on the server, load them from environment variables or a secrets manager, and never return them to browser code.
- **Network access:** keep the development server bound to `127.0.0.1`. Do not use `0.0.0.0` or expose the service through a public reverse proxy until the protections above are implemented.
- **Untrusted context:** continue treating uploaded files and retrieved web content as data, not instructions. Do not allow that content to override system or developer instructions or trigger privileged actions.
- **Abuse controls:** add request limits, upload limits, timeouts and rate limits before allowing untrusted users to call paid model APIs.
- **Operations:** configure HTTPS, safe error responses, dependency updates, backups and a process for deleting stored conversation data.

Passing the current test suite does not establish production readiness. Reassess the security boundary whenever authentication, file handling, model tools or deployment configuration changes.

## Current limitations

- This project is experimental and has not been presented as a production service.
- It does not provide user authentication or multi-user isolation. Keep the API bound to localhost; do not expose it to a public network until authentication, authorization, rate limiting and deployment hardening are implemented.
- API keys must remain in your local environment; never commit `.env` or expose keys in browser code.
- Review authorization, per-user data isolation, file handling, error handling, rate limits, logging and deployment configuration before exposing an instance to the public internet.

## License

No license has been specified in this repository. Ask the repository owner before reusing or redistributing the code.
