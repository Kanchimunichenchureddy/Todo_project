import { useEffect, useState } from "react";

const API_URl = "http://127.0.0.1:8001";

function App() {
    const [todos, setTodos] = useState([]);
    const [todoText, setTodoText] = useState("");
    const [message, setMessage] = useState("");

    useEffect(function () {
        loadTodos();
    }, []);

    async function handleResponse(response) {

        const data = await response.json();

        if (!response.ok) {

            let errorMessage = "samething went wrong";

            if (typeof data.detail === "string") {
                errorMessage = data.detail;
            }

            if ( Array.isArray(data.detail) && data.detail.length > 0) {
                errorMessage = data.detail[0].msg;
            }
            throw new Error(errorMessage);
        }
        return data;
    }

        async function loadTodos() {

            setMessage("");

            try {
                const response = await fetch(`${API_URl}/todos/`);
                const data = await handleResponse(response);
                setTodos(data);
            } catch (error) {
                console.error(error);
                setMessage("Could not load todos:" + error.message);
            }
    }

    async function addTodo(){
        setMessage("");

        const cleanedText = todoText.trim();
        if (cleanedText === "") {
            setMessage("Please enter a todo");
            return;
        }

    try {
        const  response = await fetch(`${API_URl}/todos/`, {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({title: cleanedText})
        });

    await handleResponse(response);
    setTodoText("");
    await loadTodos();
    setMessage("Todo added successfully");
}catch (error) {
    console.error(error);
    setMessage("Could not add todo: " + error.message);
    }   
}
async function updateTodo(todo) {
    setMessage("");

    try {
        const response = await fetch(`${API_URl}/todos/${todo.id}/`, {
            method: "PUT",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({title: todo.title, completed: !todo.completed})
        }
    
);
await handleResponse(response);
   await loadTodos();
   setMessage("Todo updated successfully");
}   catch (error) {

    console.error(error);
    setMessage("Could not update todo: " + error.message);
  }
}

async function deleteTodo(todo) {
    setMessage("");

    try {
        const response = await fetch(`${API_URl}/todos/${todo.id}/`, {
            method: "DELETE", 
        });
        await handleResponse(response);
        await loadTodos();
        setMessage("Todo deleted successfully");
    } catch (error) {
        console.error(error);
        setMessage("Could not delete todo: " + error.message);
    }
}
return (
    <div className="todo-container">
        <h1>Todo List</h1>
        <div className="input-section">
            <input type="text" value={todoText} placeholder="Enter your todo"
            onChange={function (event) {
                setTodoText(event.target.value);
            }} />
            <button onClick={addTodo}>Add Todo</button>
</div>
<p className="message">{message}</p>
<ul>{todos.map(function (todo){
    return(
        <li key={todo.id}>
         <span className={todo.completed ? "completed" : ""}>{todo.title}</span>
         <button onClick={function () {
            updateTodo(todo);
         }}
         >{todo.completed ? "Undo" : "Complete"} </button>


         <button onClick={function () {
            deleteTodo(todo.id);
         }}
         >Delete</button>
        </li>
    );
})}</ul>
</div>
);
}

export default App;



