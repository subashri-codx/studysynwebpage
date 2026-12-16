

// ===================================
// STUDYSYN - COMPLETE SCRIPT
// ===================================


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
let tasks = [];

try {
    tasks = JSON.parse(localStorage.getItem("studysynTasks")) || [];
} catch (error) {
    console.error("Could not load saved tasks:", error);
    tasks = [];
}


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

if (dateElement) {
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
}


// ===================================
// 3. UPDATE DASHBOARD STATISTICS
// ===================================

function updateStatistics() {

    const completedCount = tasks.filter(
        task => task.completed
    ).length;

    const totalTasksElement = document.getElementById("totalTasks");
    const completedTasksElement = document.getElementById("completedTasks");
    const studyHoursElement = document.getElementById("studyHours");
    const activeSubjectsElement = document.getElementById("activeSubjects");

    if (totalTasksElement) {
        totalTasksElement.textContent = tasks.length;
    }

    if (completedTasksElement) {
        completedTasksElement.textContent = completedCount;
    }

    if (studyHoursElement) {
        studyHoursElement.textContent = totalStudyHours + "h";
    }

    if (activeSubjectsElement) {
        activeSubjectsElement.textContent = subjects.length;
    }


    // Calculate today's completion percentage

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


    const percentageElement =
        document.getElementById("progressPercentage");

    const progressCircle =
        document.getElementById("progressCircle");

    const progressMessage =
        document.getElementById("progressMessage");


    if (percentageElement) {
        percentageElement.textContent = percentage + "%";
    }

    if (progressCircle) {
        progressCircle.style.background = `conic-gradient(
            #78977B ${percentage * 3.6}deg,
            #E8F0E7 ${percentage * 3.6}deg
        )`;
    }


    let message = "Let's get started!";

    if (percentage === 100 && todayTasks.length > 0) {
        message = "Amazing! All tasks completed.";
    } else if (percentage >= 50) {
        message = "Great work! Keep going.";
    } else if (percentage > 0) {
        message = "Good start! Keep it up.";
    }

    if (progressMessage) {
        progressMessage.textContent = message;
    }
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

    if (!taskContainer) return;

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


        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = task.completed;
        checkbox.setAttribute("aria-label", "Complete " + task.title);


        const taskInfo = document.createElement("div");
        taskInfo.className = "task-info";

        const heading = document.createElement("h4");
        heading.textContent = task.title;

        const subjectText = document.createElement("p");
        subjectText.textContent = task.subject;

        taskInfo.append(heading, subjectText);


        checkbox.addEventListener("change", function() {

            task.completed = checkbox.checked;

            saveTasks();

            displayTodayTasks();
            displayAllTasks();
            displayDeadlines();
            updateStatistics();

        });


        taskElement.append(checkbox, taskInfo);

        taskContainer.appendChild(taskElement);

    });

}


// ===================================
// 5. UPCOMING DEADLINES
// ===================================

function displayDeadlines() {

    const container =
        document.getElementById("deadlineList");

    if (!container) return;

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

        const details = document.createElement("div");

        const heading = document.createElement("h4");
        heading.textContent = task.title;

        const subjectText = document.createElement("p");
        subjectText.textContent = task.subject;

        details.append(heading, subjectText);


        const dateTag = document.createElement("span");
        dateTag.className = "deadline-tag";
        dateTag.textContent = formattedDate;


        item.append(details, dateTag);

        container.appendChild(item);

    });

}


// ===================================
// 6. WEEKLY STUDY ACTIVITY
// ===================================

