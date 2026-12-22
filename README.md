# NightShift AI

**Autonomous software maintenance, designed for the hours when your team is offline.**

NightShift AI is an AI-powered software maintenance platform that analyzes GitHub repositories, identifies potential code-quality and reliability issues, and generates reviewable patch proposals using the Omega agent framework.

The goal is to help development teams investigate maintenance tasks overnight while keeping developers in control of changes.

## The Problem

Software repositories need continuous maintenance. Bugs, security risks, reliability problems, and maintainability issues can accumulate while development teams are offline.

Manually investigating every issue takes time and delays the development workflow.

## Our Solution

NightShift AI provides a repository analysis interface backed by an Omega-powered AI agent.

A developer supplies a public GitHub repository URL. The backend retrieves repository metadata and selected source files, then uses the agent to analyze the available code or propose a targeted fix.

Proposed changes are returned as reviewable unified diffs. The system does not automatically modify the original repository.

## Features

- **GitHub repository inspection:** Retrieve repository metadata, default branch information, commit details, and selected source files.
- **AI-powered analysis:** Examine supplied source code for potential bugs, security risks, reliability concerns, and maintainability problems.
- **Patch proposals:** Generate focused unified diffs for a specified file and issue.
- **Human review:** Keep proposed changes separate from actual code modifications.
- **Safety guardrails:** Treat repository content as untrusted input and avoid exposing credentials or performing unauthorized external actions.
- **Web dashboard:** Interact with repository inspection and analysis through a React interface.

## Architecture

```text
                 Developer
                     |
                     v
             React Dashboard
                     |
                     v
              FastAPI Backend
                     |
          +----------+----------+
          |                     |
          v                     v
     GitHub API             Omega CLI
          |                     |
          v                     v
  Repository Metadata     Omega AI Agent
  and Source Files              |
          |                     |
          +----------+----------+
                     |
                     v
          Analysis / Patch Proposal
                     |
                     v
              Developer Review
```

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React 19 |
| Frontend tooling | Vite |
| Markdown rendering | React Markdown |
| Backend | Python, FastAPI |
| API validation | Pydantic |
| HTTP requests | HTTPX |
| Agent framework | Omega by Future AGI |
| Version control | Git and GitHub |

## Project Structure

```text
NightShift-AI/
├── backend/
│   └── main.py
├── omega-agent/
│   ├── omega.agent.json
│   ├── omega.workflow.json
│   ├── omega.capabilities.json
│   ├── omega.eval.json
│   ├── omega.simulation.json
│   └── ...
├── public/
├── src/
│   ├── App.jsx
│   ├── App.css
│   └── main.jsx
├── index.html
├── package.json
├── README.md
└── .gitignore
```

## Getting Started

### Prerequisites

- Node.js and npm
- Python 3.10 or later
- Git
- Omega CLI installed and configured
- GitHub personal access token with permission to read the repositories you want to inspect

### 1. Clone the repository

```bash
git clone https://github.com/Ishika-1708/NightShift-AI.git
cd NightShift-AI
```

### 2. Install frontend dependencies

```bash
npm install
```

### 3. Install backend dependencies

```bash
python -m venv .venv
```

Activate the environment:

**Windows PowerShell**

```powershell
.\.venv\Scripts\Activate.ps1
```

**macOS / Linux**

```bash
source .venv/bin/activate
```

Install the backend packages:

```bash
pip install fastapi uvicorn httpx pydantic
```

### 4. Configure GitHub access

Set your GitHub token as an environment variable in the terminal where you will run the backend.

**Windows PowerShell**

```powershell
$env:GITHUB_TOKEN = "YOUR_GITHUB_TOKEN"
```

Do not commit tokens or other credentials to the repository.

### 5. Configure Omega

Install and authenticate the Omega CLI using its official documentation:

https://github.com/future-agi/omega

Ensure the configured agent specification is available at:

```text
omega-agent/omega.agent.json
```

### 6. Start the backend

```bash
uvicorn backend.main:app --reload
```

The API will be available at:

```text
http://127.0.0.1:8000
```

Interactive API documentation:

```text
http://127.0.0.1:8000/docs
```

### 7. Start the frontend

Open a second terminal:

```bash
npm run dev
```

Open the local Vite URL:

```text
http://localhost:5173
```

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | API health check |
| POST | `/api/runs` | Inspect a GitHub repository |
| POST | `/api/analyze` | Analyze repository content using Omega |
| POST | `/api/propose-patch` | Generate a patch proposal for a selected file |

### Patch proposal example

Request:

```json
{
  "repo_url": "https://github.com/owner/repository.git",
  "file_path": "src/App.jsx",
  "issue_description": "Review this component for reliability issues."
}
```

The endpoint returns an AI-generated proposal for developer review. It does not apply the diff to the repository.

## Safety and Human Oversight

NightShift AI is designed with a review-first approach.

- Repository content is treated as untrusted input.
- Credentials and secrets must not be exposed in agent responses.
- Patch proposals are not automatically applied.
- The original GitHub repository is not modified by the patch-proposal endpoint.
- Developers remain responsible for reviewing and validating suggested changes.

## Current Implementation Scope

The current implementation supports GitHub repository inspection, AI-based repository analysis, and patch proposal generation.

Automatic patch application, pull-request creation, and a verified six-hour unattended maintenance workflow are not claimed as completed features.

## Future Improvements

- Approval-controlled patch application.
- Isolated execution environments for maintenance tasks.
- Automated test execution and validation.
- Continuous overnight maintenance runs with persistent execution logs.
- SonarQube quality analysis integration.
- Improved agent orchestration and task scheduling.

## License

This project is open source. See [LICENSE](LICENSE) for details.
