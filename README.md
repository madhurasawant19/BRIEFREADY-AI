# BRIEFREADY AI

### AI-Powered Project Requirement Analysis and Brief Generation

**Live Website:** https://briefready-ai.onrender.com/  
**GitHub Repository:** https://github.com/madhurasawant19/BRIEFREADY-AI

---

## 1. About the Project

BRIEFREADY AI is an AI-powered web application that converts unstructured client project requests into clear, organized, and actionable project briefs.

Clients often explain their project ideas in incomplete or confusing language. Important information such as project scope, budget, deadlines, target audience, and technical requirements may be missing.

BRIEFREADY AI helps solve this problem by analyzing the client's request and generating a structured brief that helps project teams understand the requirements before starting development.

The application uses Google's Gemini AI model to analyze project descriptions and generate useful insights.

## 2. Problem Statement

In software development, unclear project requirements can lead to misunderstandings, unrealistic expectations, delays, scope changes, and unnecessary rework.

Traditional requirement gathering often depends on manual discussions and documentation.

BRIEFREADY AI aims to simplify this process by using AI to identify confirmed requirements, assumptions, unclear details, missing information, and potential project risks.

## 3. Key Features

### AI-Based Project Analysis
- Converts natural-language project requests into structured briefs.
- Uses Google Gemini API for AI-powered analysis.
- Supports optional project context to improve the generated results.

### Structured Project Brief
The generated report includes:
- Project title and summary.
- Confirmed requirements.
- Assumptions.
- Unclear requirements.
- Missing information.
- Questions to ask the client.
- Suggested deliverables.
- Project risk overview.

### Requirement Clarity
- Separates confirmed information from assumptions.
- Highlights unclear project details.
- Identifies missing decisions.
- Encourages evidence-based requirement interpretation.

### Project Context
Users can provide additional details such as:
- Project category.
- Complexity.
- Budget.
- Deadline.
- Target audience.
- Preferred technologies.
- Output language.

### Project Workspace
The interface includes:
- Dashboard and project insights.
- Saved project management.
- Project report viewing.
- Copy, download, and print options.

### Input Validation
- Checks for empty and invalid requests.
- Applies request length restrictions.
- Handles unsuccessful AI responses with error messages.

## 4. Technology Stack

| Component | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Python, Flask |
| AI Integration | Google Gemini API |
| AI SDK | google-genai |
| Environment Configuration | python-dotenv |
| Deployment | Render |
| Application Server | Gunicorn |

## 5. System Architecture

BRIEFREADY AI follows a browser-based client-server architecture.

1. The user enters a project request through the frontend.
2. JavaScript sends the request to the Flask backend using the `/api/analyze` endpoint.
3. Flask validates the input and prepares the AI prompt.
4. The backend sends the prompt to the Google Gemini API.
5. Gemini generates a structured JSON response.
6. Flask processes the response and returns it to the frontend.
7. JavaScript displays the generated project brief in the report interface.

## 6. Project Structure

```text
BRIEFREADY-AI/
│
├── app.py
├── requirements.txt
├── render.yaml
├── database_schema.sql
├── README.md
│
├── templates/
│   └── index.html
│
├── static/
│   ├── css/
│   ├── js/
│   │   ├── script.js
│   │   └── round3.js
│   └── assets/
│
└── .env.example
```

*Note: The structure above represents the main application files. Additional static assets and supporting files may also be present.*

## 7. Installation and Setup

### Prerequisites

Make sure the following are installed:

- Python 3.10 or later.
- Git.
- A Google Gemini API key.

### Step 1: Clone the Repository

```bash
git clone https://github.com/madhurasawant19/BRIEFREADY-AI.git
```

### Step 2: Navigate to the Project Folder

```bash
cd BRIEFREADY-AI
```

### Step 3: Create a Virtual Environment

```bash
python -m venv venv
```

Activate it on Windows:

```powershell
venv\Scripts\activate
```

On macOS/Linux:

```bash
source venv/bin/activate
```

### Step 4: Install Dependencies

```bash
pip install -r requirements.txt
```

### Step 5: Configure Environment Variables

Create a `.env` file in the root directory.

Add the following configuration:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

Replace the example values with your actual configuration.

Never upload your real API key or `.env` file to GitHub.

### Step 6: Run the Application

```bash
python app.py
```

Open the local application in your browser using the address displayed by Flask, normally:

```text
http://127.0.0.1:5000/
```

## 8. API Endpoints

| Method | Endpoint | Description |
| GET | `/` | Loads the main application. |
| GET | `/health` | Checks application health. |
| POST | `/api/analyze` | Analyzes a project request and generates a structured brief. |

### Example Analysis Request

```json
{
  "request": "Build a college event management website with registration and event scheduling.",
  "category": "Web Development",
  "complexity": "Intermediate"
}
```

The analysis endpoint returns a structured response containing the generated project brief or an error response if processing fails.

## 9. Data Storage

The current project includes browser-based local storage for saved project information.

This allows users to save and access their saved briefs within the same browser.

**Current limitation:** Browser-local storage does not provide centralized database persistence or automatic synchronization across different devices and browsers.

Database-backed project storage and complete server-side version history are planned improvements.

## 10. Current Limitations

The following capabilities require further implementation or validation:

- Complete client-response and approval workflow.
- Advanced requirement contradiction detection.
- More systematic evidence validation.
- Centralized database-backed project storage.
- Persistent project version history and version comparison.
- Secure client sharing and collaboration.
- Automated end-to-end testing.
- Additional accessibility and cross-device testing.

These are recognized areas for further development and are not represented as fully completed features.

## 11. Future Development Roadmap

### Phase 1: Requirement Intelligence
- Improve requirement validation.
- Detect conflicting project requirements.
- Improve risk assessment accuracy.
- Add stronger evidence tracking.

### Phase 2: Client Collaboration
- Introduce shareable project briefs.
- Allow clients to answer clarification questions.
- Add requirement approval and feedback tracking.
- Maintain a record of client responses.

### Phase 3: Project Management and Storage
- Integrate persistent database storage.
- Implement centralized project management.
- Add project version history.
- Support version comparison and restoration.

### Phase 4: Product Reliability
- Add automated unit and integration tests.
- Improve error handling and API reliability.
- Strengthen security and access control.
- Improve mobile responsiveness and accessibility.

## 12. Expected Benefits

- Reduces manual requirement-gathering effort.
- Helps identify missing project information early.
- Improves communication between clients and developers.
- Encourages clearer project scope and expectations.
- Helps teams recognize potential project risks before development begins.

## 13. Conclusion

BRIEFREADY AI demonstrates how generative AI can make software project requirement gathering more organized and understandable.

By converting informal client requests into structured project briefs, the application provides a practical starting point for project planning and client communication.

The current version establishes the core AI-powered analysis workflow. Future development will focus on stronger requirement validation, client collaboration, persistent project storage, version history, and improved reliability.

---

**Developed by Team CtrlAltElite**

**Project:** BRIEFREADY AI  
**Live Application:** https://briefready-ai.onrender.com/  
**Source Code:** https://github.com/madhurasawant19/BRIEFREADY-AI