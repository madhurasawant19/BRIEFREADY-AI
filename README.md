# BRIEFREADY AI

BRIEFREADY AI turns an informal client request into a structured project brief. It separates confirmed requirements from assumptions, highlights unclear and missing information, suggests questions for the client, proposes deliverables, and summarizes project risk.

## Features

- AI-powered requirement analysis using the Google Gemini API
- Project context fields: category, complexity, budget, deadline, audience, technology, and output language
- Evidence-backed confirmed requirements
- Assumptions, unclear requirements, and missing information
- Suggested client clarification questions and deliverables
- Project risk overview and brief completeness indicator
- Save, search, reopen, and delete briefs in the browser (local storage)
- Copy, download, and print a generated brief
- Responsive dashboard, mobile navigation, and light/dark theme

## Technology stack

- Backend: Python, Flask
- AI: Google Gemini API (`google-genai`)
- Frontend: HTML, CSS, JavaScript
- Deployment: Render (Gunicorn)

## Run locally (Windows / VS Code)

1. Extract the ZIP and open the **briefready** folder in VS Code.
2. Open **Terminal → New Terminal**.
3. Create a virtual environment:

   ```powershell
   py -m venv .venv
   ```

4. Activate it in PowerShell:

   ```powershell
   .\.venv\Scripts\Activate.ps1
   ```

   If PowerShell blocks activation, use Command Prompt instead:

   ```bat
   .venv\Scripts\activate.bat
   ```

5. Install packages:

   ```bash
   python -m pip install -r requirements.txt
   ```

6. Create a file named `.env` in the same folder as `app.py`. Copy the contents of `.env.example` into it and replace the placeholder with your own Gemini API key. Never share or upload `.env`.

7. Start the website:

   ```bash
   python app.py
   ```

8. Open <http://127.0.0.1:5000> in your browser.

The home page can load without an API key, but AI analysis requires a valid Gemini API key.

## Push to GitHub

Run these commands from the project root (the folder containing `app.py`):

```bash
git init
git add .
git commit -m "Prepare BRIEFREADY AI for deployment"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

Replace the remote URL with the URL of your own empty GitHub repository. If Git is already initialized, do not run `git init` or add another remote; use `git status`, then `git add .`, `git commit`, and `git push`.

## Deploy on Render

1. Push the project to GitHub.
2. In Render, choose **New → Web Service** and connect the repository.
3. Use these settings:
   - **Runtime:** Python
   - **Build command:** `pip install -r requirements.txt`
   - **Start command:** `gunicorn app:app`
4. Add environment variables in Render:
   - `GEMINI_API_KEY` = your Gemini API key
   - `GEMINI_MODEL` = `gemini-2.5-flash`
5. Deploy. After deployment, open the Render URL and test a sample request.

Do not commit `.env`, `.venv`, API keys, or other private credentials. Render environment variables are used for deployment secrets.

## Health check

The `/health` endpoint returns a small JSON status response and can be used to verify that the Flask service is running.

## Notes

- Saved briefs are stored in the current browser's local storage. They are not synchronized between devices or different browsers, and clearing browser data may remove them.
- A valid Gemini API key and access to the selected Gemini model are required for AI analysis.
