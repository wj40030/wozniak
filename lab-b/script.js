class Todo {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.tasks = [
            { text: "Umyć samochód", deadline: "2025-10-20T16:00" },
            { text: "Wysłać raport do szefa", deadline: "2025-10-21T09:00" },
            { text: "Zarezerwować wizytę u dentysty", deadline: "" }
        ];
        this.searchQuery = "";

        this.init();
    }

    init() {
        // Obsługa przycisku dodawania
        document.getElementById("addTaskBtn").addEventListener("click", () => this.handleAdd());

        // Obsługa wyszukiwania
        document.getElementById("search").addEventListener("input", (e) => {
            this.searchQuery = e.target.value.toLowerCase();
            this.draw();
        });

        this.draw();
    }

    validateTask(text, deadline) {
        if (text.length < 3) return "Zadanie musi mieć co najmniej 3 znaki.";
        if (text.length > 255) return "Zadanie nie może mieć więcej niż 255 znaków.";
        if (deadline) {
            const deadlineDate = new Date(deadline);
            if (deadlineDate <= new Date()) return "Termin musi być w przyszłości.";
        }
        return null;
    }

    handleAdd() {
        const text = document.getElementById("taskInput").value.trim();
        const deadline = document.getElementById("deadlineInput").value;
        const errorDiv = document.getElementById("error");

        const error = this.validateTask(text, deadline);
        if (error) {
            errorDiv.textContent = error;
            return;
        }

        errorDiv.textContent = "";
        this.tasks.push({ text, deadline });
        this.draw();

        document.getElementById("taskInput").value = "";
        document.getElementById("deadlineInput").value = "";
    }

    handleRemove(index) {
        this.tasks.splice(index, 1);
        this.draw();
    }

    handleEdit(index) {
        const current = this.tasks[index];
        const newText = prompt("Edytuj treść zadania:", current.text);
        if (newText === null) return;

        const trimmed = newText.trim();
        const error = this.validateTask(trimmed, current.deadline);
        if (error) {
            alert(error);
            return;
        }

        this.tasks[index].text = trimmed;
        this.draw();
    }

    draw() {
        this.container.innerHTML = ""; // Wyczyść całą zawartość

        const ul = document.createElement("ul");
        ul.id = "taskList";
        ul.style.listStyle = "none";
        ul.style.padding = "0";

        this.tasks.forEach((task, index) => {
            if (this.searchQuery && !task.text.toLowerCase().includes(this.searchQuery)) return;

            const li = document.createElement("li");
            li.className = "task-item";
            li.style.marginBottom = "10px";
            li.style.border = "1px solid #ccc";
            li.style.padding = "10px";
            li.style.borderRadius = "4px";
            li.style.display = "flex";
            li.style.justifyContent = "space-between";
            li.style.alignItems = "center";

            const contentDiv = document.createElement("div");
            contentDiv.className = "task-content";
            contentDiv.innerHTML = `<strong>${task.text}</strong>` +
                (task.deadline ? `<div class="task-deadline">Termin: ${new Date(task.deadline).toLocaleString()}</div>` : "");

            const buttonsDiv = document.createElement("div");
            buttonsDiv.classList.add("task-menu");

            const editBtn = document.createElement("button");
            editBtn.textContent = "Edytuj";
            editBtn.classList.add("edit-btn");
            editBtn.onclick = () => this.handleEdit(index);

            const removeBtn = document.createElement("button");
            removeBtn.textContent = "Usuń";
            removeBtn.classList.add("remove-btn");
            removeBtn.onclick = () => this.handleRemove(index);

            buttonsDiv.appendChild(editBtn);
            buttonsDiv.appendChild(removeBtn);

            li.appendChild(contentDiv);
            li.appendChild(buttonsDiv);
            ul.appendChild(li);
        });

        this.container.appendChild(ul);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    window.todoApp = new Todo("taskListContainer");
});
