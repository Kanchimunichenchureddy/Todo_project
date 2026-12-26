// ====================================
// CONFIG
// ====================================

// Works both under Vite (import.meta.env) and when the files are served
// statically. Falls back to the local FastAPI server.
const API_BASE = (
    (import.meta.env && import.meta.env.VITE_API_URL) ||
    "http://localhost:8001"
).replace(/\/+$/, "");

const VIEWS = {
    "#/login": "login",
    "#/signup": "signup",
    "#/todos": "todos"
};

// ====================================
// HTML ELEMENTS
// ====================================

const loginView = document.getElementById("login-view");
const signupView = document.getElementById("signup-view");
const todosView = document.getElementById("todos-view");

const loginForm = document.getElementById("login-form");
const signupForm = document.getElementById("signup-form");
const todoForm = document.getElementById("todo-form");

const loginEmail = document.getElementById("login-email");
const loginPassword = document.getElementById("login-password");
const loginButton = document.getElementById("login-button");

const signupEmail = document.getElementById("signup-email");
const signupPassword = document.getElementById("signup-password");
const signupConfirm = document.getElementById("signup-confirm");
const signupButton = document.getElementById("signup-button");

const logoutButton = document.getElementById("logout-button");
const userEmail = document.getElementById("user-email");

const todoInput = document.getElementById("todoinput");
const addButton = document.getElementById("addbutton");
const todoList = document.getElementById("todolist");
const taskMeta = document.getElementById("task-meta");
const emptyState = document.getElementById("empty-state");

const messageEl = document.getElementById("message");

// ====================================
// STATE
// ====================================

let currentUser = null;
let messageTimer = null;
let loadingTodos = false;

// ====================================
// API HELPER
// ====================================

async function apiRequest(path, options = {}) {
    let response;

    try {
        response = await fetch(`${API_BASE}${path}`, {
            credentials: "include",
            ...options
        });
    } catch (error) {
        const networkError = new Error(
            "Could not reach the server. Is the backend running?"
        );
        networkError.status = 0;
        throw networkError;
    }

    let data = null;
    const contentType = response.headers.get("content-type");

    if (contentType && contentType.includes("application/json")) {
        try {
            data = await response.json();
        } catch (error) {
            data = null;
        }
    }

    if (!response.ok) {
        let errorMessage = "Something went wrong";

        if (data && typeof data.detail === "string") {
            errorMessage = data.detail;
        } else if (data && Array.isArray(data.detail) && data.detail.length > 0) {
            errorMessage = data.detail[0].msg;
        }

        const error = new Error(errorMessage);
        error.status = response.status;
        throw error;
    }

    return data;
}

// ====================================
// MESSAGES
// ====================================

function showMessage(text, type = "error") {
    messageEl.textContent = text;
    messageEl.className = `is-visible is-${type}`;

    clearTimeout(messageTimer);
    messageTimer = setTimeout(clearMessage, 4000);
}

function clearMessage() {
    clearTimeout(messageTimer);
    messageEl.textContent = "";
    messageEl.className = "";
}

// ====================================
// BUTTON LOADING STATE
// ====================================

function setBusy(button, busy, busyLabel = "Please wait…") {
    if (busy) {
        button.dataset.label = button.textContent;
        button.textContent = busyLabel;
        button.disabled = true;
    } else {
        button.textContent = button.dataset.label || button.textContent;
        button.disabled = false;
    }
}

// ====================================
// ROUTING
// ====================================

function currentRoute() {
    const hash = window.location.hash;

    if (VIEWS[hash]) {
        return hash;
    }

    return currentUser ? "#/todos" : "#/login";
}

function navigate(hash) {
    if (window.location.hash === hash) {
        render();
        return;
    }

    window.location.hash = hash;
}

// The hashchange listener is only re-rendering; messages set right after a
// navigation ("Account created…", "Welcome back!") must not be cleared.

function render() {
    const route = currentRoute();

    // Todo page is only reachable while logged in.
    if (route === "#/todos" && currentUser === null) {
        navigate("#/login");
        return;
    }

    // Auth pages are pointless once logged in.
    if ((route === "#/login" || route === "#/signup") && currentUser !== null) {
        navigate("#/todos");
        return;
    }

    loginView.hidden = route !== "#/login";
    signupView.hidden = route !== "#/signup";
    todosView.hidden = route !== "#/todos";

    document.body.dataset.view = route.slice(2);
}

// ====================================
// VALIDATION
// ====================================

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function readEmail(input) {
    return input.value.trim().toLowerCase();
}

// ====================================
// SESSION CHECK (on page load)
// ====================================

