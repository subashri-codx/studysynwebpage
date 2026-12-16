
// ===================================
// 1. SAMPLE STUDY DATA
// ===================================

function getDateOffset(days) {
    const date = new Date();
    date.setDate(date.getDate() + days);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


   // LOAD TASKS FROM LOCAL STORAGE
let tasks = JSON.parse(localStorage.getItem("studysynTasks")) || [];

// SAVE TASKS TO LOCAL STORAGE
function saveTasks() {

    localStorage.setItem(
        "studysynTasks",
        JSON.stringify(tasks)
    );

}


let subjects = [
    "Web Development",
    "Data Structures",
    "Python",
    "Operating Systems",
    "Digital Electronics"
];

let totalStudyHours = 3.5;

let weeklyHours = [
    1.5, 2, 3, 1, 2.5, 3.5, 2
];


// ===================================
// 2. DISPLAY CURRENT DATE
// ===================================

const dateElement = document.getElementById("currentDate");

const today = new Date();

dateElement.textContent = today.toLocaleDateString(
    "en-IN",
    {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    }
);


// ===================================
// 3. UPDATE STATISTICS
// ===================================

function updateStatistics() {

    const completedCount = tasks.filter(
        task => task.completed
    ).length;

    document.getElementById("totalTasks")
        .textContent = tasks.length;

    document.getElementById("completedTasks")
        .textContent = completedCount;

    document.getElementById("studyHours")
        .textContent = totalStudyHours + "h";

    document.getElementById("activeSubjects")
        .textContent = subjects.length;

    // Calculate daily completion percentage

    const todayTasks = tasks.filter(
        task => task.date === getDateOffset(0)
    );

    const todayCompleted = todayTasks.filter(
        task => task.completed
    ).length;

    const percentage = todayTasks.length === 0
        ? 0
        : Math.round(
            (todayCompleted / todayTasks.length) * 100
        );

    document.getElementById("progressPercentage")
        .textContent = percentage + "%";

    document.getElementById("progressCircle")
        .style.background = `conic-gradient(
            #78977B ${percentage * 3.6}deg,
            #E8F0E7 ${percentage * 3.6}deg
        )`;

    let message = "Let's get started!";

    if (percentage === 100 && todayTasks.length > 0) {
        message = "Amazing! All tasks completed.";
    } else if (percentage >= 50) {
        message = "Great work! Keep going.";
    } else if (percentage > 0) {
        message = "Good start! Keep it up.";
    }

    document.getElementById("progressMessage")
        .textContent = message;
}


// ===================================
// 4. DISPLAY TODAY'S TASKS
// ===================================

function displayTodayTasks() {

    const todayTasks = tasks.filter(
        task => task.date === getDateOffset(0)
    );

    const taskContainer =
        document.getElementById("todayTaskList");

    taskContainer.innerHTML = "";

    if (todayTasks.length === 0) {
        taskContainer.innerHTML =
            '<p class="task-empty">No tasks planned for today.</p>';
        return;
    }

    todayTasks.forEach(function(task) {

        const taskElement = document.createElement("div");

        taskElement.className = "task-item";

        if (task.completed) {
            taskElement.classList.add("done");
        }

        taskElement.innerHTML = `
            <input type="checkbox"
                   ${task.completed ? "checked" : ""}
                   aria-label="Complete ${task.title}">

            <div class="task-info">
                <h4></h4>
                <p></p>
            </div>
        `;

        taskElement.querySelector("h4")
            .textContent = task.title;

        taskElement.querySelector("p")
            .textContent = task.subject;

        taskElement.querySelector("input")
            .addEventListener("change", function() {

                task.completed = this.checked;

                displayTodayTasks();
                updateStatistics();

            });

        taskContainer.appendChild(taskElement);

    });

}


// ===================================
// 5. UPCOMING DEADLINES
// ===================================

function displayDeadlines() {

    const container =
        document.getElementById("deadlineList");

    container.innerHTML = "";

    const upcomingTasks = tasks
        .filter(task =>
            !task.completed &&
            task.date >= getDateOffset(0)
        )
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 4);

    if (upcomingTasks.length === 0) {
        container.innerHTML =
            '<p class="task-empty">No upcoming deadlines.</p>';
        return;
    }

    upcomingTasks.forEach(function(task) {

        const date = new Date(task.date + "T00:00:00");

        const formattedDate = date.toLocaleDateString(
            "en-IN",
            {
                day: "numeric",
                month: "short"
            }
        );

        const item = document.createElement("div");

        item.className = "deadline-item";

        item.innerHTML = `
            <div>
                <h4></h4>
                <p></p>
            </div>
            <span class="deadline-tag"></span>
        `;

        item.querySelector("h4").textContent = task.title;
        item.querySelector("p").textContent = task.subject;
        item.querySelector(".deadline-tag").textContent =
            formattedDate;

        container.appendChild(item);

    });

}


// ===================================
// 6. WEEKLY STUDY ACTIVITY
// ===================================

function displayWeeklyChart() {

    const container =
        document.getElementById("weeklyChart");

    container.innerHTML = "";

    const days = ["Mon", "Tue", "Wed", "Thu",
                  "Fri", "Sat", "Sun"];

    const maxHours = Math.max(4, ...weeklyHours);

    weeklyHours.forEach(function(hours, index) {

        const column = document.createElement("div");

        column.className = "chart-column";

        const bar = document.createElement("div");

        bar.className = "chart-bar";

        if (index === (new Date().getDay() + 6) % 7) {
            bar.classList.add("today");
        }

        bar.style.height =
            (hours / maxHours * 100) + "%";

        bar.title = hours + " study hours";

        const label = document.createElement("span");

        label.textContent = days[index];

        column.appendChild(bar);
        column.appendChild(label);

        container.appendChild(column);

    });

}


