
(() => {
  "use strict";

  const CONFIG = window.DG_CONFIG || {};
  const STORAGE_KEY = "drainguard360_workers_v1";

  const $ = (selector) => document.querySelector(selector);

  const loginScreen = $("#loginScreen");
  const appScreen = $("#appScreen");
  const loginForm = $("#loginForm");
  const loginUsername = $("#loginUsername");
  const loginPassword = $("#loginPassword");
  const loginError = $("#loginError");

  let loginMode = "admin";
  let currentUser = null;
  let toastTimeout;

  const machines = [{
    id: CONFIG.machineId || "DG360-01",
    status: "Online",
    progress: 0,
    remarks: "Demo monitoring data"
  }];

  function loadWorkers() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === null) {
        return [{
          id: "worker01",
          name: "Demo Worker",
          password: "worker123"
        }];
      }

      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error("Could not load workers:", error);
      return [];
    }
  }

  let workers = loadWorkers();

  function saveWorkers() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workers));
      return true;
    } catch (error) {
      console.error("Could not save workers:", error);
      showToast("Could not save worker data in this browser.");
      return false;
    }
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[character]);
  }

  function showToast(message) {
    const toast = $("#toast");
    if (!toast) return;

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toast.classList.remove("show");
    }, 2600);
  }

  function setLoginMode(mode) {
    loginMode = mode;
    loginError.textContent = "";

    document.querySelectorAll(".login-tab").forEach((button) => {
      button.classList.toggle("active", button.dataset.login === mode);
    });

    if (mode === "admin") {
      $("#usernameLabel").textContent = "Admin email";
      loginUsername.placeholder = "Enter admin email";
      loginUsername.autocomplete = "username";
    } else {
      $("#usernameLabel").textContent = "Worker ID";
      loginUsername.placeholder = "Enter your Worker ID";
      loginUsername.autocomplete = "username";
    }

    loginUsername.value = "";
    loginPassword.value = "";
  }

  function login(event) {
    event.preventDefault();

    const username = loginUsername.value.trim();
    const password = loginPassword.value;

    if (!username || !password) {
      loginError.textContent = "Please enter your login details.";
      return;
    }

    if (loginMode === "admin") {
      if (
        !CONFIG.adminUsername ||
        !CONFIG.adminPassword ||
        CONFIG.adminPassword === "ENTER_DEMO_PASSWORD_HERE"
      ) {
        loginError.textContent = "Please set a demo admin password in config.js first.";
        return;
      }

      if (
        username.toLowerCase() === CONFIG.adminUsername.toLowerCase() &&
        password === CONFIG.adminPassword
      ) {
        enterDashboard({
          name: "Administrator",
          role: "admin",
          id: CONFIG.adminUsername
        });
        return;
      }

      loginError.textContent = "Incorrect admin email or password.";
      return;
    }

    const worker = workers.find((item) =>
      item.id.toLowerCase() === username.toLowerCase() &&
      item.password === password
    );

    if (!worker) {
      loginError.textContent = "Incorrect Worker ID or password.";
      return;
    }

    enterDashboard({
      name: worker.name,
      role: "worker",
      id: worker.id
    });
  }

  function enterDashboard(user) {
    currentUser = user;
    loginScreen.classList.add("hidden");
    appScreen.classList.remove("hidden");

    $("#userName").textContent = user.name;
    $("#userRole").textContent = user.role === "admin" ? "Administrator" : "Worker";
    $("#userAvatar").textContent = user.name.charAt(0).toUpperCase();
    $("#infoRole").textContent = user.role === "admin" ? "Administrator" : "Worker";

    document.querySelectorAll(".admin-only").forEach((element) => {
      element.classList.toggle("hidden", user.role !== "admin");
    });

    navigateTo("overview");
    renderAll();
  }

  function logout() {
    currentUser = null;
    appScreen.classList.add("hidden");
    loginScreen.classList.remove("hidden");
    loginForm.reset();
    loginError.textContent = "";
    setLoginMode("admin");
  }

  function navigateTo(page) {
    if (!currentUser) return;

    if (page === "workers" && currentUser.role !== "admin") {
      page = "overview";
    }

    const pages = {
      overview: $("#overviewPage"),
      machines: $("#machinesPage"),
      workers: $("#workersPage")
    };

    Object.entries(pages).forEach(([name, element]) => {
      element.classList.toggle("hidden", name !== page);
    });

    document.querySelectorAll(".nav-link").forEach((button) => {
      button.classList.toggle("active", button.dataset.page === page);
    });

    const headings = {
      overview: "Dashboard Overview",
      machines: "Machine Monitoring",
      workers: "Worker Management"
    };

    $("#pageHeading").textContent = headings[page] || "Dashboard";
  }

  function renderMachineRow(machine) {
    const statusClass = machine.status === "Online" ? "" : "offline";

    return `
      <div class="machine-row">
        <div class="machine-main">
          <div class="machine-icon">⚙</div>
          <div>
            <strong>${escapeHTML(machine.id)}</strong>
            <small>${escapeHTML(machine.remarks)}</small>
          </div>
        </div>
        <span class="status-pill ${statusClass}">
          ${escapeHTML(machine.status)}
        </span>
      </div>
    `;
  }

  function renderOverview() {
    const online = machines.filter((machine) => machine.status === "Online").length;
    const average = machines.length
      ? Math.round(machines.reduce((sum, machine) => sum + machine.progress, 0) / machines.length)
      : 0;

    $("#totalMachines").textContent = machines.length;
    $("#onlineMachines").textContent = online;
    $("#totalWorkers").textContent = workers.length;
    $("#averageProgress").textContent = `${average}%`;
    $("#infoMachineId").textContent = machines[0]?.id || "No machine";

    $("#overviewMachineList").innerHTML = machines.length
      ? machines.map(renderMachineRow).join("")
      : '<div class="empty-state">No machines registered.</div>';
  }

  function renderMachines() {
    const container = $("#machineList");

    if (!machines.length) {
      container.innerHTML = '<div class="panel empty-state">No machines available.</div>';
      return;
    }

    container.innerHTML = machines.map((machine) => {
      const progress = Math.max(0, Math.min(100, Number(machine.progress) || 0));
      const statusClass = machine.status === "Online" ? "" : "offline";

      return `
        <article class="machine-card">
          <div class="machine-card-top">
            <div>
              <p>MACHINE IDENTIFICATION</p>
              <h3>${escapeHTML(machine.id)}</h3>
            </div>
            <span class="status-pill ${statusClass}">
              ${escapeHTML(machine.status)}
            </span>
          </div>

          <p>Cleaning progress</p>
          <div class="progress-track">
            <div class="progress-fill" style="width:${progress}%"></div>
          </div>
          <div class="progress-label">
            <span>Current progress</span>
            <strong>${progress}%</strong>
          </div>

          <div class="machine-detail">
            <span>Machine status</span>
            <strong>${escapeHTML(machine.status)}</strong>
          </div>
          <div class="machine-detail">
            <span>Remarks</span>
            <strong>${escapeHTML(machine.remarks)}</strong>
          </div>
        </article>
      `;
    }).join("");
  }

  function renderWorkers() {
    const container = $("#workerList");

    $("#workerCountLabel").textContent =
      `${workers.length} ${workers.length === 1 ? "worker" : "workers"}`;

    if (!workers.length) {
      container.innerHTML = '<div class="empty-state">No workers added yet. Use Add Worker to create an account.</div>';
      return;
    }

    container.innerHTML = workers.map((worker, index) => `
      <div class="worker-row">
        <div class="worker-person">
          <div class="worker-avatar">${escapeHTML(worker.name.charAt(0).toUpperCase())}</div>
          <div>
            <strong>${escapeHTML(worker.name)}</strong>
            <small>Worker ID: ${escapeHTML(worker.id)}</small>
          </div>
        </div>
        <button class="remove-button" type="button" data-remove-worker="${index}">
          Remove
        </button>
      </div>
    `).join("");
  }

  function renderAll() {
    renderOverview();
    renderMachines();

    if (currentUser?.role === "admin") {
      renderWorkers();
    }
  }

  function addWorker(event) {
    event.preventDefault();

    if (!currentUser || currentUser.role !== "admin") return;

    const name = $("#workerName").value.trim();
    const id = $("#workerId").value.trim();
    const password = $("#workerPassword").value;

    if (!name || !id || !password) {
      showToast("Please complete all worker details.");
      return;
    }

    if (password.length < 4) {
      showToast("Worker password must have at least 4 characters.");
      return;
    }

    const duplicate = workers.some((worker) =>
      worker.id.toLowerCase() === id.toLowerCase()
    );

    if (duplicate) {
      showToast("That Worker ID already exists.");
      return;
    }

    workers.push({ name, id, password });

    if (!saveWorkers()) {
      workers.pop();
      return;
    }

    $("#workerForm").reset();
    $("#workerFormPanel").classList.add("hidden");

    renderAll();
    showToast("Worker account created successfully.");
  }

  function removeWorker(index) {
    if (!currentUser || currentUser.role !== "admin") return;

    const worker = workers[index];
    if (!worker) return;

    const confirmed = window.confirm(
      `Remove worker ${worker.name} (${worker.id})?`
    );

    if (!confirmed) return;

    const removed = workers.splice(index, 1)[0];

    if (!saveWorkers()) {
      workers.splice(index, 0, removed);
      return;
    }

    renderAll();
    showToast("Worker account removed.");
  }

  // Login tabs
  document.querySelectorAll(".login-tab").forEach((button) => {
    button.addEventListener("click", () => {
      setLoginMode(button.dataset.login);
    });
  });

  loginForm.addEventListener("submit", login);
  $("#logoutButton").addEventListener("click", logout);

  // Navigation
  document.querySelectorAll(".nav-link").forEach((button) => {
    button.addEventListener("click", () => {
      navigateTo(button.dataset.page);
    });
  });

  document.querySelectorAll("[data-go]").forEach((button) => {
    button.addEventListener("click", () => {
      navigateTo(button.dataset.go);
    });
  });

  // Worker management
  $("#openWorkerForm").addEventListener("click", () => {
    $("#workerFormPanel").classList.remove("hidden");
    $("#workerName").focus();
  });

  $("#closeWorkerForm").addEventListener("click", () => {
    $("#workerFormPanel").classList.add("hidden");
  });

  $("#workerForm").addEventListener("submit", addWorker);

  $("#workerList").addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove-worker]");
    if (!button) return;

    removeWorker(Number(button.dataset.removeWorker));
  });

  // Start on the login screen.
  setLoginMode("admin");
})();
