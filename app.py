
import json
import os
import secrets
import time
from datetime import datetime, timedelta, timezone

from dotenv import load_dotenv
from flask import Flask, jsonify, render_template, request, url_for
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import text
from google import genai
from google.genai import types

load_dotenv()

app = Flask(__name__)

app.config["SECRET_KEY"] = (
    os.getenv("SECRET_KEY") or secrets.token_hex(32)
)

# DATABASE CONFIGURATION
database_url = os.getenv("DATABASE_URL", "sqlite:///briefready.db")

if database_url.startswith("postgres://"):
    database_url = database_url.replace(
        "postgres://",
        "postgresql://",
        1
    )

app.config["SQLALCHEMY_DATABASE_URI"] = database_url
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {"pool_pre_ping": True}

app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
app.config["SESSION_COOKIE_SECURE"] = (
    os.getenv("FLASK_ENV") == "production"
)

db = SQLAlchemy(app)


# =========================================================
# DATABASE MODELS
# =========================================================

class Project(db.Model):
    id = db.Column(db.String(36), primary_key=True)

    title = db.Column(
        db.String(255),
        nullable=False,
        default="Untitled project"
    )

    original_request = db.Column(
        db.Text,
        nullable=False,
        default=""
    )

    brief_json = db.Column(
        db.Text,
        nullable=False,
        default="{}"
    )

    share_token = db.Column(
        db.String(96),
        unique=True,
        nullable=True
    )

    share_expires_at = db.Column(
        db.DateTime(timezone=True),
        nullable=True
    )
    share_active = db.Column(
    db.Boolean,
    nullable=False,
    default=False,
    server_default=db.false()
)
    active = db.Column(
        db.Boolean,
        default=True,
        nullable=False
    )

    created_at = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    updated_at = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc)
    )

    versions = db.relationship(
        "BriefVersion",
        backref="project",
        cascade="all, delete-orphan",
        order_by="BriefVersion.version_number"
    )

    questions = db.relationship(
        "ClarificationQuestion",
        backref="project",
        cascade="all, delete-orphan",
        order_by="ClarificationQuestion.id"
    )


class BriefVersion(db.Model):
    id = db.Column(db.Integer, primary_key=True)

    project_id = db.Column(
    db.String(36),
    db.ForeignKey("project.id"),
    nullable=False
)

    version_number = db.Column(
        db.Integer,
        nullable=False
    )

    brief_json = db.Column(
        db.Text,
        nullable=False
    )

    change_note = db.Column(
        db.String(500),
        default="Saved brief"
    )

    created_at = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )


class ClarificationQuestion(db.Model):
    id = db.Column(db.Integer, primary_key=True)

    project_id = db.Column(
    db.String(36),
    db.ForeignKey("project.id"),
    nullable=False

    )

    question = db.Column(db.Text, nullable=False)
    reason = db.Column(db.Text, default="")
    status = db.Column(db.String(40), default="Awaiting response")
    response = db.Column(db.Text, default="")

    response_at = db.Column(
        db.DateTime(timezone=True),
        nullable=True
    )

    review_note = db.Column(db.Text, default="")


# =========================================================
# HELPER FUNCTIONS
# =========================================================


def generate_sqlite_id(model):
    if db.engine.dialect.name != "sqlite":
        return None

    db.session.flush()

    current_max = db.session.query(
        db.func.max(model.id)
    ).scalar()

    # SQLite may return the ID as a string.
    current_max = int(current_max or 0)

    return current_max + 1

def utcnow():
    return datetime.now(timezone.utc)


def json_load(value, fallback=None):
    try:
        return json.loads(value) if value else (
            fallback if fallback is not None else {}
        )
    except (TypeError, ValueError):
        return fallback if fallback is not None else {}


def brief_dict(project):
    return json_load(project.brief_json, {})


def serialize_question(q):
    return {
        "id": q.id,
        "question": q.question,
        "reason": q.reason or "",
        "status": q.status,
        "response": q.response or "",
        "response_at": (
            q.response_at.isoformat()
            if q.response_at else None
        ),
        "review_note": q.review_note or ""
    }


def serialize_version(v):
    return {
        "id": v.id,
        "version_number": v.version_number,
        "change_note": v.change_note or "",
        "created_at": (
            v.created_at.isoformat()
            if v.created_at else None
        ),
        "brief": json_load(v.brief_json, {})
    }


