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

BRIEFREADY AI uses Google's Gemini API to analyse project requests, identify missing information, distinguish confirmed requirements from assumptions, and generate useful clarification questions.

The application also provides browser-based project storage, client collaboration, requirement validation, and version history to support the project requirement-gathering process.

## 2. Problem Statement

Unclear project requirements can cause:

- Miscommunication between clients and developers.
- Incorrect assumptions about project functionality.
- Unplanned changes in project scope.
- Delays and unnecessary development work.
- Difficulty tracking client decisions and updates.

Traditional requirement gathering often relies on manual discussions and documentation. Important details can be overlooked or misunderstood.

BRIEFREADY AI aims to make this process more structured by using AI-based analysis and a project workspace for managing briefs and clarifications.

## 3. Key Features

### AI-Based Project Analysis

- Analyses natural-language project descriptions.
- Uses the Google Gemini API to generate structured results.
- Supports additional project context.
- Identifies important requirements and missing details.
- Helps users distinguish provided information from AI-generated assumptions.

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
- Displays supporting information from the original request wherever available.
- Provides requirement validation results.
- Displays requirement completeness and risk indicators.

### Project Context

Users can provide additional information to guide the AI analysis, including:

- Project category.
- Project complexity.
- Budget.
- Deadline.
- Target audience.
- Preferred technologies.

### Client Collaboration

- Generates shareable client clarification links.
- Allows clients to access clarification questions through a shared link.
- Collects client responses.
- Allows the developer to review submitted responses.
- Supports accepting or rejecting responses.
- Provides functionality to revoke previously generated sharing links.

### Browser-Based Project Storage

- Saves generated project reports using browser `localStorage`.
- Allows users to retrieve previously saved projects.
- Supports managing saved project information through the Saved Projects section.
- Keeps saved reports available through the same browser profile.
- Does not automatically synchronise saved projects across different browsers, users, or devices.

**Note:** The current implementation does not use a centralised database for saved project reports.

### Version History

- Supports project version history.
- Allows users to view previous versions.
- Supports restoring an earlier project version.

### Project Workspace

The application brings important project operations together:

- Save and retrieve project reports.
- Manage saved projects.
- Create and manage client-sharing links.
- Review client responses.
- Accept or reject client responses.
- Validate project requirements.
- View project version history.
- Restore previous project versions.

### Additional Interface Features

- Project report viewing and editing.
- Copy, download, and print options.
- Input validation and error messages.
- Empty-state guidance.
- Loading feedback during analysis.
- Responsive web interface.

## 4. Technology Stack

| Component | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Python, Flask |
| AI Integration | Google Gemini API |
| Data Exchange | JSON |
| Browser Storage | JavaScript `localStorage` |
| Version Control | Git and GitHub |
| Deployment | Render |

## 5. System Architecture

BRIEFREADY AI follows a browser-based client-server architecture with an AI-assisted backend.

1. The user enters a project request through the web interface.
2. JavaScript sends the request to the Flask backend.
3. Flask handles the request, validates the input, and prepares the AI request.
4. The backend communicates with the Google Gemini API.
5. Gemini generates a structured project analysis.
6. The backend processes the generated response.
7. The frontend displays the project brief for user review and editing.
8. JavaScript uses browser `localStorage` to save and retrieve project reports.
9. Client collaboration features allow clarification questions to be shared and responses to be submitted and reviewed.
10. Requirement validation and version history support ongoing project updates.

**Storage distinction:** Project reports are saved in the user's browser using `localStorage`. Client collaboration is handled separately through generated sharing links and response workflows. These features should not be confused with centralised database storage.

## 6. Project Structure

The application uses a Flask backend and a browser-based frontend developed with HTML, CSS, and JavaScript.

The main technologies and components include:

- Python Flask application.
- HTML templates.
- CSS styling.
- JavaScript application logic.
- Gemini API integration.
- Browser `localStorage` for saved project reports.
- GitHub repository for source-code management.

Refer to the repository for the current file and folder structure.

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

Create a `.env` file in the root project directory and configure the Gemini API credentials using the variable names expected by the application.