async function checkSession() {
    try {
        currentUser = await apiRequest("/auth/me");
    } catch (error) {
        currentUser = null;

        if (error.status !== 401) {
            showMessage(error.message);
        }
    }
}

// ====================================
// SIGNUP
// ====================================

signupForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    clearMessage();

    const email = readEmail(signupEmail);
    const password = signupPassword.value;
    const confirm = signupConfirm.value;

    if (email === "" || password === "" || confirm === "") {
        showMessage("Please fill in every field.");
        return;
    }

    if (!isValidEmail(email)) {
        showMessage("Please enter a valid email address.");
        return;
    }

    if (password.length < 8) {
        showMessage("Password must be at least 8 characters.");
        return;
    }

    if (password !== confirm) {
        showMessage("Passwords do not match.");
        return;
    }

    setBusy(signupButton, true, "Creating account…");

    try {
        const user = await apiRequest("/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: email, password: password })
        });

        signupForm.reset();

        // Send the new user straight to the login page, pre-filled.
        loginEmail.value = user.email;
        navigate("#/login");
        loginPassword.focus();
        showMessage("Account created. Please log in.", "success");
    } catch (error) {
        if (error.status === 409) {
            showMessage("That email is already registered. Try logging in.");
        } else {
            showMessage("Registration failed: " + error.message);
        }
    } finally {
        setBusy(signupButton, false);
    }
});

// ====================================
// LOGIN
// ====================================

loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    clearMessage();

    const email = readEmail(loginEmail);
    const password = loginPassword.value;

    if (email === "" || password === "") {
        showMessage("Email and password are required.");
        return;
    }

    if (!isValidEmail(email)) {
        showMessage("Please enter a valid email address.");
        return;
    }

    setBusy(loginButton, true, "Logging in…");

    try {
        currentUser = await apiRequest("/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: email, password: password })
        });

        loginForm.reset();
        userEmail.textContent = currentUser.email;

        navigate("#/todos");
        showMessage("Welcome back!", "success");
        await loadTodos();
    } catch (error) {
        showMessage("Login failed: " + error.message);
    } finally {
        setBusy(loginButton, false);
    }
});

// ====================================
// LOGOUT
// ====================================

logoutButton.addEventListener("click", async function () {
    clearMessage();
    setBusy(logoutButton, true, "Logging out…");

    try {
        await apiRequest("/auth/logout", { method: "POST" });
    } catch (error) {
        // Even if the cookie could not be cleared server-side we still
        // drop the local session so the user is not stuck.
        showMessage("Logged out locally: " + error.message);
    } finally {
        currentUser = null;
        todoList.innerHTML = "";
        taskMeta.textContent = "";
        userEmail.textContent = "";
        setBusy(logoutButton, false);
        navigate("#/login");
        showMessage("You have been logged out.", "success");
    }
});

// ====================================
// LOAD TODOS
// ====================================

async function loadTodos() {
    if (loadingTodos) {
        return;
    }

    loadingTodos = true;

    try {
        const todos = await apiRequest("/todos");
        renderTodos(todos || []);
    } catch (error) {
        if (error.status === 401) {
            currentUser = null;
            navigate("#/login");
            showMessage("Your session expired. Please log in again.");
            return;
        }

        showMessage("Could not load tasks: " + error.message);
    } finally {
        loadingTodos = false;
    }
}

function renderTodos(todos) {
    todoList.innerHTML = "";

    todos.forEach((todo) => {
        todoList.appendChild(createTodoElement(todo));
    });

    const done = todos.filter((todo) => todo.completed).length;
    const total = todos.length;

    if (total === 0) {
        taskMeta.textContent = "";
    } else {
        taskMeta.textContent = `${done} of ${total} done`;
    }

    emptyState.hidden = total !== 0;
}

// ====================================
// CREATE TODO ELEMENT
// ====================================

