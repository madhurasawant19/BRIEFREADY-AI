# BRIEFREADY AI

### AI-Powered Project Requirement Analysis and Brief Generation

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Render-purple)](https://briefready-ai.onrender.com/)
[![Python](https://img.shields.io/badge/Python-3.10%2B-blue)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/Backend-Flask-lightgrey)](https://flask.palletsprojects.com/)
[![AI](https://img.shields.io/badge/AI-Google%20Gemini-blue)](https://ai.google.dev/)

**Live Application:** https://briefready-ai.onrender.com/

**GitHub Repository:** https://github.com/madhurasawant19/BRIEFREADY-AI

---

## 1. About the Project

BRIEFREADY AI is an AI-powered web application that transforms unclear, incomplete, or unstructured client project requests into organized and actionable project briefs.

Clients often describe their ideas without providing important details such as project scope, budget, deadlines, target audience, and technical requirements. This can create misunderstandings between clients and development teams.

BRIEFREADY AI uses Google's Gemini AI to analyze project requests, identify missing information, distinguish confirmed requirements from assumptions, and generate useful clarification questions.

The application also provides project storage, client collaboration, requirement validation, and version history to support the project requirement-gathering process.

## 2. Problem Statement

Unclear project requirements can cause:

- Miscommunication between clients and developers.
- Incorrect assumptions about project functionality.
- Unplanned changes in project scope.
- Delays and unnecessary development work.
- Difficulty tracking client decisions and updates.

Traditional requirement gathering often relies on manual discussions and documentation. Important details can be overlooked or misunderstood.

BRIEFREADY AI aims to make this process more structured by using AI-based analysis and a centralized project workspace.

## 3. Key Features

### AI-Based Project Analysis

- Analyzes natural-language project descriptions.
- Uses Google Gemini API to generate structured results.
- Supports additional project context.
- Identifies important requirements and missing details.
- Helps reduce unsupported assumptions.

### Structured AI-Generated Brief

Each generated project report can include:

- Project title and summary.
- Confirmed requirements.
- Assumptions.
- Unclear requirements.
- Missing information.
- Questions to ask the client.
- Suggested deliverables.
- Project risks and observations.

### Requirement Clarity and Validation

- Separates confirmed requirements from assumptions.
- Highlights unclear project details.
- Identifies missing project decisions.
- Uses evidence from the original request to support requirement interpretation.
- Provides backend validation of generated requirement information.
- Displays requirement completeness and readiness information.

### Project Context

Users can provide additional information to guide the AI analysis, including:

- Project category.
- Project complexity.
- Budget.
- Deadline.
- Target audience.
- Preferred technologies.
- Output language.

### Client Collaboration

- Generates shareable client clarification links.
- Allows clients to access clarification questions through a shared link.
- Collects client responses.
- Allows project users to accept or reject submitted responses.
- Supports optional review notes.
- Provides functionality to revoke shared links.
- Displays client response status in the project workspace.

### Database-Backed Project Management

- Saves generated briefs to a database.
- Retrieves previously saved projects.
- Supports updating existing project information.
- Associates project clarification records with saved projects.
- Maintains project data beyond an individual page refresh, subject to database persistence and configuration.

### Version History

- Creates project brief version snapshots.
- Displays previous versions.
- Records version notes and timestamps.
- Supports restoring a previous version.

### Project Workspace

The workspace brings important project operations together:

- Save projects to the database.
- Refresh and access saved projects.
- Create and manage client links.
- Review client responses.
- Validate project requirements.
- View project version history.
- Restore previous brief versions.

### Additional Interface Features

- Project report viewing and editing.
- Copy, download, and print options.
- Input validation and error messages.
- Empty-state guidance.
- Responsive web interface.

## 4. Technology Stack

| Component | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Python, Flask |
| AI Integration | Google Gemini API |
| AI SDK | google-genai |
| Database Layer | SQLAlchemy |
| Local Database | SQLite |
| Environment Configuration | python-dotenv |
| Deployment | Render |
| Production Application Server | Gunicorn |

## 5. System Architecture

BRIEFREADY AI follows a browser-based client-server architecture.

1. The user enters a project request through the web interface.
2. JavaScript sends the request to the Flask backend.
3. Flask validates the input and prepares the AI request.
4. The backend communicates with the Google Gemini API.
5. Gemini generates a structured project analysis.
6. The backend processes and validates the AI response.
7. The frontend displays the generated project brief.
8. The user can save the project through the database layer.
9. Client collaboration operations manage sharing links and clarification responses.
10. Requirement validation and version history support ongoing project updates.

## 6. Project Structure

```text
BRIEFREADY-AI/
│
├── app.py
├── requirements.txt
├── render.yaml
├── database_schema.sql
├── README.md
├── .env.example
│
├── instance/
│   └── briefready.db
│
├── templates/
│   └── index.html
│
└── static/
    ├── css/
    ├── js/
    │   ├── script.js
    │   └── round3.js
    │
    └── assets/
```

*Note: This shows the main application files. Additional supporting files and assets may be present.*

## 7. Installation and Setup

### Prerequisites

- Python 3.10 or later.
- Git.
- Google Gemini API key.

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

```bash
venv\Scripts\activate
```

Activate it on macOS/Linux:

```bash
source venv/bin/activate
```

### Step 4: Install Dependencies

```bash
pip install -r requirements.txt
```

### Step 5: Configure Environment Variables

Create a `.env` file in the root project directory.

Add your Gemini API configuration:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=your_supported_gemini_model
```

If you are using an externally configured database, add:

```env
DATABASE_URL=your_database_connection_url
```

If no external database URL is configured, the application uses its local SQLite configuration.

**Important:** Never upload your actual API key or `.env` file to GitHub.

### Step 6: Run the Application

```bash
python app.py
```

Open the application in your browser:

```text
http://127.0.0.1:5000/
```

## 8. API Endpoints

The Flask backend provides endpoints for analysis, project management, client collaboration, requirement validation, and version management.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | Loads the main application |
| GET | `/health` | Checks application and database health |
| POST | `/api/analyze` | Generates a structured project brief |
| GET | `/api/projects` | Retrieves saved projects |
| POST | `/api/projects` | Creates or saves a project |
| GET | `/api/projects/<id>` | Retrieves a specific project |
| PUT | `/api/projects/<id>` | Updates an existing project |
| POST | `/api/projects/<id>/share` | Creates a client sharing link |
| DELETE | `/api/projects/<id>/share` | Revokes a client sharing link |
| GET | `/api/projects/<id>/responses` | Retrieves client clarification responses |
| POST | `/api/projects/<id>/questions/<question_id>/review` | Accepts or rejects a client response |
| POST | `/api/projects/<id>/validate` | Validates project requirements |
| GET | `/api/projects/<id>/versions` | Retrieves project version history |
| POST | `/api/projects/<id>/versions/<version_id>/restore` | Restores a previous project version |

### Example Analysis Request

```json
{
  "request": "Build a college event management website with registration and event scheduling.",
  "category": "Web Development",
  "complexity": "Intermediate"
}
```

The analysis endpoint returns a structured project brief or an error response if the request cannot be processed.

## 9. Data Storage and Persistence

BRIEFREADY AI uses database-backed storage for project information.

The database layer supports:

- Project records.
- Generated project briefs.
- Client clarification questions and responses.
- Project version records.
- Project updates and restoration.

The application can use SQLite locally or an externally configured database through `DATABASE_URL`.

For deployment, a persistent database should be configured if project records must survive hosting restarts or filesystem changes. Local SQLite storage on an ephemeral hosting filesystem should not be assumed to provide permanent production storage.

Projects are not automatically shared between unrelated visitors. Client access is provided through the application's sharing workflow.

## 10. Testing and Reliability

The application includes input validation, backend error handling, database health checking, and requirement evidence checks.

Important workflows to test include:

- Generating a brief from a valid project request.
- Handling empty or invalid input.
- Saving a generated project.
- Reopening a saved project.
- Creating and accessing a client link.
- Submitting client clarification responses.
- Accepting or rejecting client responses.
- Revoking client links.
- Running requirement validation.
- Saving and restoring project versions.
- Handling unsuccessful API requests.

The presence of a feature in the application does not automatically mean every deployment scenario has been verified. End-to-end testing should be performed before relying on the workflow in production.

## 11. Current Limitations

BRIEFREADY AI is a developing project, and some areas can be improved further:

- AI-generated results may require human review.
- Complex requirement contradictions may not always be detected.
- AI interpretations can vary depending on the input and model response.
- Client collaboration workflows need continued end-to-end testing.
- More advanced version comparison can be added.
- Automated unit and integration test coverage can be expanded.
- Stronger authentication, authorization, and project ownership controls are needed for multi-user production use.
- Accessibility and cross-device testing can be improved.

**Security note:** Shareable client links are a collaboration mechanism, not a replacement for user authentication or role-based access control.

## 12. Future Development

Potential improvements include:

- More advanced requirement contradiction detection.
- Improved AI confidence and evidence explanations.
- Stronger project risk analysis.
- Enhanced client feedback and approval workflows.
- Detailed version comparison.
- User authentication and role-based access.
- Expanded automated testing.
- Improved accessibility and mobile experience.

## 13. Expected Benefits

- Reduces manual effort during requirement gathering.
- Helps identify missing project information early.
- Improves communication between clients and developers.
- Distinguishes confirmed requirements from assumptions.
- Helps teams identify possible project risks.
- Maintains a structured record of project clarifications and updates.
- Provides a useful starting point for project planning.

## 14. Conclusion

BRIEFREADY AI demonstrates how generative AI can improve the software project requirement-gathering process.

By converting informal client requests into structured project briefs, it helps development teams understand project expectations before implementation begins.

The application combines AI-powered requirement analysis, evidence-based validation, database-backed project management, client collaboration, and version history in a single web-based workspace.

The project aims to make requirement gathering more organized, transparent, and efficient.

---

## Team

**Developed by Team CtrlAltElite**

**Project:** BRIEFREADY AI

**Live Application:** https://briefready-ai.onrender.com/

**Source Code:** https://github.com/madhurasawant19/BRIEFREADY-AI