def get_project_or_404(project_id):
    project = db.session.get(Project, project_id)

    if not project or not project.active:
        return None

    return project


def next_version_number(project):
    current = db.session.query(
        db.func.max(BriefVersion.version_number)
    ).filter_by(
        project_id=project.id
    ).scalar() or 0

    return current + 1


def create_snapshot(project, brief, note="Saved brief"):
    version = BriefVersion(
        id=generate_sqlite_id(BriefVersion),

        project_id=project.id,
        version_number=next_version_number(project),

        brief_json=json.dumps(
            brief,
            ensure_ascii=False
        ),

        change_note=(note or "Saved brief")[:500]
    )

    db.session.add(version)
    return version


def update_project_brief(
    project,
    brief,
    note="Updated project brief",
    snapshot=True
):
    brief = dict(brief or {})
    brief["original_request"] = project.original_request

    project.title = (
        brief.get("project_title")
        or project.title
        or "Untitled project"
    )[:255]

    project.brief_json = json.dumps(
        brief,
        ensure_ascii=False
    )

    project.updated_at = utcnow()

    if snapshot:
        create_snapshot(project, brief, note)

    db.session.commit()

    return brief


# FIXED CLIENT PROJECT LOOKUP
def get_shared_project(token):
    project = Project.query.filter_by(
    share_token=token,
    active=True,
    share_active=True
).first()

    if not project:
        return None

    if project.share_expires_at:
        expiry = project.share_expires_at

        # SQLite may return a timezone-naive datetime.
        if expiry.tzinfo is None:
            expiry = expiry.replace(tzinfo=timezone.utc)

        if expiry < utcnow():
            return None

    return project


def add_client_confirmation(brief, question, response):
    confirmations = brief.get("client_confirmations")

    if not isinstance(confirmations, list):
        confirmations = []

    confirmations.append({
        "question": question,
        "response": response,
        "confirmed_at": utcnow().isoformat()
    })

    brief["client_confirmations"] = confirmations

    return brief

def detect_requirement_conflicts(brief):
    conflicts = []
    confirmed = brief.get("confirmed_requirements") or []
    combined = " ".join(
        str(item.get("text", ""))
        for item in confirmed
        if isinstance(item, dict)
    ).lower()

    technology_groups = {
        "frontend framework": ["react", "angular", "vue"],
        "backend framework": ["django", "flask", "express"],
    }

    for group, technologies in technology_groups.items():
        found = [
            technology for technology in technologies
            if technology in combined
        ]

        if len(found) > 1:
            conflicts.append({
                "type": "Technology conflict",
                "severity": "High",
                "message": (
                    f"Multiple {group} choices detected: "
                    f"{', '.join(found)}. "
                    "Ask the client to select one."
                )
            })

    brief["conflicts"] = conflicts
    return brief


# =========================================================
# HOME AND HEALTH
# =========================================================

@app.get("/")
def home():
    return render_template("index.html")


@app.get("/health")
def health():
    try:
        db.session.execute(text("SELECT 1"))

        return jsonify({
            "status": "ok",
            "database": "connected"
        })

    except Exception:
        db.session.rollback()
        app.logger.exception("Health check database failure")

        return jsonify({
            "status": "degraded",
            "database": "unavailable"
        }), 503


# =========================================================
# GEMINI AI ANALYSIS SCHEMA
# =========================================================