Example:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=your_supported_gemini_model
```

The model configuration should match the model supported by your Gemini API setup.

**Important:** Never upload your actual API key or `.env` file to GitHub.

### Step 6: Run the Application

```bash
python app.py
```

Open the application in your browser:

```text
http://127.0.0.1:5000/
```

## 8. Main Application Workflows

The application supports the following major workflows:

| Workflow | Description |
|---|---|
| Project Analysis | Analyses project descriptions and generates structured briefs. |
| Report Editing | Allows users to review and edit generated project information. |
| Project Storage | Saves and retrieves reports through browser `localStorage`. |
| Client Sharing | Generates links for sharing clarification questions. |
| Client Responses | Allows clients to submit responses and developers to review them. |
| Response Management | Supports accepting or rejecting submitted responses. |
| Link Management | Allows previously generated client links to be revoked. |
| Requirement Validation | Displays validation results for project briefs. |
| Version History | Displays earlier project versions. |
| Version Restoration | Allows users to restore an earlier version. |

## 9. Data Storage and Persistence

BRIEFREADY AI currently uses browser `localStorage` for saving project reports.

The storage mechanism supports:

- Saving generated project briefs.
- Retrieving previously saved reports.
- Accessing saved projects through the Saved Projects section.
- Managing project information within the same browser profile.

### Important Storage Limitations

- Project reports are stored in the browser rather than a centralised database.
- Saved reports are associated with the browser profile in which they were created.
- Data is not automatically synchronised across different devices or browsers.
- Clearing browser storage may result in the loss of locally saved reports.
- Projects saved by one user are not automatically visible to other users.

Client collaboration is supported separately through generated sharing links, which allow clients to access shared clarification questions and submit responses.

### Future Storage Improvements

A future version could introduce:

- User authentication.
- Centralised database storage.
- Cross-device project access.
- Ownership-based access control.
- Authorised team collaboration.

These are planned improvements and are not presented as completed features of the current version.

## 10. Testing and Reliability

The application includes input validation, backend error handling, user feedback, and requirement review features.

Important workflows to test include:

- Opening the live application.
- Generating a brief from a valid project request.
- Handling empty or invalid input.
- Saving a project.
- Refreshing and retrieving a saved project.
- Creating and opening a client-sharing link.
- Submitting client clarification responses.
- Reviewing submitted responses.
- Accepting or rejecting client responses.
- Revoking client links.
- Running requirement validation.
- Creating and viewing project versions.
- Restoring an earlier project version.

AI-generated results should also be checked using different project descriptions, including vague requests, missing information, and conflicting requirements.

Actual testing results should be recorded only for workflows that have been performed and verified.

## 11. Current Limitations

BRIEFREADY AI is a developing project, and some areas can be improved further:

- AI-generated results may require human review.
- Complex requirement contradictions may not always be detected.
- AI interpretations can vary depending on the input and model response.
- Saved project reports are limited to the browser profile in which they were created.
- Project reports are not automatically synchronised across devices.
- The application does not provide a complete authenticated multi-user account and ownership system.
- Client collaboration workflows need continued end-to-end testing.
- More advanced version comparison can be added.
- Automated unit and integration test coverage can be expanded.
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
- Centralised database storage.
- Cross-device project synchronisation.
- Expanded automated testing.
- Improved accessibility and mobile experience.

## 13. Expected Benefits

- Reduces manual effort during requirement gathering.
- Helps identify missing project information early.
- Improves communication between clients and developers.
- Distinguishes confirmed requirements from assumptions.
- Helps teams identify possible project risks.
- Provides a structured way to collect and review client clarifications.
- Maintains project information and previous versions within the supported browser-based workflow.
- Provides a useful starting point for project planning.

## 14. Conclusion

BRIEFREADY AI demonstrates how generative AI can improve the software project requirement-gathering process.

By converting informal client requests into structured project briefs, it helps development teams understand project expectations before implementation begins.

The application combines AI-powered requirement analysis, requirement validation, browser-based project storage, client collaboration, and version history in a single web-based workspace.

The project aims to make requirement gathering more organized, transparent, and efficient.

---

## Team

**Developed by Team CtrlAltElite**

**Project:** BRIEFREADY AI

**Hackathon:** CodeAstra India 2026

**Team Members:**
- Madhura Sawant – Team Leader
- Shivani Mane – Team Member
- Rutva Kanaiya – Team Member

**Live Application:** https://briefready-ai.onrender.com/

**Source Code:** https://github.com/madhurasawant19/BRIEFREADY-AI