// ===================================
// 7. NAVIGATION
// ===================================

// SELECT ALL PAGE LINKS
const navLinks = document.querySelectorAll("[data-page]");

// SELECT ALL PAGE SECTIONS
const pages = document.querySelectorAll(".page");

// HANDLE PAGE NAVIGATION
navLinks.forEach(function(link) {

    link.addEventListener("click", function(event) {

        event.preventDefault();

        const pageName = link.dataset.page;

        // Find the selected page
        const selectedPage = document.getElementById(pageName);

        if (!selectedPage) {
            console.error("Page not found:", pageName);
            return;
        }

        // Hide all pages
        pages.forEach(function(page) {
            page.classList.remove("active");
        });

        // Show selected page
        selectedPage.classList.add("active");

        // Remove active highlight from all sidebar links
        document.querySelectorAll(".nav-link").forEach(function(item) {
            item.classList.remove("active");
        });

        // Highlight the matching sidebar link
        const matchingNav = document.querySelector(
            `.nav-link[data-page="${pageName}"]`
        );

        if (matchingNav) {
            matchingNav.classList.add("active");
        }

        // Update page heading
        const pageHeading = document.querySelector(".topbar h1");

        if (pageHeading) {
            pageHeading.textContent = matchingNav
                ? matchingNav.textContent.trim()
                : pageName;
        }

    });

});



// ===================================
// 8. INITIALIZE DASHBOARD
// ===================================

function initializeDashboard() {

    updateStatistics();

    displayTodayTasks();

    displayDeadlines();

    displayWeeklyChart();

}

initializeDashboard();


// ===================================
// MY TASKS - ADD, DISPLAY AND MANAGE
// ===================================

// Get the task form
const taskForm = document.getElementById("taskForm");

// Get the task list container
const taskList = document.getElementById("taskList");

// Display all tasks
function displayAllTasks() {

    taskList.innerHTML = "";

    if (tasks.length === 0) {
        taskList.innerHTML =
            "<p>No tasks added yet. Start by creating your first task!</p>";
        return;
    }

    tasks.forEach(function(task) {

        const taskItem = document.createElement("div");
        taskItem.className = "task-item";

        const taskTitle = document.createElement("h4");
        taskTitle.textContent = task.title;

        const taskSubject = document.createElement("p");
        taskSubject.textContent = "Subject: " + task.subject;

        const taskDate = document.createElement("p");
        taskDate.textContent = "Due: " + task.date;

        const completeLabel = document.createElement("label");

        const completeCheckbox = document.createElement("input");
        completeCheckbox.type = "checkbox";
        completeCheckbox.checked = task.completed;

        completeCheckbox.addEventListener("change", function() {

            task.completed = completeCheckbox.checked;
            saveTasks();

            displayAllTasks();
            updateStatistics();
            displayTodayTasks();

        });

        completeLabel.appendChild(completeCheckbox);
        completeLabel.append(" Completed");

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";

        deleteButton.addEventListener("click", function() {

// CREATE EDIT BUTTON
const editButton = document.createElement("button");

editButton.textContent = "Edit";
editButton.className = "edit-btn";

editButton.addEventListener("click", function() {

    // Put existing task details into the form
    document.getElementById("taskTitle").value = task.title;
    document.getElementById("taskSubject").value = task.subject;
    document.getElementById("taskDate").value = task.date;

    // Remember which task is being edited
    document.getElementById("taskForm").dataset.editingId = task.id;

    // Change button text
    document.querySelector("#taskForm button[type='submit']")
        .textContent = "Update Task";

    // Navigate to My Tasks page
    document.getElementById("tasks").classList.add("active");

    document.querySelectorAll(".page").forEach(function(page) {
        if (page.id !== "tasks") {
            page.classList.remove("active");
        }
    });

    document.getElementById("taskTitle").focus();

});


            const taskIndex = tasks.findIndex(function(item) {
                return item.id === task.id;
            });

           if (taskIndex !== -1) {
    tasks.splice(taskIndex, 1);
    saveTasks();
}

            displayAllTasks();
            updateStatistics();
            displayTodayTasks();

        });

        if (task.completed) {
            taskItem.classList.add("completed");
        }

        taskItem.append(
            taskTitle,
            taskSubject,
            taskDate,
            completeLabel,
            deleteButton
        );

        taskList.appendChild(taskItem);

    });
}


// Handle Add Task form submission
taskForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const title = document.getElementById("taskTitle").value.trim();
    const subject = document.getElementById("taskSubject").value.trim();
    const date = document.getElementById("taskDate").value;

    if (!title || !subject || !date) {
        alert("Please fill in all task details.");
        return;
    }

   
// CHECK WHETHER USER IS EDITING OR ADDING
const editingId = taskForm.dataset.editingId;

if (editingId) {

    // UPDATE EXISTING TASK
    const taskToUpdate = tasks.find(function(task) {
        return String(task.id) === editingId;
    });

    if (taskToUpdate) {
        taskToUpdate.title = title;
        taskToUpdate.subject = subject;
        taskToUpdate.date = date;
    }

    delete taskForm.dataset.editingId;

} else {

    // CREATE NEW TASK
    const newTask = {
        id: Date.now(),
        title: title,
        subject: subject,
        date: date,
        completed: false
    };

    tasks.push(newTask);

}

saveTasks();

// Reset button text
document.querySelector("#taskForm button[type='submit']")
    .textContent = "Add Task";


    displayAllTasks();
    updateStatistics();
    displayTodayTasks();

    taskForm.reset();

    alert("Your task has been added successfully!");

});


// Display existing tasks when the page loads
displayAllTasks();