ANALYSIS_SCHEMA = {
    "type": "OBJECT",

    "properties": {
        "project_title": {
            "type": "STRING"
        },

        "project_summary": {
            "type": "STRING"
        },

        "confirmed_requirements": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "text": {"type": "STRING"},
                    "confidence": {"type": "STRING"},
                    "evidence": {"type": "STRING"}
                },
                "required": [
                    "text",
                    "confidence",
                    "evidence"
                ]
            }
        },

        "assumptions": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "item": {"type": "STRING"},
                    "reason": {"type": "STRING"},
                    "evidence": {"type": "STRING"}
                },
                "required": [
                    "item",
                    "reason",
                    "evidence"
                ]
            }
        },

        "unclear_requirements": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "item": {"type": "STRING"},
                    "why_unclear": {"type": "STRING"},
                    "evidence": {"type": "STRING"}
                },
                "required": [
                    "item",
                    "why_unclear",
                    "evidence"
                ]
            }
        },

        "missing_information": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "item": {"type": "STRING"},
                    "why_it_matters": {"type": "STRING"},
                    "priority": {"type": "STRING"}
                },
                "required": [
                    "item",
                    "why_it_matters",
                    "priority"
                ]
            }
        },

        "client_questions": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "question": {"type": "STRING"},
                    "reason": {"type": "STRING"}
                },
                "required": [
                    "question",
                    "reason"
                ]
            }
        },

        "deliverables": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "task": {"type": "STRING"},
                    "status": {"type": "STRING"},
                    "completed": {"type": "BOOLEAN"}
                },
                "required": [
                    "task",
                    "status",
                    "completed"
                ]
            }
        },

        "overall_risk": {
            "type": "STRING"
        },

        "risk_note": {
            "type": "STRING"
        }
    },

    "required": [
        "project_title",
        "project_summary",
        "confirmed_requirements",
        "assumptions",
        "unclear_requirements",
        "missing_information",
        "client_questions",
        "deliverables",
        "overall_risk",
        "risk_note"
    ]
}


# =========================================================
# GEMINI ANALYSIS
# =========================================================

def analyze_with_gemini(payload):
    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise RuntimeError(
            "Gemini API key is not configured."
        )

    model = os.getenv(
        "GEMINI_MODEL",
        "gemini-3.5-flash-lite"
    )

    client = genai.Client(api_key=api_key)

    request_text = str(
        payload.get("request", "")
    ).strip()

    context = {
        "project_type": payload.get("project_type", ""),
        "complexity": payload.get("complexity", ""),
        "budget": payload.get("budget", ""),
        "deadline": payload.get("deadline", ""),
        "audience": payload.get("audience", ""),
        "technology": payload.get("technology", ""),
        "language": payload.get("language", "")
    }

    
    prompt = f"""
You are BRIEFREADY AI, a rigorous project-requirements analyst.

Convert the client's request into a structured project brief.

IMPORTANT RULES:

1. Never invent facts, requirements, budget, deadlines,
   technologies, platforms or client preferences.

2. A requirement is confirmed only when explicitly supported
   by the client's words.

3. For every confirmed requirement and unclear requirement,
   quote a short exact evidence substring from the original request.

4. If a detail is not specified, classify it as missing
   information or an assumption. Never mark it confirmed.

5. Clearly distinguish:
   - Confirmed requirements: explicitly stated by the client.
   - Assumptions: possible suggestions, not confirmed facts.
   - Unclear requirements: mentioned but ambiguous.
   - Missing information: not provided by the client.

6. Detect conflicting requirements.
   For example, if the client requests both React and Angular
   for the same frontend, identify the conflict and ask
   the client to clarify.

7. Do not treat suggested deliverables as approved or completed.
   Mark them as proposed until confirmed by the client.

8. Ask specific clarification questions.
   Prioritize missing information as High, Medium or Low.

9. Assess project risk based on actual uncertainty,
   conflicts, scope and constraints.

10. Use concise professional language.

Return only JSON matching the schema.

CLIENT REQUEST:
{request_text}

OPTIONAL PROJECT CONTEXT:
{json.dumps(context, ensure_ascii=False)}
"""


    last_error = None

    for attempt in range(3):
        try:
            response = client.models.generate_content(
                model=model,
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=ANALYSIS_SCHEMA,
                    temperature=0.2
                )
            )

            raw = getattr(response, "text", None)
            result = json.loads(raw or "{}")

            if not isinstance(result, dict):
                raise ValueError(
                    "The AI returned an invalid brief."
                )

            return result

        except Exception as exc:
            last_error = exc
            message = str(exc).upper()

            retryable = any(
                code in message
                for code in (
                    "429",
                    "500",
                    "502",
                    "503",
                    "504",
                    "UNAVAILABLE",
                    "INTERNAL",
                    "DEADLINE",
                    "RESOURCE_EXHAUSTED"
                )
            )

            if attempt == 2 or not retryable:
                break

            time.sleep(2 ** (attempt + 1))

    raise last_error or RuntimeError(
        "AI analysis failed."
    )


# =========================================================
# ANALYZE PROJECT REQUEST
# =========================================================

