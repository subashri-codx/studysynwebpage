/* =========================================
   STUDYSYN - MAIN JAVASCRIPT
   Supabase database and authentication
========================================= */

"use strict";

const $ = (id) => document.getElementById(id);

const state = {
    user: null,
    tasks: [],
    subjects: [],
    sessions: [],
    exams: [],
    goals: [],
    focusSessions: [],

    editing: {
        task: null,
        subject: null,
        schedule: null,
        exam: null,
        goal: null
    },

    timer: {
        duration: 25 * 60,
        remaining: 25 * 60,
        interval: null,
        mode: "Focus",
        running: false
    }
};

const TABLES = {
    tasks: "tasks",
    subjects: "subjects",
    sessions: "study_sessions",
    exams: "exams",
    goals: "goals",
    focusSessions: "focus_sessions"
};


/* =========================================
   GENERAL HELPERS
========================================= */

function notify(message, isError = false) {
    const el = $("appMessage");

    if (!el) return;

    el.textContent = message;
    el.style.color = isError ? "#b94e4e" : "";

    window.clearTimeout(notify.timeout);

    notify.timeout = window.setTimeout(() => {
        el.textContent = "";
    }, 4500);
}

function authMessage(message, isError = false) {
    $("authMessage").textContent = message;
    $("authMessage").style.color = isError ? "#b94e4e" : "";
}

function escapeText(value) {
    return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[ch]);
}