function displayWeeklyChart() {

    const container =
        document.getElementById("weeklyChart");

    if (!container) return;

    container.innerHTML = "";


    const days = [
        "Mon", "Tue", "Wed", "Thu",
        "Fri", "Sat", "Sun"
    ];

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
// 7. SIDEBAR NAVIGATION
// ===================================

const navLinks = document.querySelectorAll("[data-page]");


function showPage(pageName) {

    const selectedPage = document.getElementById(pageName);

    if (!selectedPage) {
        console.error("Page not found:", pageName);
        return;
    }


    // Hide all pages

    document.querySelectorAll(".page").forEach(function(page) {
        page.classList.remove("active");
    });


    // Show selected page

    selectedPage.classList.add("active");


    // Update sidebar highlight

    document.querySelectorAll(".nav-link").forEach(function(item) {
        item.classList.remove("active");
    });


    const matchingNav = document.querySelector(
        `.nav-link[data-page="${pageName}"]`
    );


    if (matchingNav) {
        matchingNav.classList.add("active");
    }


    // Update topbar heading

    const pageHeading = document.querySelector(".topbar h1");

    if (pageHeading) {
        pageHeading.textContent = matchingNav
            ? matchingNav.textContent.trim()
            : pageName;
    }

}


navLinks.forEach(function(link) {

    link.addEventListener("click", function(event) {

        event.preventDefault();

        const pageName = link.dataset.page;

        showPage(pageName);

    });

});


// ===================================
// 8. MY TASKS - ADD, DISPLAY, EDIT
// AND DELETE
// ===================================

const taskForm = document.getElementById("taskForm");

const taskList = document.getElementById("taskList");


// DISPLAY ALL TASKS

function displayAllTasks() {

    if (!taskList) return;

    taskList.innerHTML = "";


    if (tasks.length === 0) {

        taskList.innerHTML =
            "<p>No tasks added yet. Start by creating your first task!</p>";

        return;
    }


    tasks.forEach(function(task) {

        const taskItem = document.createElement("div");

        taskItem.className = "task-item";


        // Task title

        const taskTitle = document.createElement("h4");

        taskTitle.textContent = task.title;


        // Subject

        const taskSubject = document.createElement("p");

        taskSubject.textContent = "Subject: " + task.subject;


        // Due date

        const taskDate = document.createElement("p");

        taskDate.textContent = "Due: " + task.date;


        // Completion checkbox

        const completeLabel = document.createElement("label");

        const completeCheckbox = document.createElement("input");

        completeCheckbox.type = "checkbox";

        completeCheckbox.checked = Boolean(task.completed);


        completeCheckbox.addEventListener("change", function() {

            task.completed = completeCheckbox.checked;

            saveTasks();

            displayAllTasks();
            displayTodayTasks();
            displayDeadlines();
            updateStatistics();

        });


        completeLabel.appendChild(completeCheckbox);
        completeLabel.append(" Completed");


        // EDIT BUTTON

        const editButton = document.createElement("button");

        editButton.textContent = "Edit";

        editButton.className = "edit-btn";


        editButton.addEventListener("click", function() {

            if (!taskForm) return;


            // Fill form with existing task details

            document.getElementById("taskTitle").value = task.title;

            document.getElementById("taskSubject").value = task.subject;

            document.getElementById("taskDate").value = task.date;


            // Remember task ID

            taskForm.dataset.editingId = String(task.id);


            // Change button text

            const submitButton = taskForm.querySelector(
                "button[type='submit']"
            );

            if (submitButton) {
                submitButton.textContent = "Update Task";
            }


            // Open My Tasks page

            showPage("tasks");


            document.getElementById("taskTitle").focus();

        });


        // DELETE BUTTON

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";

        deleteButton.className = "delete-btn";


        deleteButton.addEventListener("click", function() {

            const confirmDelete = confirm(
                "Are you sure you want to delete this task?"
            );

            if (!confirmDelete) return;


            const taskIndex = tasks.findIndex(function(item) {
                return item.id === task.id;
            });


            if (taskIndex !== -1) {

                tasks.splice(taskIndex, 1);

                saveTasks();

            }


            displayAllTasks();
            displayTodayTasks();
            displayDeadlines();
            updateStatistics();

        });


        // Completed task styling

        if (task.completed) {
            taskItem.classList.add("completed");
        }


        // Add all elements to task item

        taskItem.append(
            taskTitle,
            taskSubject,
            taskDate,
            completeLabel,
            editButton,
            deleteButton
        );


        taskList.appendChild(taskItem);

    });

}


// ===================================
// 9. ADD OR UPDATE TASK
// ===================================

if (taskForm) {

    taskForm.addEventListener("submit", function(event) {

        event.preventDefault();


        const title =
            document.getElementById("taskTitle").value.trim();

        const subject =
            document.getElementById("taskSubject").value.trim();

        const date =
            document.getElementById("taskDate").value;


        // Validate form

        if (!title || !subject || !date) {

            alert("Please fill in all task details.");

            return;
        }


        const editingId = taskForm.dataset.editingId;


        // UPDATE EXISTING TASK

        if (editingId) {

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


        // Save updated task list

        saveTasks();


        // Reset form button text

        const submitButton = taskForm.querySelector(
            "button[type='submit']"
        );

        if (submitButton) {
            submitButton.textContent = "Add Task";
        }


        // Refresh dashboard and task list

        displayAllTasks();

        displayTodayTasks();

        displayDeadlines();

        updateStatistics();


        // Clear form

        taskForm.reset();


        alert(
            editingId
                ? "Your task has been updated successfully!"
                : "Your task has been added successfully!"
        );

    });

}


// ===================================
// 10. INITIALIZE STUDYSYN
// ===================================

function initializeDashboard() {

    updateStatistics();

    displayTodayTasks();

    displayDeadlines();

    displayWeeklyChart();

    displayAllTasks();

}


// START APPLICATION

initializeDashboard();