@app.post("/api/analyze")
def analyze():
    payload = request.get_json(silent=True) or {}

    original = str(
        payload.get("request", "")
    ).strip()

    # 1. Empty input or spaces only
    if not original:
        return jsonify({
            "success": False,
            "error": "Please enter a project request."
        }), 400

    # 2. Minimum length
    if len(original) < 25:
        return jsonify({
            "success": False,
            "error": (
                "Please enter a project request with at least 25 characters."
            )
        }), 400

    # 3. Special characters only
    if not any(char.isalnum() for char in original):
        return jsonify({
            "success": False,
            "error": (
                "Please enter a meaningful project description "
                "using letters or numbers."
            )
        }), 400

    # 4. Maximum length
    if len(original) > 12000:
        return jsonify({
            "success": False,
            "error": (
                "Project request must be 12,000 characters or fewer."
            )
        }), 400

    try:
        brief = analyze_with_gemini(payload)

        brief["original_request"] = original
        brief.setdefault("client_confirmations", [])

        brief = detect_requirement_conflicts(brief)

        for key in (
            "confirmed_requirements",
            "unclear_requirements"
        ):
            valid_items = []

            for item in brief.get(key, []):
                evidence = str(
                    item.get("evidence", "")
                ).strip()

                if evidence and evidence not in original:
                    item["evidence"] = ""
                    item["evidence_note"] = (
                        "Evidence could not be matched exactly "
                        "to the request."
                    )

                valid_items.append(item)

            brief[key] = valid_items

        return jsonify({
            "success": True,
            "brief": brief
        })

    except Exception:
        app.logger.exception("Gemini analysis failed")

        return jsonify({
            "success": False,
            "error": (
                "Unable to analyze this request right now. "
                "Please try again shortly. Check the Gemini "
                "configuration if the problem continues."
            )
        }), 503



# =========================================================
# CREATE OR UPDATE PROJECT
# =========================================================

@app.post("/api/projects")
def create_or_update_project():
    data = request.get_json(silent=True) or {}

    brief = data.get("brief") or {}

    if not isinstance(brief, dict):
        return jsonify({
            "success": False,
            "error": "A valid brief is required."
        }), 400

    original = str(
        data.get("original_request")
        or brief.get("original_request")
        or ""
    ).strip()

    if not original:
        return jsonify({
            "success": False,
            "error": "The original project request is required."
        }), 400

    project_id = data.get("project_id")
    project = None

    if project_id:
        try:
            project = db.session.get(
                Project,
                str(project_id)
            )
        except (ValueError, TypeError):
            project = None

    try:
        # UPDATE EXISTING PROJECT
        if project and project.active:

            project.original_request = original
            brief["original_request"] = original

            project.brief_json = json.dumps(
                brief,
                ensure_ascii=False
            )

            project.title = str(
                brief.get("project_title")
                or project.title
                or "Untitled project"
            )[:255]

            project.updated_at = utcnow()

            existing_questions = {
                (q.question or "").strip().casefold()
                for q in project.questions
            }

            for item in brief.get("client_questions") or []:
                item = item or {}

                question_text = str(
                    item.get("question", "")
                ).strip()

                if (
                    question_text
                    and question_text.casefold()
                    not in existing_questions
                ):
                    db.session.add(
                        ClarificationQuestion(
                            id=generate_sqlite_id(
                                ClarificationQuestion
                            ),
                            project_id=project.id,
                            question=question_text,
                            reason=str(
                                item.get("reason", "")
                            ).strip(),
                            status="Awaiting response"
                        )
                    )

                    existing_questions.add(
                        question_text.casefold()
                    )

            if data.get("save_version", True):
                create_snapshot(
                    project,
                    brief,
                    data.get("change_note")
                    or "Updated project brief"
                )

            db.session.commit()

        # CREATE NEW PROJECT
        else:

            project = Project(
    id=secrets.token_hex(16),

                title=str(
                    brief.get("project_title")
                    or "Untitled project"
                )[:255],

                original_request=original,

                brief_json=json.dumps(
                    brief,
                    ensure_ascii=False
                ),

                share_token=None,
                active=True
            )

            db.session.add(project)

            # Ensure the project ID is available.
            db.session.flush()

            for item in brief.get("client_questions") or []:
                item = item or {}

                question_text = str(
                    item.get("question", "")
                ).strip()

                if question_text:
                    db.session.add(
                        ClarificationQuestion(
                            id=generate_sqlite_id(
                                ClarificationQuestion
                            ),
                            project_id=project.id,
                            question=question_text,
                            reason=str(
                                item.get("reason", "")
                            ).strip(),
                            status="Awaiting response"
                        )
                    )

            create_snapshot(
                project,
                brief,
                "Initial AI-generated brief"
            )

            db.session.commit()

        return jsonify({
            "success": True,
            "project_id": project.id,
            "title": project.title,
            "brief": brief_dict(project)
        })

    except Exception:
        db.session.rollback()
        app.logger.exception("Project save failed")

        return jsonify({
            "success": False,
            "error": (
                "Unable to save the project. "
                "Please try again."
            )
        }), 500


