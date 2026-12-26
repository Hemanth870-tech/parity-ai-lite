# ParityAI Lite — Environment Config Drift Checker (MERN)

**ParityAI Lite** is a full-stack MERN application built for the Frigga Cloud Software Developer Intern assessment. It helps developers capture environment variable snapshots (keys only—never secret values) across environments like `dev` and `prod`, detect missing or extra configuration drift, and manage saved drift reports.

---

## 1. Project Overview & Problem
Configuration drift between development, staging, and production frequently causes runtime failures (`500` errors) when an expected environment variable is missing in production. ParityAI Lite solves this by storing sanitized environment snapshots (variable **names only**, never secrets), comparing any two environments, and persisting drift reports for auditing.

## 2. Features & Functionality
* **Environment Management:** Create, list, update, and delete environment snapshots (`name` + `envVars` array of keys).
* **Drift Comparison:** Compare any two saved environments to compute `missingInTarget` and `extraInTarget` keys.
* **Report History:** Save, view, and delete drift reports stored in MongoDB.
* **Validation & Error Handling:** Server-side validation for required fields, arrays, and MongoDB IDs returning proper HTTP status codes (`400`, `404`, `500`).
* **Privacy-First UI:** Masks variable values in the React interface so secrets are never exposed.
* **Automated Tests:** Built-in `node:test` unit tests for Express route handlers with mocked Mongoose operations.

## 3. Technologies Used
* **MongoDB & Mongoose:** NoSQL database and schema modeling
* **Express.js & Node.js:** REST API, routing, and validation
* **React.js & Vite:** Frontend dashboard with Axios for API calls
* **Code0 VS Code Extension (`frigga.code0`):** AI-assisted planning, implementation, and verification

## 4. Application Architecture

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
    ├── frontend/
    │   ├── src/
    │   │   └── App.jsx
    │   └── package.json
    ├── .gitignore
    └── README.md

### API Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Health check endpoint |
| `GET` | `/api/environments` | List all saved environments |
| `POST` | `/api/environments` | Create a new environment snapshot |
| `POST` | `/api/reports/compare` | Compare two environments (`sourceEnvId`, `targetEnvId`) and save a report |
| `GET` | `/api/reports` | List all saved drift reports |
| `DELETE` | `/api/reports/:id` | Delete a drift report by ID |

## 5. Setup & Installation

1. **Clone the repository:**

       git clone [https://github.com/Hemanth870-tech/parity-ai-lite.git](https://github.com/Hemanth870-tech/parity-ai-lite.git)
       cd parity-ai-lite

2. **Install backend dependencies:**

       cd backend
       npm install

3. **Configure environment variables:** Create `backend/.env` and add:

       PORT=5000
       MONGO_URI=your_mongodb_connection_string

4. **Install frontend dependencies:**

       cd ../frontend
       npm install

## 6. Running the Application & Tests

* **Start Backend:**

      cd backend
      npx nodemon server.js

* **Run Backend Unit Tests:**

      npm --prefix backend test

* **Start Frontend:**

      cd frontend
      npm run dev

* **Build & Lint Frontend:**

      npm --prefix frontend run build
      npm --prefix frontend run lint

## 7. Screenshots / Demonstration
*Add screenshots of the dashboard (`http://localhost:5173`), drift comparison results, and saved reports table inside a `screenshots/` folder and link them here.*
<img width="960" height="504" alt="image" src="https://github.com/user-attachments/assets/9479266a-8851-45fd-b168-4a0bec905c53" />



## 8. AI Development Experience (Code0 VS Code Extension)
I used the **Code0 VS Code Extension** (`frigga.code0`) following its structured workflow (`understand -> plan -> approve -> build -> verify`). Requiring plan approval before edits kept changes focused and easy to review.

## 9. Specific Tasks Completed With Code0

1. **Mongoose Models (`backend/models/Environment.js`, `backend/models/Report.js`)**
   * **How Code0 helped:** Generated both schemas (`name`, `envVars`, `createdAt` for `Environment`; `sourceEnv`, `targetEnv`, `missingInTarget`, `extraInTarget`, `createdAt` for `Report`).
   * **Independent verification:** Reviewed field types to ensure `createdAt` defaults to current time and report fields store environment names as strings, then verified imports via Node.
   * **Outcome:** Clean, validated Mongoose models ready for route integration.

2. **Express API Routes & Unit Tests (`backend/routes/`, `backend/test/`)**
   * **How Code0 helped:** Created modular routers (`environmentRoutes.js` and `reportRoutes.js`) with CRUD operations, set-difference comparison logic, error handling (`400`/`404`/`500`), and `node:test` unit tests.
   * **Independent verification:** Executed `npm --prefix backend test` and verified the route mounting contract (`POST /api/reports/compare` with `sourceEnvId` and `targetEnvId`) before wiring `server.js`.
   * **Outcome:** All 3 backend route tests passed with 0 failures.

3. **React Frontend Dashboard (`frontend/src/App.jsx`)**
   * **How Code0 helped:** Replaced the Vite starter screen with a responsive dashboard connected via Axios to `http://localhost:5000/api` for creating/listing environments, comparing drift, deleting reports, and masking variable values.
   * **Independent verification:** Ran `npm --prefix frontend run build` and `npm --prefix frontend run lint` to confirm zero build or lint errors.
   * **Outcome:** Clean, working React frontend aligned with the backend API.

## Known Limitations
* Running the live backend requires an active MongoDB instance (local MongoDB on `127.0.0.1:27017` or a MongoDB Atlas URI in `backend/.env`). Backend route tests use mocked Mongoose operations and pass without an active database connection.