function createTodoElement(todo) {
    const item = document.createElement("li");
    let editing = false;

    function paint() {
        item.innerHTML = "";
        item.className =
            "todo-item" +
            (todo.completed ? " is-done" : "") +
            (editing ? " is-editing" : "");

        // --- complete / undo circle ---
        const toggle = document.createElement("button");
        toggle.type = "button";
        toggle.className = "todo-check" + (todo.completed ? " is-done" : "");
        toggle.textContent = todo.completed ? "✓" : "";
        toggle.disabled = editing;
        toggle.setAttribute(
            "aria-label",
            todo.completed ? "Mark as not completed" : "Mark as completed"
        );
        toggle.addEventListener("click", async function () {
            toggle.disabled = true;

            try {
                await updateTodo(todo, { completed: !todo.completed });
            } finally {
                toggle.disabled = false;
            }
        });

        item.appendChild(toggle);

        const actions = document.createElement("div");
        actions.className = "todo-actions";

        // --- edit mode: input + save / cancel ---
        if (editing) {
            const input = document.createElement("input");
            input.type = "text";
            input.className = "todo-edit-input";
            input.value = todo.title;
            input.maxLength = 255;
            input.setAttribute("aria-label", "Task title");

            async function save() {
                const nextTitle = input.value.trim();

                if (nextTitle === "") {
                    showMessage("Task title cannot be empty.");
                    input.focus();
                    return;
                }

                if (nextTitle === todo.title) {
                    editing = false;
                    paint();
                    return;
                }

                input.disabled = true;

                const saved = await updateTodo(todo, { title: nextTitle });

                if (saved) {
                    // The list is reloaded from the server on success.
                    return;
                }

                input.disabled = false;
                input.focus();
            }

            input.addEventListener("keydown", function (event) {
                if (event.key === "Enter") {
                    event.preventDefault();
                    save();
                } else if (event.key === "Escape") {
                    event.preventDefault();
                    editing = false;
                    paint();
                }
            });

            const saveButton = document.createElement("button");
            saveButton.type = "button";
            saveButton.className = "todo-save";
            saveButton.textContent = "Save";
            saveButton.addEventListener("click", save);

            const cancelButton = document.createElement("button");
            cancelButton.type = "button";
            cancelButton.className = "todo-cancel";
            cancelButton.textContent = "Cancel";
            cancelButton.addEventListener("click", function () {
                editing = false;
                paint();
            });

            actions.appendChild(saveButton);
            actions.appendChild(cancelButton);

            item.appendChild(input);
            item.appendChild(actions);

            input.focus();
            input.select();
            return;
        }

        // --- read mode: title + edit / delete ---
        const title = document.createElement("span");
        title.className = "todo-title";
        title.textContent = todo.title;
        title.title = "Double-click to edit";
        title.addEventListener("dblclick", function () {
            editing = true;
            paint();
        });

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "todo-edit";
        editButton.textContent = "✎";
        editButton.setAttribute("aria-label", "Edit task");
        editButton.addEventListener("click", function () {
            editing = true;
            paint();
        });

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "todo-delete";
        remove.textContent = "✕";
        remove.setAttribute("aria-label", "Delete task");
        remove.addEventListener("click", async function () {
            remove.disabled = true;

            try {
                await deleteTodo(todo.id);
            } finally {
                remove.disabled = false;
            }
        });

        item.appendChild(title);
        actions.appendChild(editButton);
        actions.appendChild(remove);
        item.appendChild(actions);
    }

    paint();

    return item;
}

// ====================================
// CREATE TODO
// ====================================

todoForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    clearMessage();

    const title = todoInput.value.trim();

    if (title === "") {
        showMessage("Please type a task first.");
        todoInput.focus();
        return;
    }

    setBusy(addButton, true, "Adding…");

    try {
        const created = await apiRequest("/todos", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title: title })
        });

        todoInput.value = "";
        todoInput.focus();

        if (created) {
            await loadTodos();
        }
    } catch (error) {
        if (error.status === 401) {
            currentUser = null;
            navigate("#/login");
            showMessage("Please log in again.");
            return;
        }

        showMessage("Could not add task: " + error.message);
    } finally {
        setBusy(addButton, false);
    }
});


// UPDATE TODO

async function updateTodo(todo, changes = {}) {
    clearMessage();

    const title = changes.title !== undefined ? changes.title : todo.title;
    const completed =
        changes.completed !== undefined ? changes.completed : todo.completed;

    try {
        await apiRequest(`/todos/${todo.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title: title, completed: completed })
        });

        await loadTodos();
        return true;
    } catch (error) {
        if (error.status === 401) {
            currentUser = null;
            navigate("#/login");
            showMessage("Please log in again.");
            return false;
        }

        showMessage("Could not update task: " + error.message);
        return false;
    }
}

// ====================================
// DELETE TODO
// ====================================

async function deleteTodo(todoId) {
    clearMessage();

    try {
        await apiRequest(`/todos/${todoId}`, { method: "DELETE" });
        await loadTodos();
    } catch (error) {
        if (error.status === 401) {
            currentUser = null;
            navigate("#/login");
            showMessage("Please log in again.");
            return;
        }

        showMessage("Could not delete task: " + error.message);
    }
}

// ====================================
// START
// ====================================

async function start() {
    await checkSession();

    window.addEventListener("hashchange", render);

    if (!window.location.hash) {
        window.location.hash = currentUser ? "#/todos" : "#/login";
    } else {
        render();
    }

    if (currentUser) {
        userEmail.textContent = currentUser.email;
        await loadTodos();
    }
}

start();