# =========================================================
# LIST PROJECTS
# =========================================================

@app.get("/api/projects")
def list_projects():
    projects = Project.query.filter_by(
        active=True
    ).order_by(
        Project.updated_at.desc()
    ).all()

    return jsonify({
        "success": True,

        "projects": [
            {
                "id": p.id,
                "title": p.title,
                "original_request": p.original_request,

                "updated_at": (
                    p.updated_at.isoformat()
                    if p.updated_at else None
                ),

                "share_active": bool(
                    p.share_token
                    and (
                        not p.share_expires_at
                        or (
                            p.share_expires_at.replace(
                                tzinfo=timezone.utc
                            )
                            if p.share_expires_at.tzinfo is None
                            else p.share_expires_at
                        ) > utcnow()
                    )
                ),

                "brief": brief_dict(p)
            }

            for p in projects
        ]
    })


# =========================================================
# GET ONE PROJECT
# =========================================================

@app.get("/api/projects/<string:project_id>")
def get_project(project_id):
    project = get_project_or_404(project_id)

    if not project:
        return jsonify({
            "success": False,
            "error": "Project not found."
        }), 404

    return jsonify({
        "success": True,

        "project": {
            "id": project.id,
            "title": project.title,
            "original_request": project.original_request,
            "brief": brief_dict(project),

            "versions": [
                serialize_version(v)
                for v in project.versions
            ],

            "questions": [
                serialize_question(q)
                for q in project.questions
            ]
        }
    })


# =========================================================
# UPDATE PROJECT
# =========================================================

@app.put("/api/projects/<string:project_id>")
def update_project(project_id):
    project = get_project_or_404(project_id)

    if not project:
        return jsonify({
            "success": False,
            "error": "Project not found."
        }), 404

    data = request.get_json(silent=True) or {}
    brief = data.get("brief")

    if not isinstance(brief, dict):
        return jsonify({
            "success": False,
            "error": "A valid brief is required."
        }), 400

    updated = update_project_brief(
        project,
        brief,
        data.get("change_note", "Edited project brief"),
        snapshot=bool(data.get("save_version", True))
    )

    return jsonify({
        "success": True,
        "brief": updated
    })


# =========================================================
# CREATE CLIENT SHARE LINK
# =========================================================

@app.post("/api/projects/<string:project_id>/share")
def create_share_link(project_id):
    project = get_project_or_404(project_id)

    if not project:
        return jsonify({
            "success": False,
            "error": (
                "Project not found. Save the project again "
                "before creating a client link."
            )
        }), 404

    # Generate a secure, unique token.
    project.share_token = secrets.token_urlsafe(32)

    project.share_expires_at = (
        utcnow() + timedelta(days=30)
    )
    project.share_active = True

    db.session.commit()

    client_url = url_for(
        "client_portal",
        token=project.share_token,
        _external=True
    )

    return jsonify({
        "success": True,
        "project_id": project.id,
        "token": project.share_token,
        "url": client_url,
        "expires_at": project.share_expires_at.isoformat()
    })


# =========================================================
# REVOKE CLIENT LINK
# =========================================================

@app.delete("/api/projects/<string:project_id>/share")
def revoke_share_link(project_id):
    project = get_project_or_404(project_id)

    if not project:
        return jsonify({
            "success": False,
            "error": "Project not found."
        }), 404

    project.share_token = None
    project.share_expires_at = None
    project.share_active = False

    db.session.commit()

    return jsonify({
        "success": True,
        "message": "Client link revoked successfully."
    })


# =========================================================
# LIST CLIENT RESPONSES
# =========================================================

