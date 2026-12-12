# BRIEFREADY AI
### AI-Powered Project Requirement Analysis and Brief Generation

**Live Website:** https://briefready-ai.onrender.com/  
**GitHub Repository:** https://github.com/madhurasawant19/BRIEFREADY-AI

---

## 1. About the Project

BRIEFREADY AI is an AI-powered web application that converts unstructured client project requests into clear, organized, and actionable project briefs.

Clients often explain their ideas in incomplete or confusing language. Important details such as project scope, budget, deadlines, target audience, and technical requirements may be missing.

BRIEFREADY AI uses Google's Gemini AI to analyze project requests, identify unclear or missing information, and help project teams understand requirements before development begins.

The goal is to reduce misunderstandings between clients and developers and make the requirement-gathering process more organized.

## 2. Problem Statement

Unclear project requirements can lead to misunderstandings, unrealistic expectations, project delays, scope changes, and unnecessary rework.

Traditional requirement gathering often depends on manual discussions and documentation. Important information may be overlooked or incorrectly assumed.

BRIEFREADY AI addresses this problem by identifying confirmed requirements, assumptions, unclear details, missing information, clarification questions, and potential project risks.

## 3. Key Features

### AI-Based Project Analysis
- Analyzes natural-language project requests.
- Uses the Google Gemini API for AI-powered analysis.
- Supports additional project context to improve analysis.
- Generates structured project reports.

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

### Requirement Clarity and Validation
- Separates confirmed information from assumptions.
- Highlights unclear project details.
- Identifies missing decisions.
- Uses evidence from the original request to support requirement interpretation.
- Applies backend checks to help prevent unsupported evidence from being presented as confirmed information.

### Project Context
Users can provide additional details such as:
- Project category.
- Complexity.
- Budget.
- Deadline.
- Target audience.
- Preferred technologies.
- Output language.

### Client Collaboration
- Generates shareable client links for project clarification.
- Supports a workflow for collecting and reviewing client responses.
- Provides controls for managing shared client access.

*Note: The client collaboration workflow should be tested end-to-end before treating every operation as fully verified.*

### Project Storage and Version History
- Stores project information using database-backed storage.
- Allows users to save and access previously created project briefs.
- Supports project updates and version snapshots.
- Maintains a record of saved project changes.

Saved projects are associated with the application's storage workspace. They are not automatically visible to every website visitor. Client access is handled through sharing functionality.

### Project Workspace
- Dashboard and project insights.
- Saved project management.
- Project report viewing and editing.
- Copy, download, and print options.
- Initial and empty-state guidance.

### Input Validation and Error Handling
- Checks for empty and invalid requests.
- Applies request length restrictions.
- Handles unsuccessful AI responses with error messages.
- Uses backend validation before processing analysis requests.

## 4. Technology Stack

| Component | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Python, Flask |
| AI Integration | Google Gemini API |
| AI SDK | google-genai |
| Database | SQLAlchemy with SQLite or configured database |
| Environment Configuration | python-dotenv |
| Deployment | Render |
| Application Server | Gunicorn |

## 5. System Architecture

BRIEFREADY AI follows a browser-based client-server architecture.

1. The user enters a project request through the frontend.
2. JavaScript sends the request to the Flask backend.
3. Flask validates the input and prepares the AI prompt.
4. The backend communicates with the Google Gemini API.
5. Gemini generates a structured analysis response.
6. Flask processes and validates the response.
7. JavaScript displays the generated project brief.
8. Project information is stored through the database layer.
9. Client collaboration and project version features use the backend to manage related project information.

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
└── instance/
    └── briefready.db
```

*Note: The structure represents the main application files. Additional supporting files and assets may also be present.*

## 7. Installation and Setup

### Prerequisites

Install the following:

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

Add your configuration:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

If you are using an externally configured database, also provide its connection URL:

```env
DATABASE_URL=your_database_connection_url
```

The application uses its configured database connection. If no external database URL is provided, the local SQLite configuration is used.

Replace example values with your actual configuration.

**Important:** Never upload your real API key or `.env` file to GitHub.

### Step 6: Run the Application

```bash
python app.py
```

Open the application in your browser:

```text
http://127.0.0.1:5000/
```

## 8. API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Loads the main application. |
| GET | `/health` | Checks application and database health. |
| POST | `/api/analyze` | Analyzes a project request and generates a structured brief. |
| GET | `/api/projects` | Retrieves saved projects. |
| POST | `/api/projects` | Creates and saves a project. |
| GET | `/api/projects/<id>` | Retrieves a specific project. |
| PUT | `/api/projects/<id>` | Updates an existing project. |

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

BRIEFREADY AI uses database-backed project storage rather than relying only on browser localStorage.

The database layer manages project information, clarification questions, and version records.

This allows saved project information to remain available after refreshing the application, subject to the configured database's persistence.

For production deployment, a persistent database must be configured appropriately. Local SQLite storage should not be assumed to provide permanent storage on an ephemeral hosting filesystem.

Projects are not automatically shared between unrelated visitors. Client collaboration is handled through the application's sharing workflow.

## 10. Testing and Reliability

The application includes input validation, backend error handling, database health checking, and evidence checks for AI-generated requirements.

The following areas should be included in end-to-end testing:

- Project analysis with valid and invalid input.
- Saving a project and refreshing the application.
- Creating and accessing a client link.
- Submitting and reviewing client responses.
- Revoking client access.
- Validating a project brief.
- Saving project changes and checking version history.
- Handling repeated actions and unsuccessful requests.

Testing status should be updated based on actual results from the deployed application.

## 11. Current Limitations

Some areas still require further testing and improvement:

- More advanced contradiction detection across complex requirements.
- Further validation of AI-generated assumptions and explanations.
- Complete end-to-end verification of client response and link management.
- More detailed version comparison and restoration capabilities.
- Additional automated testing.
- Further accessibility and cross-device testing.
- Stronger access control for future multi-user usage.

These limitations are recognized areas for continued development.

## 12. Future Development Roadmap

### Phase 1: Requirement Intelligence
- Improve requirement validation.
- Detect conflicting project requirements.
- Improve risk assessment accuracy.
- Strengthen evidence tracking.

### Phase 2: Client Collaboration
- Improve shareable project briefs.
- Allow clients to answer clarification questions.
- Improve response review and tracking.
- Add more complete client approval and feedback workflows.

### Phase 3: Project Management and Storage
- Improve centralized project management.
- Expand project version history.
- Add version comparison and restoration.
- Improve project access management.

### Phase 4: Product Reliability
- Add automated unit and integration tests.
- Improve error handling and API reliability.
- Strengthen security and access control.
- Improve mobile responsiveness and accessibility.

## 13. Expected Benefits

- Reduces manual requirement-gathering effort.
- Helps identify missing project information early.
- Improves communication between clients and developers.
- Encourages clearer project scope and expectations.
- Helps teams recognize potential project risks before development begins.
- Provides a structured starting point for project planning.

## 14. Conclusion

BRIEFREADY AI demonstrates how generative AI can make software project requirement gathering more organized and understandable.

By converting informal client requests into structured project briefs, the application provides a practical starting point for project planning and client communication.

The project combines AI-powered analysis, requirement validation, database-backed project management, and client collaboration to address common challenges in software requirement gathering.

Future development will focus on improving accuracy, collaboration, reliability, and the overall user experience.

---

**Developed by Team CtrlAltElite**

**Project:** BRIEFREADY AI  
**Live Application:** https://briefready-ai.onrender.com/  
**Source Code:** https://github.com/madhurasawant19/BRIEFREADY-AI