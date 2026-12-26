# ParityAI Lite — Environment Config Drift Checker (MERN)

ParityAI Lite is a full-stack MERN application that helps developers track environment variable snapshots (keys only—never secret values) across environments like `dev` and `prod`, detect missing/extra configuration drift, and manage drift reports.

## Features
- Create, list, update, and delete environment snapshots (`name` + `envVars` keys only)
- Compare any two saved environments to detect `missingInTarget` and `extraInTarget` drift
- Save, view, and delete drift reports in MongoDB
- Input validation and proper HTTP error handling (`400`, `404`, `500`)
- Masked variable values in the React UI to avoid exposing secrets
- Unit tests for Express route handlers using Node's built-in `node:test`

## Technologies Used
- **MongoDB** & **Mongoose** (data persistence & schema modeling)
- **Express.js** & **Node.js** (REST API & validation)
- **React.js** & **Vite** (responsive frontend dashboard with Axios)
- **Code0 VS Code Extension** (`frigga.code0`) for planned AI-assisted development

## Application Architecture
```text
parity-ai-lite/
├── backend/
│   ├── models/
│   │   ├── Environment.js
│   │   └── Report.js
│   ├── routes/
│   │   ├── environmentRoutes.js
│   │   └── reportRoutes.js
│   ├── test/
│   ├── server.js
│   └── package.json
└── frontend/
    ├── src/
    │   └── App.jsx
    └── package.json