@app.get("/api/projects/<string:project_id>/responses")
def list_responses(project_id):
    project = get_project_or_404(project_id)

    if not project:
        return jsonify({
            "success": False,
            "error": "Project not found."
        }), 404

    return jsonify({
        "success": True,

        "questions": [
            serialize_question(q)
            for q in project.questions
        ]
    })


# =========================================================
# REVIEW CLIENT RESPONSE
# =========================================================

@app.post(
    "/api/projects/<string:project_id>/questions/"
    "<int:question_id>/review"
)
def review_response(project_id, question_id):
    project = get_project_or_404(project_id)

    question = db.session.get(
        ClarificationQuestion,
        question_id
    )

    if (
        not project
        or not question
        or question.project_id != project.id
    ):
        return jsonify({
            "success": False,
            "error": "Clarification response not found."
        }), 404

    data = request.get_json(silent=True) or {}

    decision = str(
        data.get("decision", "")
    ).lower()

    note = str(
        data.get("note", "")
    ).strip()

    if decision not in ("accept", "reject"):
        return jsonify({
            "success": False,
            "error": "Decision must be accept or reject."
        }), 400

    question.review_note = note

    if decision == "accept":

        question.status = "Accepted"

        brief = brief_dict(project)

        add_client_confirmation(
            brief,
            question.question,
            question.response or ""
        )

        update_project_brief(
            project,
            brief,
            "Accepted client clarification",
            snapshot=True
        )

    else:

        question.status = "Rejected"
        db.session.commit()

    return jsonify({
        "success": True,
        "question": serialize_question(question),
        "brief": brief_dict(project)
    })


# =========================================================
# SAVE VERSION
# =========================================================

@app.post("/api/projects/<string:project_id>/versions")
def save_version(project_id):
    project = get_project_or_404(project_id)

    if not project:
        return jsonify({
            "success": False,
            "error": "Project not found."
        }), 404

    data = request.get_json(silent=True) or {}
    brief = data.get("brief")

    if not isinstance(brief, dict):
        return jsonify({
            "success": False,
            "error": "The latest edited brief is required."
        }), 400

    update_project_brief(
        project,
        brief,
        data.get("change_note", "Manual version save"),
        snapshot=True
    )

    return jsonify({
        "success": True,

        "versions": [
            serialize_version(v)
            for v in project.versions
        ]
    })


# =========================================================
# LIST VERSIONS
# =========================================================

@app.get("/api/projects/<string:project_id>/versions")
def list_versions(project_id):
    project = get_project_or_404(project_id)

    if not project:
        return jsonify({
            "success": False,
            "error": "Project not found."
        }), 404

    return jsonify({
        "success": True,

        "versions": [
            serialize_version(v)
            for v in project.versions
        ]
    })


# =========================================================
# RESTORE VERSION
# =========================================================

@app.post(
    "/api/projects/<string:project_id>/versions/"
    "<int:version_id>/restore"
)
def restore_version(project_id, version_id):
    project = get_project_or_404(project_id)

    version = db.session.get(
        BriefVersion,
        version_id
    )

    if (
        not project
        or not version
        or version.project_id != project.id
    ):
        return jsonify({
            "success": False,
            "error": "Version not found."
        }), 404

    restored = json_load(
        version.brief_json,
        {}
    )

    update_project_brief(
        project,
        restored,
        f"Restored version {version.version_number}",
        snapshot=True
    )

    return jsonify({
        "success": True,
        "brief": brief_dict(project),

        "versions": [
            serialize_version(v)
            for v in project.versions
        ]
    })


# =========================================================
# VALIDATE PROJECT
# =========================================================

