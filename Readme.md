# 📝 Todo App — Full Stack Learning Project

A full-stack Todo application built as a learning project to understand how a backend API, a database, and a frontend work together.

**Stack:** Python · FastAPI · MySQL · Vanilla JavaScript · Vite

---

## 📁 Project Structure

```
Todo-learn/
├── backend/
│   ├── .env              ← Backend environment variables (secrets)
│   ├── database.py       ← MySQL connection helper
│   └── main.py           ← FastAPI app — all routes and logic
│
├── frontend/
│   ├── .env              ← Frontend environment variables (API URL)
│   ├── index.html        ← The only HTML page
│   ├── main.js           ← All JavaScript logic
│   ├── style.css         ← Styles
│   └── package.json      ← Vite dev server config
│
└── react-frontned/       ← React version (experimental)
    └── src/
        ├── app.jsx
        └── main.jsx
```

---

## ✅ Prerequisites

Make sure these are installed on your machine before starting:

| Tool | Why you need it | Check if installed |
|---|---|---|
| **Python 3.11+** | Runs the backend | `python3 --version` |
| **MySQL** | The database | `mysql --version` |
| **Node.js 18+** | Runs the frontend dev server | `node --version` |
| **npm** | Installs frontend packages | `npm --version` |

---

## 🗄️ Step 1 — Set Up the MySQL Database

Open your MySQL terminal and run:

```sql
CREATE DATABASE todo_app;

USE todo_app;

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    hashed_password VARCHAR(255) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE todos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    completed TINYINT(1) DEFAULT 0,
    user_id INT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```

---

## ⚙️ Step 2 — Configure Backend Environment

Go into the `backend/` folder and open (or create) the `.env` file:

```
backend/.env
```

Fill it in with your MySQL credentials:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=todo_app

JWT_SECRET=your_long_random_secret_key_here
ACCESS_TOKEN_EXPIRE_MINUTES=60
```

> **How to generate a JWT secret** — run this in your terminal:
> ```bash
> python3 -c "import secrets; print(secrets.token_hex(32))"
> ```
> Copy the output and paste it as the value of `JWT_SECRET`.

---

## 🐍 Step 3 — Run the Backend

Open a terminal, go into the `backend/` folder:

```bash
cd /Users/teja.kanchi/Desktop/27-08-2026/Todo-learn/backend
```

**Activate the virtual environment:**

```bash
source .venv/bin/activate
```

You should see `(.venv)` appear at the start of your terminal line. That means the virtual environment is active.

**Start the FastAPI server:**

```bash
uvicorn main:app --reload
```

You will see output like:

```
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
INFO:     Started reloader process
```

✅ Backend is running at → **http://localhost:8000**

**To explore the API in your browser:**

- Swagger UI (interactive docs): http://localhost:8000/docs
- OpenAPI JSON: http://localhost:8000/openapi.json

---

## 🌐 Step 4 — Configure Frontend Environment

Open `frontend/.env` and confirm it has:

```env
VITE_API_URL=http://localhost:8000
```

> **Important:** The URL must use `localhost`, not `127.0.0.1`.  
> These look the same but the browser treats them differently when storing cookies.

---

## ⚡ Step 5 — Run the Frontend

Open a **new terminal** (keep the backend terminal running), then:

```bash
cd /Users/teja.kanchi/Desktop/27-08-2026/Todo-learn/frontend
```

**Install dependencies** (only needed once):

```bash
npm install
```

**Start the Vite dev server:**

```bash
npm run dev
```

You will see:

```
  VITE v6.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
```

✅ Frontend is running at → **http://localhost:5173**

---

## 🚀 Running the App (Both Together)

You need **two terminals open at the same time**:

| Terminal | Command | URL |
|---|---|---|
| Terminal 1 (Backend) | `uvicorn main:app --reload` | http://localhost:8000 |
| Terminal 2 (Frontend) | `npm run dev` | http://localhost:5173 |

Then open your browser and go to **http://localhost:5173**

---

## 🔐 How the Auth Flow Works

```
1. Register   →  POST /auth/register  →  Creates user in DB (password is hashed)
2. Login      →  POST /auth/login     →  Verifies password, sets a cookie
3. Check me   →  GET  /auth/me        →  Reads cookie, returns current user
4. Logout     →  POST /auth/logout    →  Clears the cookie
```

Cookies are used (not localStorage), so the browser sends them automatically with every request.

---

## 📡 API Endpoints Reference

| Method | URL | What it does | Auth required? |
|---|---|---|---|
| `POST` | `/auth/register` | Create a new account | No |
| `POST` | `/auth/login` | Log in, receive cookie | No |
| `POST` | `/auth/logout` | Clear session cookie | No |
| `GET` | `/auth/me` | Get logged-in user info | ✅ Yes |
| `GET` | `/todos` | List all your todos | ✅ Yes |
| `POST` | `/todos` | Create a new todo | ✅ Yes |
| `PUT` | `/todos/{id}` | Update a todo | ✅ Yes |
| `DELETE` | `/todos/{id}` | Delete a todo | ✅ Yes |

---

## 🐛 Common Errors & Fixes

| Error | Cause | Fix |
|---|---|---|
| `Connection refused` on backend start | MySQL is not running | Start MySQL: `brew services start mysql` |
| `RuntimeError: JWT_SECRET is not set` | Missing `.env` file | Create `backend/.env` with `JWT_SECRET=...` |
| `401 Unauthorized` on every request | Cookie not sent | Make sure both frontend and backend use `localhost` (not `127.0.0.1`) |
| `404 Not Found` on API calls | Backend server not running | Run `uvicorn main:app --reload` in `backend/` |
| `CORS error` in browser | Frontend URL not in allowed origins | Backend already allows `http://localhost:5173` |
| `npm: command not found` | Node.js not installed | Install from https://nodejs.org |

---

## 🛑 Stopping the Servers

- **Backend**: Press `Ctrl + C` in Terminal 1
- **Frontend**: Press `Ctrl + C` in Terminal 2
- **Deactivate virtual env**: type `deactivate`

---

## 🧠 What This Project Teaches

- How a frontend talks to a backend using `fetch` and JSON
- How passwords are hashed (never stored as plain text)
- How cookies carry authentication between requests
- How to validate data with Pydantic before it hits the database
- How `try / except / finally` protects database connections
- How environment variables keep secrets out of your code
# Todo_project
