(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);

  // ---------- Storage (keeps working if the browser blocks it) ----------
  function load(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value === null ? fallback : value;
    } catch (e) {
      return fallback;
    }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* memory only */ }
  }
  const asList = (v) => (Array.isArray(v) ? v : []);

  let tasks = asList(load("sp_tasks", []));
  let exams = asList(load("sp_exams", []));
  let filter = "all";

  // ---------- Dates (local time, not UTC) ----------
  function today() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }
  const toUTC = (s) => {
    const [y, m, d] = s.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  const daysUntil = (s) => Math.round((toUTC(s) - toUTC(today())) / 86400000);
  const pretty = (s) =>
    new Date(toUTC(s)).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // Elements are built with textContent so typed text never runs as HTML
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // ---------- Tasks ----------
  function renderTasks() {
    const list = $("taskList");
    list.textContent = "";

    const visible = tasks
      .filter((t) => {
        if (filter === "today") return t.date === today();
        if (filter === "pending") return !t.done;
        if (filter === "done") return t.done;
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date));

    visible.forEach((task) => {
      const item = el("li", "card task " + task.priority.toLowerCase() + (task.done ? " done" : ""));

      const check = el("input");
      check.type = "checkbox";
      check.checked = task.done;
      check.setAttribute("aria-label", "Mark " + task.topic + " complete");
      check.addEventListener("change", () => {
        task.done = check.checked;
        save("sp_tasks", tasks);
        renderTasks();
      });

      const info = el("div", "info");
      const overdue = !task.done && task.date < today() ? " · Overdue" : "";
      info.append(
        el("b", "", task.subject + ": " + task.topic),
        el("small", "", pretty(task.date) + " · " + task.hours + " h · " + task.priority + " priority" + overdue)
      );

      const del = el("button", "delete", "Delete");
      del.type = "button";
      del.addEventListener("click", () => {
        tasks = tasks.filter((t) => t.id !== task.id);
        save("sp_tasks", tasks);
        renderTasks();
      });

      item.append(check, info, del);
      list.append(item);
    });

    $("emptyTasks").hidden = visible.length > 0;
    renderStats();
  }

  function renderStats() {
    const done = tasks.filter((t) => t.done).length;
    const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
    $("statTotal").textContent = tasks.length;
    $("statDone").textContent = done;
    $("statHours").textContent = tasks.filter((t) => !t.done).reduce((sum, t) => sum + t.hours, 0);
    $("statPercent").textContent = percent + "%";
    $("progressBar").value = percent;
  }

  $("taskForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const subject = $("subject").value.trim();
    const topic = $("topic").value.trim();
    if (!subject || !topic) return;
    tasks.push({
      id: newId(),
      subject,
      topic,
      date: $("date").value,
      hours: Number($("hours").value),
      priority: $("priority").value,
      done: false
    });
    save("sp_tasks", tasks);
    event.target.reset();
    $("date").value = today();
    renderTasks();
  });

  function setActive(buttons, chosen) {
    buttons.forEach((b) => {
      b.classList.toggle("active", b === chosen);
      b.setAttribute("aria-pressed", String(b === chosen));
    });
  }

  const filterButtons = document.querySelectorAll("[data-filter]");
  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      filter = button.dataset.filter;
      setActive(filterButtons, button);
      renderTasks();
    });
  });

  // ---------- Exams ----------
  function renderExams() {
    const list = $("examList");
    list.textContent = "";
    exams.sort((a, b) => a.date.localeCompare(b.date));

    exams.forEach((exam) => {
      const days = daysUntil(exam.date);
      let label = days + (days === 1 ? " day left" : " days left");
      if (days === 0) label = "Today!";
      if (days < 0) label = "Date passed";

      const item = el("li", "card exam");
      const del = el("button", "delete", "Delete");
      del.type = "button";
      del.addEventListener("click", () => {
        exams = exams.filter((x) => x.id !== exam.id);
        save("sp_exams", exams);
        renderExams();
      });
      item.append(el("h3", "", exam.name), el("strong", "", label), el("p", "", pretty(exam.date)), del);
      list.append(item);
    });

    $("emptyExams").hidden = exams.length > 0;
  }

  $("examForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const name = $("examName").value.trim();
    if (!name) return;
    exams.push({ id: newId(), name, date: $("examDate").value });
    save("sp_exams", exams);
    event.target.reset();
    renderExams();
  });

  // ---------- Focus timer (reads the clock, so background tabs stay accurate) ----------
  let minutes = 25;
  let remaining = minutes * 60;
  let endTime = 0;
  let intervalId = null;

  function showTime() {
    const m = String(Math.floor(remaining / 60)).padStart(2, "0");
    const s = String(remaining % 60).padStart(2, "0");
    $("clock").textContent = m + ":" + s;
  }

  function stopTimer() {
    clearInterval(intervalId);
    intervalId = null;
    $("startBtn").textContent = "Start";
    $("clock").classList.remove("running");
  }

  function tick() {
    remaining = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
    showTime();
    if (remaining === 0) {
      stopTimer();
      $("timerMsg").textContent = "Time is up! Choose your next session.";
    }
  }

  function resetTimer() {
    stopTimer();
    remaining = minutes * 60;
    showTime();
    $("timerMsg").textContent = "Ready when you are.";
  }

  $("startBtn").addEventListener("click", () => {
    if (intervalId) {
      stopTimer();
      remaining = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
      showTime();
      $("timerMsg").textContent = "Paused.";
      return;
    }
    if (remaining === 0) remaining = minutes * 60;
    endTime = Date.now() + remaining * 1000;
    intervalId = setInterval(tick, 250);
    $("startBtn").textContent = "Pause";
    $("clock").classList.add("running");
    $("timerMsg").textContent = "Stay focused.";
  });

  $("resetBtn").addEventListener("click", resetTimer);

  const modeButtons = document.querySelectorAll(".mode");
  modeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      minutes = Number(button.dataset.minutes);
      setActive(modeButtons, button);
      resetTimer();
    });
  });

  // ---------- Theme and mobile menu ----------
  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    $("themeBtn").textContent = theme === "dark" ? "Light mode" : "Dark mode";
  }
  applyTheme(load("sp_theme", "light"));
  $("themeBtn").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next);
    save("sp_theme", next);
  });

  function setMenu(open) {
    $("nav").classList.toggle("open", open);
    $("menuBtn").setAttribute("aria-expanded", String(open));
  }
  $("menuBtn").addEventListener("click", () => setMenu(!$("nav").classList.contains("open")));
  document.querySelectorAll("#nav a").forEach((link) => link.addEventListener("click", () => setMenu(false)));

  // ---------- Start ----------
  $("date").value = today();
  renderTasks();
  renderExams();
})();