@app.post("/api/projects/<string:project_id>/validate")
def validate_project(project_id):
    project = get_project_or_404(project_id)

    if not project:
        return jsonify({
            "success": False,
            "error": "Project not found."
        }), 404

    brief = brief_dict(project)

    confirmed = brief.get(
        "confirmed_requirements"
    ) or []

    missing = brief.get(
        "missing_information"
    ) or []

    unclear = brief.get(
        "unclear_requirements"
    ) or []

    questions = [
        q for q in project.questions
        if q.status not in ("Accepted",)
    ]

    flags = []
    original = project.original_request or ""

    for conflict in brief.get("conflicts", []):
        flags.append({
            "severity": conflict.get("severity", "High"),
            "type": conflict.get("type", "Requirement conflict"),
            "message": conflict.get("message", "")
        })
    
    for item in confirmed:
        evidence = str(
            item.get("evidence", "")
        ).strip()

        if not evidence or evidence not in original:
            flags.append({
                "severity": "High",
                "type": "Evidence",
                "message": (
                    "Requirement lacks verifiable source evidence: "
                    f"{item.get('text', 'Untitled requirement')}"
                )
            })

    for item in missing:
        flags.append({
            "severity": str(
                item.get("priority", "Medium")
            ),
            "type": "Missing information",
            "message": str(
                item.get("item", "Unspecified detail")
            )
        })

    for item in unclear:
        flags.append({
            "severity": "Medium",
            "type": "Unclear requirement",
            "message": str(
                item.get("item", "Unclear requirement")
            )
        })

    for q in questions:
        flags.append({
            "severity": "Medium",
            "type": "Open client response",
            "message": q.question
        })

    total = (
        len(confirmed)
        + len(missing)
        + len(unclear)
    )

    completeness = (
        round((len(confirmed) / total) * 100)
        if total else 0
    )

    high_count = sum(
        1 for f in flags
        if f["severity"].lower() == "high"
    )

    if high_count or len(missing) >= 4:
        readiness = "Needs significant clarification"

    elif flags or completeness < 70:
        readiness = "Partially ready"

    else:
        readiness = "Ready for planning"

    return jsonify({
        "success": True,
        "readiness": readiness,
        "completeness": completeness,
        "confirmed_count": len(confirmed),
        "missing_count": len(missing),
        "unclear_count": len(unclear),
        "open_client_responses": len(questions),
        "flags": flags,

        "disclaimer": (
            "Readiness is an advisory checklist, "
            "not a guarantee of project success."
        )
    })


# =========================================================
# CLIENT PORTAL
# =========================================================

@app.get("/client/<token>")
def client_portal(token):
    project = get_shared_project(token)

    if not project:
        return render_template(
            "client.html",
            unavailable=True,
            title="Link unavailable",
            questions=[],
            token=token
        )

    visible = [
        q for q in project.questions
        if q.status in (
            "Awaiting response",
            "Rejected"
        )
    ]

    return render_template(
        "client.html",
        unavailable=False,
        title=project.title,
        questions=visible,
        token=token
    )


# =========================================================
# SUBMIT CLIENT RESPONSES
# =========================================================

@app.post("/api/client/<token>/responses")
def submit_client_responses(token):
    project = get_shared_project(token)

    if not project:
        return jsonify({
            "success": False,
            "error": "This client link is invalid or expired."
        }), 404

    data = request.get_json(silent=True) or {}
    answers = data.get("answers") or {}

    if not isinstance(answers, dict):
        return jsonify({
            "success": False,
            "error": "Invalid response format."
        }), 400

    changed = 0

    for key, answer in answers.items():

        try:
            question_id = int(key)
        except (TypeError, ValueError):
            continue

        question = db.session.get(
            ClarificationQuestion,
            question_id
        )

        if (
            not question
            or question.project_id != project.id
        ):
            continue

        answer = str(answer or "").strip()

        if not answer or len(answer) > 5000:
            continue

        question.response = answer
        question.response_at = utcnow()
        question.status = "Awaiting review"
        question.review_note = ""

        changed += 1

    db.session.commit()

    return jsonify({
        "success": True,
        "updated": changed,

        "message": (
            "Your answers have been sent to the project "
            "team for review."
        )
    })


# =========================================================
# DATABASE INITIALIZATION
# =========================================================


from sqlalchemy import inspect, text

with app.app_context():
    db.create_all()

    # Add missing columns to existing databases.
    inspector = inspect(db.engine)

    project_columns = {
        column["name"]
        for column in inspector.get_columns("project")
    }

    if "active" not in project_columns:
        with db.engine.begin() as connection:
            connection.execute(
                text(
                    "ALTER TABLE project "
                    "ADD COLUMN active BOOLEAN NOT NULL DEFAULT TRUE"
                )
            )

        print("Database migration: added project.active")



# =========================================================
# RUN APPLICATION
# =========================================================

if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.getenv("PORT", "5000")),
        debug=os.getenv("FLASK_DEBUG") == "1"
    )