function todayISO() {
    const d = new Date();

    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatDate(value) {
    if (!value) return "No date";

    return new Date(`${value}T00:00:00`).toLocaleDateString(
        "en-IN",
        {
            day: "numeric",
            month: "short",
            year: "numeric"
        }
    );
}


/* =========================================
   PAGE NAVIGATION
========================================= */

function setPage(pageName) {
    const page = $(pageName);

    if (!page) return;

    document.querySelectorAll(".page").forEach(p => {
        p.classList.toggle("active", p === page);
    });

    document.querySelectorAll(".nav-link").forEach(a => {
        a.classList.toggle("active", a.dataset.page === pageName);
    });

    $("topbarTitle").textContent =
        document.querySelector(
            `.nav-link[data-page="${pageName}"]`
        )?.textContent.trim() || pageName;

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

document.addEventListener("click", (event) => {
    const link = event.target.closest("[data-page]");

    if (link) {
        event.preventDefault();
        setPage(link.dataset.page);
    }
});


/* =========================================
   LOGIN AND SIGNUP
========================================= */

function showAuth(isSignup = false) {

    $("authScreen").hidden = false;
    $("app").hidden = true;

    $("authTitle").textContent =
        isSignup ? "Create your account" : "Welcome back";

    $("authDescription").textContent =
        isSignup
            ? "Create an account to save your own study planner."
            : "Sign in to continue to your planner.";

    $("nameGroup").hidden = !isSignup;
    $("authName").required = isSignup;

    $("authPassword").autocomplete =
        isSignup ? "new-password" : "current-password";

    $("authSubmit").textContent =
        isSignup ? "Create account" : "Sign in";

    $("authSwitchText").textContent =
        isSignup ? "Already have an account?" : "New to StudySyn?";

    $("authSwitch").textContent =
        isSignup ? "Sign in" : "Create an account";

    $("authForm").dataset.mode =
        isSignup ? "signup" : "login";

    authMessage("");
}

$("authSwitch").addEventListener("click", () => {
    showAuth($("authForm").dataset.mode !== "signup");
});


$("authForm").addEventListener("submit", async (event) => {

    event.preventDefault();

    if (typeof supabaseClient === "undefined") {
        return authMessage(
            "Supabase is not configured. Check js/supabase.js.",
            true
        );
    }

    const email = $("authEmail").value.trim();
    const password = $("authPassword").value;
    const mode = $("authForm").dataset.mode;

    $("authSubmit").disabled = true;

    try {

        if (mode === "signup") {

            const { data, error } =
                await supabaseClient.auth.signUp({

                    email,
                    password,

                    options: {
                        data: {
                            full_name: $("authName").value.trim()
                        }
                    }
                });

            if (error) throw error;

            if (!data.session) {
                authMessage(
                    "Account created. Check your email to confirm your address, then sign in."
                );
            } else {
                authMessage("Account created successfully.");
            }

        } else {

            const { error } =
                await supabaseClient.auth.signInWithPassword({
                    email,
                    password
                });

            if (error) throw error;
        }

    } catch (error) {

        authMessage(
            error.message || "Authentication failed.",
            true
        );

    } finally {

        $("authSubmit").disabled = false;
    }
});


$("signOutButton").addEventListener("click", async () => {

    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        notify(error.message, true);
    }
});


/* =========================================
   SUPABASE DATABASE FUNCTIONS
========================================= */

async function dbSelect(table, orderColumn = "created_at") {

    const { data, error } =
        await supabaseClient
            .from(table)
            .select("*")
            .order(orderColumn, { ascending: true });

    if (error) throw error;

    return data || [];
}


async function dbInsert(table, values) {

    const { data, error } =
        await supabaseClient
            .from(table)
            .insert(values)
            .select()
            .single();

    if (error) throw error;

    return data;
}


async function dbUpdate(table, id, values) {

    const { data, error } =
        await supabaseClient
            .from(table)
            .update(values)
            .eq("id", id)
            .select()
            .single();

    if (error) throw error;

    return data;
}


async function dbDelete(table, id) {

    const { error } =
        await supabaseClient
            .from(table)
            .delete()
            .eq("id", id);

    if (error) throw error;
}


async function withError(action, successMessage) {

    try {

        await action();

        if (successMessage) {
            notify(successMessage);
        }

    } catch (error) {

        console.error(error);

        notify(
            error.message || "Something went wrong.",
            true
        );
    }
}


/* =========================================
   LOAD USER DATA FROM SUPABASE
========================================= */

async function loadAllData() {

    const [
        tasks,
        subjects,
        sessions,
        exams,
        goals,
        focusSessions
    ] = await Promise.all([

        dbSelect(TABLES.tasks, "due_date"),
        dbSelect(TABLES.subjects, "created_at"),
        dbSelect(TABLES.sessions, "session_date"),
        dbSelect(TABLES.exams, "exam_date"),
        dbSelect(TABLES.goals, "created_at"),
        dbSelect(TABLES.focusSessions, "completed_at")

    ]);

    state.tasks = tasks.map(t => ({
        ...t,
        date: t.due_date
    }));

    state.subjects = subjects;

    state.sessions = sessions.map(s => ({
        ...s,
        date: s.session_date,
        startTime: s.start_time,
        endTime: s.end_time
    }));

    state.exams = exams;
    state.goals = goals;
    state.focusSessions = focusSessions;

    renderAll();
}


/* =========================================
   RENDER ALL FEATURES
========================================= */

function renderAll() {

    renderTasks();
    renderTodayTasks();
    renderDeadlines();
    renderSubjects();
    renderSchedule();
    renderExams();
    renderGoals();
    renderFocusHistory();
    renderDashboardStats();
    renderProgress();
    updateSubjectDropdown();
    renderWeeklyChart();
}


/* =========================================
   DASHBOARD STATISTICS
========================================= */

function renderDashboardStats() {

    const completed =
        state.tasks.filter(t => t.completed).length;

    const focusMinutes =
        state.focusSessions.reduce(
            (sum, s) => sum + Number(s.duration_minutes || 0),
            0
        );

    $("totalTasks").textContent = state.tasks.length;
    $("completedTasks").textContent = completed;

    $("studyHours").textContent =
        (focusMinutes / 60).toFixed(1) + "h";

    $("activeSubjects").textContent =
        state.subjects.length;

    const todayTasks = state.tasks.filter(t =>
        (t.due_date || t.date) === todayISO()
    );

    const done =
        todayTasks.filter(t => t.completed).length;

    const pct = todayTasks.length
        ? Math.round(done / todayTasks.length * 100)
        : 0;

    $("progressPercentage").textContent = pct + "%";

    $("progressCircle").style.background =
        `conic-gradient(#78977b ${pct * 3.6}deg, #e8f0e7 ${pct * 3.6}deg)`;

    $("progressMessage").textContent =
        pct === 100 && todayTasks.length
            ? "Amazing! All today's tasks are complete."
            : pct >= 50
                ? "Great work! Keep going."
                : pct
                    ? "Good start! Keep it up."
                    : "Let's get started!";
}


/* =========================================
   TODAY'S TASKS
========================================= */

function renderTodayTasks() {

    const list = $("todayTaskList");

    const items = state.tasks.filter(t =>
        (t.due_date || t.date) === todayISO()
    );

    list.innerHTML = items.length
        ? ""
        : '<p class="muted">No tasks planned for today.</p>';

    items.forEach(task => {

        const row = document.createElement("div");

        row.className =
            "task-item" + (task.completed ? " done" : "");

        row.innerHTML = `
            <div class="item-main">
                <h4>${escapeText(task.title)}</h4>
                <p>${escapeText(task.subject)}</p>
            </div>

            <span class="deadline-tag">
                ${task.completed ? "Done" : "To do"}
            </span>
        `;

        list.appendChild(row);
    });
}


/* =========================================
   UPCOMING DEADLINES
========================================= */

function renderDeadlines() {

    const list = $("deadlineList");

    const items = state.tasks
        .filter(t =>
            !t.completed &&
            (t.due_date || t.date) >= todayISO()
        )
        .sort((a, b) =>
            (a.due_date || a.date).localeCompare(
                b.due_date || b.date
            )
        )
        .slice(0, 5);

    list.innerHTML = items.length
        ? ""
        : '<p class="muted">No upcoming deadlines.</p>';

    items.forEach(task => {

        const row = document.createElement("div");
        row.className = "deadline-item";

        row.innerHTML = `
            <div class="item-main">
                <h4>${escapeText(task.title)}</h4>
                <p>${escapeText(task.subject)}</p>
            </div>

            <span class="deadline-tag">
                ${formatDate(task.due_date || task.date)}
            </span>
        `;

        list.appendChild(row);
    });
}


/* =========================================
   TASK MANAGEMENT
========================================= */

function renderTasks() {

    const list = $("taskList");

    list.innerHTML = state.tasks.length
        ? ""
        : '<p class="muted">No tasks added yet. Create your first task above.</p>';

    state.tasks.forEach(task => {

        const row = document.createElement("div");

        row.className =
            "task-item" + (task.completed ? " completed" : "");

        row.innerHTML = `
            <div class="item-main">
                <h4>${escapeText(task.title)}</h4>
                <p>
                    Subject: ${escapeText(task.subject)}
                    · Due: ${formatDate(task.due_date || task.date)}
                </p>
            </div>

            <div class="item-actions">

                <label>
                    <input type="checkbox"
                           class="task-check"
                           ${task.completed ? "checked" : ""}>
                    Done
                </label>

                <button class="edit-btn" type="button">Edit</button>

                <button class="delete-btn" type="button">Delete</button>

            </div>
        `;

        row.querySelector(".task-check")
            .addEventListener("change", event => {

                withError(async () => {

                    await dbUpdate(
                        TABLES.tasks,
                        task.id,
                        { completed: event.target.checked }
                    );

                    await loadAllData();

                });
            });


        row.querySelector(".edit-btn")
            .addEventListener("click", () => {

                state.editing.task = task.id;

                $("taskTitle").value = task.title;
                $("taskSubject").value = task.subject;
                $("taskDate").value = task.due_date || task.date;

                $("taskFormHeading").textContent = "Edit Task";
                $("taskSubmitButton").textContent = "Update Task";
                $("taskCancelEdit").hidden = false;

                setPage("tasks");
            });


        row.querySelector(".delete-btn")
            .addEventListener("click", () => {

                if (confirm("Delete this task?")) {

                    withError(async () => {

                        await dbDelete(TABLES.tasks, task.id);
                        await loadAllData();

                    }, "Task deleted.");
                }
            });

        list.appendChild(row);
    });
}


function resetTaskForm() {

    state.editing.task = null;

    $("taskForm").reset();

    $("taskFormHeading").textContent = "Add a New Task";
    $("taskSubmitButton").textContent = "Add Task";
    $("taskCancelEdit").hidden = true;
}


$("taskCancelEdit").addEventListener("click", resetTaskForm);


$("taskForm").addEventListener("submit", event => {

    event.preventDefault();

    withError(async () => {

        const values = {
            title: $("taskTitle").value.trim(),
            subject: $("taskSubject").value.trim(),
            due_date: $("taskDate").value,
            completed: false
        };

        if (state.editing.task) {

            delete values.completed;

            await dbUpdate(
                TABLES.tasks,
                state.editing.task,
                values
            );

        } else {

            await dbInsert(TABLES.tasks, values);
        }

        resetTaskForm();

        await loadAllData();

    }, "Task saved.");
});


/* =========================================
   SUBJECT MANAGEMENT
========================================= */

function renderSubjects() {

    const list = $("subjectList");

    list.innerHTML = state.subjects.length
        ? ""
        : '<p class="muted">No subjects added yet.</p>';

    state.subjects.forEach(subject => {

        const card = document.createElement("div");

        card.className = "subject-card";

        const progress = Math.max(
            0,
            Math.min(100, Number(subject.progress) || 0)
        );

        card.innerHTML = `
            <h3>${escapeText(subject.name)}</h3>

            <p>${escapeText(subject.description || "No description added.")}</p>

            <div class="subject-progress-track">
                <div class="subject-progress-fill"
                     style="width:${progress}%"></div>
            </div>

            <p>${progress}% completed</p>

            <div class="item-actions">
                <button class="edit-btn" type="button">Edit</button>
                <button class="delete-btn" type="button">Delete</button>
            </div>
        `;

        card.querySelector(".edit-btn")
            .addEventListener("click", () => {

                state.editing.subject = subject.id;

                $("subjectName").value = subject.name;
                $("subjectDescription").value =
                    subject.description || "";

                $("subjectProgress").value = subject.progress;

                $("subjectFormHeading").textContent = "Edit Subject";
                $("subjectSubmitButton").textContent = "Update Subject";
                $("subjectCancelEdit").hidden = false;

                setPage("subjects");
            });


        card.querySelector(".delete-btn")
            .addEventListener("click", () => {

                if (confirm("Delete this subject? Existing schedule sessions will remain saved.")) {

                    withError(async () => {

                        await dbDelete(TABLES.subjects, subject.id);

                        await loadAllData();

                    }, "Subject deleted.");
                }
            });

        list.appendChild(card);
    });
}


function updateSubjectDropdown() {

    const select = $("scheduleSubject");
    const old = select.value;

    select.innerHTML =
        '<option value="">Choose a subject</option>';

    state.subjects.forEach(subject => {

        const option = document.createElement("option");

        option.value = subject.name;
        option.textContent = subject.name;

        select.appendChild(option);
    });

    if ([...select.options].some(option => option.value === old)) {
        select.value = old;
    }
}


function resetSubjectForm() {

    state.editing.subject = null;

    $("subjectForm").reset();

    $("subjectProgress").value = 0;

    $("subjectFormHeading").textContent = "Add a New Subject";
    $("subjectSubmitButton").textContent = "Add Subject";
    $("subjectCancelEdit").hidden = true;
}


$("subjectCancelEdit").addEventListener(
    "click",
    resetSubjectForm
);


$("subjectForm").addEventListener("submit", event => {

    event.preventDefault();

    withError(async () => {

        const values = {
            name: $("subjectName").value.trim(),
            description: $("subjectDescription").value.trim(),
            progress: Number($("subjectProgress").value)
        };

        if (values.progress < 0 || values.progress > 100) {
            throw new Error("Progress must be between 0 and 100.");
        }

        if (state.editing.subject) {

            await dbUpdate(
                TABLES.subjects,
                state.editing.subject,
                values
            );

        } else {

            await dbInsert(TABLES.subjects, values);
        }

        resetSubjectForm();

        await loadAllData();

    }, "Subject saved.");
});


/* =========================================
   STUDY SCHEDULE
========================================= */

function renderSchedule() {

    const list = $("scheduleList");

    const items = [...state.sessions].sort((a, b) =>
        (a.session_date || a.date).localeCompare(
            b.session_date || b.date
        )
    );

    list.innerHTML = items.length
        ? ""
        : '<p class="muted">No study sessions planned yet.</p>';

    items.forEach(session => {

        const row = document.createElement("div");

        row.className = "schedule-item";

        row.innerHTML = `
            <div class="item-main">

                <h4>${escapeText(session.topic)}</h4>

                <p>
                    ${escapeText(session.subject)}
                    · ${formatDate(session.session_date || session.date)}
                </p>

                <p class="schedule-time">
                    ${escapeText(session.start_time || session.startTime)}
                    –
                    ${escapeText(session.end_time || session.endTime)}
                </p>

            </div>

            <div class="item-actions">
                <button class="edit-btn" type="button">Edit</button>
                <button class="delete-btn" type="button">Delete</button>
            </div>
        `;

        row.querySelector(".edit-btn")
            .addEventListener("click", () => {

                state.editing.schedule = session.id;

                $("scheduleSubject").value = session.subject;
                $("scheduleTopic").value = session.topic;
                $("scheduleDate").value =
                    session.session_date || session.date;

                $("scheduleStart").value =
                    session.start_time || session.startTime;

                $("scheduleEnd").value =
                    session.end_time || session.endTime;

                $("scheduleFormHeading").textContent =
                    "Edit Study Session";

                $("scheduleSubmitButton").textContent =
                    "Update Session";

                $("scheduleCancelEdit").hidden = false;

                setPage("schedule");
            });


        row.querySelector(".delete-btn")
            .addEventListener("click", () => {

                if (confirm("Delete this study session?")) {

                    withError(async () => {

                        await dbDelete(
                            TABLES.sessions,
                            session.id
                        );

                        await loadAllData();

                    }, "Session deleted.");
                }
            });

        list.appendChild(row);
    });
}


function resetScheduleForm() {

    state.editing.schedule = null;

    $("scheduleForm").reset();

    $("scheduleFormHeading").textContent =
        "Add a Study Session";

    $("scheduleSubmitButton").textContent =
        "Add to Schedule";

    $("scheduleCancelEdit").hidden = true;
}


$("scheduleCancelEdit").addEventListener(
    "click",
    resetScheduleForm
);


$("scheduleForm").addEventListener("submit", event => {

    event.preventDefault();

    withError(async () => {

        const values = {
            subject: $("scheduleSubject").value,
            topic: $("scheduleTopic").value.trim(),
            session_date: $("scheduleDate").value,
            start_time: $("scheduleStart").value,
            end_time: $("scheduleEnd").value
        };

        if (values.end_time <= values.start_time) {
            throw new Error("End time must be later than start time.");
        }

        if (state.editing.schedule) {

            await dbUpdate(
                TABLES.sessions,
                state.editing.schedule,
                values
            );

        } else {

            await dbInsert(TABLES.sessions, values);
        }

        resetScheduleForm();

        await loadAllData();

    }, "Study session saved.");
});


/* =========================================
   EXAM COUNTDOWN
========================================= */

function daysUntil(date) {

    const a = new Date(`${todayISO()}T00:00:00`);
    const b = new Date(`${date}T00:00:00`);

    return Math.round((b - a) / 86400000);
}


function renderExams() {

    const list = $("examList");

    const items = [...state.exams].sort((a, b) =>
        a.exam_date.localeCompare(b.exam_date)
    );

    list.innerHTML = items.length
        ? ""
        : '<p class="muted">No exams added yet.</p>';

    items.forEach(exam => {

        const days = daysUntil(exam.exam_date);

        const label =
            days < 0
                ? `Passed ${Math.abs(days)} days ago`
                : days === 0
                    ? "Today"
                    : `${days} days left`;

        const card = document.createElement("div");

        card.className = "exam-card";

        card.innerHTML = `
            <h3>${escapeText(exam.exam_name)}</h3>

            <p>
                ${escapeText(exam.subject)}
                · ${formatDate(exam.exam_date)}
            </p>

            <p>${escapeText(exam.notes || "")}</p>

            <span class="days-left">${label}</span>

            <div class="item-actions" style="margin-top:12px">
                <button class="edit-btn" type="button">Edit</button>
                <button class="delete-btn" type="button">Delete</button>
            </div>
        `;

        card.querySelector(".edit-btn")
            .addEventListener("click", () => {

                state.editing.exam = exam.id;

                $("examName").value = exam.exam_name;
                $("examSubject").value = exam.subject;
                $("examDate").value = exam.exam_date;
                $("examNotes").value = exam.notes || "";

                $("examFormHeading").textContent = "Edit Exam";
                $("examSubmitButton").textContent = "Update Exam";
                $("examCancelEdit").hidden = false;

                setPage("exams");
            });


        card.querySelector(".delete-btn")
            .addEventListener("click", () => {

                if (confirm("Delete this exam?")) {

                    withError(async () => {

                        await dbDelete(TABLES.exams, exam.id);

                        await loadAllData();

                    }, "Exam deleted.");
                }
            });

        list.appendChild(card);
    });
}


function resetExamForm() {

    state.editing.exam = null;

    $("examForm").reset();

    $("examFormHeading").textContent = "Add an Exam";
    $("examSubmitButton").textContent = "Add Exam";
    $("examCancelEdit").hidden = true;
}


$("examCancelEdit").addEventListener("click", resetExamForm);


$("examForm").addEventListener("submit", event => {

    event.preventDefault();

    withError(async () => {

        const values = {
            exam_name: $("examName").value.trim(),
            subject: $("examSubject").value.trim(),
            exam_date: $("examDate").value,
            notes: $("examNotes").value.trim()
        };

        if (state.editing.exam) {

            await dbUpdate(
                TABLES.exams,
                state.editing.exam,
                values
            );

        } else {

            await dbInsert(TABLES.exams, values);
        }

        resetExamForm();

        await loadAllData();

    }, "Exam saved.");
});


/* =========================================
   MY GOALS
========================================= */

function renderGoals() {

    const list = $("goalList");

    list.innerHTML = state.goals.length
        ? ""
        : '<p class="muted">No goals yet. Add a goal to get started.</p>';

    state.goals.forEach(goal => {

        const row = document.createElement("div");

        row.className =
            "goal-item" + (goal.completed ? " is-complete" : "");

        row.innerHTML = `
            <input class="goal-check"
                   type="checkbox"
                   ${goal.completed ? "checked" : ""}
                   aria-label="Mark goal complete">

            <div class="item-main">
                <h4>${escapeText(goal.title)}</h4>

                <p>
                    ${escapeText(goal.description || "")}
                    ${
                        goal.target_date
                            ? " · Target: " + formatDate(goal.target_date)
                            : ""
                    }
                </p>
            </div>

            <div class="item-actions">
                <button class="edit-btn" type="button">Edit</button>
                <button class="delete-btn" type="button">Delete</button>
            </div>
        `;

        row.querySelector(".goal-check")
            .addEventListener("change", event => {

                withError(async () => {

                    await dbUpdate(
                        TABLES.goals,
                        goal.id,
                        { completed: event.target.checked }
                    );

                    await loadAllData();

                }, "Goal updated.");
            });


        row.querySelector(".edit-btn")
            .addEventListener("click", () => {

                state.editing.goal = goal.id;

                $("goalTitle").value = goal.title;
                $("goalDescription").value =
                    goal.description || "";

                $("goalDate").value =
                    goal.target_date || "";

                $("goalFormHeading").textContent = "Edit Goal";
                $("goalSubmitButton").textContent = "Update Goal";
                $("goalCancelEdit").hidden = false;

                setPage("goals");
            });


        row.querySelector(".delete-btn")
            .addEventListener("click", () => {

                if (confirm("Delete this goal?")) {

                    withError(async () => {

                        await dbDelete(TABLES.goals, goal.id);

                        await loadAllData();

                    }, "Goal deleted.");
                }
            });

        list.appendChild(row);
    });
}


function resetGoalForm() {

    state.editing.goal = null;

    $("goalForm").reset();

    $("goalFormHeading").textContent = "Create a Goal";
    $("goalSubmitButton").textContent = "Add Goal";
    $("goalCancelEdit").hidden = true;
}


$("goalCancelEdit").addEventListener("click", resetGoalForm);


$("goalForm").addEventListener("submit", event => {

    event.preventDefault();

    withError(async () => {

        const values = {
            title: $("goalTitle").value.trim(),
            description: $("goalDescription").value.trim(),
            target_date: $("goalDate").value || null,
            completed: false
        };

        if (state.editing.goal) {

            delete values.completed;

            await dbUpdate(
                TABLES.goals,
                state.editing.goal,
                values
            );

        } else {

            await dbInsert(TABLES.goals, values);
        }

        resetGoalForm();

        await loadAllData();

    }, "Goal saved.");
});


/* =========================================
   FOCUS ROOM - POMODORO TIMER
========================================= */

function updateTimerDisplay() {

    const minutes =
        Math.floor(state.timer.remaining / 60);

    const seconds =
        state.timer.remaining % 60;

    $("timerDisplay").textContent =
        `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}


function stopTimer() {

    if (state.timer.interval) {
        clearInterval(state.timer.interval);
    }

    state.timer.interval = null;
    state.timer.running = false;

    $("timerStart").textContent = "Start";
}


function selectTimerMode(button) {

    stopTimer();

    state.timer.mode = button.dataset.mode;

    state.timer.duration =
        Number(button.dataset.minutes) * 60;

    state.timer.remaining = state.timer.duration;

    document.querySelectorAll(".mode-btn").forEach(b => {
        b.classList.toggle("active", b === button);
    });

    $("timerModeLabel").textContent =
        state.timer.mode.toUpperCase() + " SESSION";

    updateTimerDisplay();
}


document.querySelectorAll(".mode-btn").forEach(button => {

    button.addEventListener("click", () => {
        selectTimerMode(button);
    });

});


$("timerStart").addEventListener("click", () => {

    if (state.timer.running) {
        stopTimer();
        return;
    }

    state.timer.running = true;

    $("timerStart").textContent = "Pause";

    state.timer.interval = setInterval(async () => {

        state.timer.remaining--;

        updateTimerDisplay();

        if (state.timer.remaining <= 0) {

            stopTimer();

            if (state.timer.mode === "Focus") {

                await withError(async () => {

                    await dbInsert(
                        TABLES.focusSessions,
                        {
                            duration_minutes: Math.round(
                                state.timer.duration / 60
                            ),

                            session_type: "Focus",

                            subject:
                                $("focusSubject").value.trim() || null,

                            completed_at: new Date().toISOString()
                        }
                    );

                    await loadAllData();

                }, "Focus session saved.");
            }

            alert(`${state.timer.mode} session completed.`);

            state.timer.remaining = state.timer.duration;

            updateTimerDisplay();
        }

    }, 1000);
});


$("timerReset").addEventListener("click", () => {

    stopTimer();

    state.timer.remaining = state.timer.duration;

    updateTimerDisplay();
});


/* =========================================
   FOCUS HISTORY
========================================= */

function renderFocusHistory() {

    const list = $("focusHistory");

    const items = [...state.focusSessions]
        .sort((a, b) =>
            new Date(b.completed_at) - new Date(a.completed_at)
        )
        .slice(0, 10);

    list.innerHTML = items.length
        ? ""
        : '<p class="muted">No completed focus sessions yet.</p>';

    items.forEach(session => {

        const row = document.createElement("div");

        row.className = "history-item";

        row.innerHTML = `
            <div class="item-main">
                <h4>
                    ${escapeText(
                        session.subject ||
                        session.session_type ||
                        "Focus session"
                    )}
                </h4>

                <p>
                    ${new Date(session.completed_at).toLocaleString("en-IN")}
                </p>
            </div>

            <span class="deadline-tag">
                ${Number(session.duration_minutes)} min
            </span>
        `;

        list.appendChild(row);
    });
}


/* =========================================
   WEEKLY FOCUS CHART
========================================= */

function renderWeeklyChart() {

    const box = $("weeklyChart");

    if (!box) return;

    const days = [
        "Mon", "Tue", "Wed", "Thu",
        "Fri", "Sat", "Sun"
    ];

    const now = new Date();

    const monday = new Date(now);

    monday.setDate(
        now.getDate() - ((now.getDay() + 6) % 7)
    );

    monday.setHours(0, 0, 0, 0);

    const totals = days.map((day, index) => {

        const date = new Date(monday);

        date.setDate(monday.getDate() + index);

        return state.focusSessions
            .filter(session => {

                const sessionDate =
                    new Date(session.completed_at);

                return sessionDate.toDateString() ===
                    date.toDateString();

            })
            .reduce((sum, session) => {

                return sum +
                    Number(session.duration_minutes || 0) / 60;

            }, 0);
    });

    const max = Math.max(1, ...totals);

    box.innerHTML = "";

    totals.forEach((hours, index) => {

        const column = document.createElement("div");

        column.className = "chart-column";

        const bar = document.createElement("div");

        bar.className =
            "chart-bar" +
            (
                index === (now.getDay() + 6) % 7
                    ? " today"
                    : ""
            );

        bar.style.height =
            `${Math.max(3, hours / max * 100)}%`;

        bar.title = `${hours.toFixed(1)} hours`;

        const label = document.createElement("span");

        label.textContent = days[index];

        column.append(bar, label);

        box.appendChild(column);
    });
}


/* =========================================
   PROGRESS TRACKER
========================================= */

function renderProgress() {

    const completed =
        state.tasks.filter(t => t.completed).length;

    const rate = state.tasks.length
        ? Math.round(completed / state.tasks.length * 100)
        : 0;

    const minutes = state.focusSessions.reduce(
        (sum, session) =>
            sum + Number(session.duration_minutes || 0),
        0
    );

    $("progressTaskRate").textContent = rate + "%";

    $("progressFocusHours").textContent =
        (minutes / 60).toFixed(1) + "h";

    $("progressSessionCount").textContent =
        state.focusSessions.length;

    $("progressGoalCount").textContent =
        state.goals.filter(goal => goal.completed).length;

    const box = $("subjectProgressList");

    box.innerHTML = state.subjects.length
        ? ""
        : '<p class="muted">Add subjects to see subject-wise progress.</p>';

    state.subjects.forEach(subject => {

        const row = document.createElement("div");

        row.className = "history-item";

        const progress = Math.max(
            0,
            Math.min(100, Number(subject.progress) || 0)
        );

        row.innerHTML = `
            <div class="item-main">

                <h4>${escapeText(subject.name)}</h4>

                <div class="subject-progress-track">
                    <div class="subject-progress-fill"
                         style="width:${progress}%"></div>
                </div>

            </div>

            <strong>${progress}%</strong>
        `;

        box.appendChild(row);
    });
}


/* =========================================
   APPLICATION STARTUP
========================================= */

async function startApp(session) {

    if (!session) {

        state.user = null;

        showAuth(false);

        return;
    }

    state.user = session.user;

    $("authScreen").hidden = true;
    $("app").hidden = false;

    const name =
        session.user.user_metadata?.full_name ||
        session.user.email?.split("@")[0] ||
        "Student";

    $("profileName").textContent = name;

    $("profileInitial").textContent =
        name.charAt(0).toUpperCase();

    $("currentDate").textContent =
        new Date().toLocaleDateString(
            "en-IN",
            {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric"
            }
        );

    try {

        await loadAllData();

    } catch (error) {

        console.error(error);

        notify(
            error.message ||
            "Could not load your data. Check that the Supabase tables and RLS policies are created.",
            true
        );
    }
}


async function boot() {

    if (typeof supabaseClient === "undefined") {

        showAuth(false);

        authMessage(
            "Supabase client was not found. Check js/supabase.js and script order.",
            true
        );

        return;
    }

    const {
        data: { session },
        error
    } = await supabaseClient.auth.getSession();

    if (error) {

        showAuth(false);

        authMessage(error.message, true);

        return;
    }

    await startApp(session);

    supabaseClient.auth.onAuthStateChange(
        (_event, newSession) => {

            startApp(newSession);
        }
    );
}


updateTimerDisplay();

boot();