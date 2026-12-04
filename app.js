let supabaseConfig = null;
let categoriesCache = [];
let tasksCache = [];

const taskForm = document.getElementById("task-form");
const taskTitleInput = document.getElementById("task-title");
const taskCategorySelect = document.getElementById("task-category");
const taskDescriptionInput = document.getElementById("task-description");

const categoryForm = document.getElementById("category-form");
const categoryNameInput = document.getElementById("category-name");
const categoryChipsEl = document.getElementById("category-chips");

const filterCategorySelect = document.getElementById("filter-category");
const filterStatusSelect = document.getElementById("filter-status");
const resetFiltersBtn = document.getElementById("reset-filters-btn");

const taskListEl = document.getElementById("task-list");
const taskCountEl = document.getElementById("task-count");
const statusMessageEl = document.getElementById("status-message");

function setStatus(message, isError = false) {
  statusMessageEl.textContent = message;
  statusMessageEl.classList.toggle("error", isError);
}

async function loadConfig() {
  const response = await fetch("./config.json", { cache: "no-store" });
  if (!response.ok) {
    throw new Error("Failed to load config.json");
  }
  const config = await response.json();
  if (!config.supabaseUrl || !config.supabaseKey) {
    throw new Error("config.json must include supabaseUrl and supabaseKey");
  }
  supabaseConfig = {
    url: config.supabaseUrl.replace(/\/+$/, ""),
    key: config.supabaseKey,
  };
}

function getHeaders(includePrefer = false) {
  const headers = {
    apikey: supabaseConfig.key,
    Authorization: `Bearer ${supabaseConfig.key}`,
    "Content-Type": "application/json",
  };
  if (includePrefer) {
    headers.Prefer = "return=representation";
  }
  return headers;
}

async function supabaseRequest(path, options = {}) {
  const url = `${supabaseConfig.url}/rest/v1${path}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      ...getHeaders(Boolean(options.returnRepresentation)),
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Supabase error (${response.status}): ${errorText}`);
  }

  if (response.status === 204) {
    return null;
  }

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

async function fetchCategories() {
  const data = await supabaseRequest("/categories?select=*&order=name.asc");
  categoriesCache = Array.isArray(data) ? data : [];
  renderCategories();
}

async function createCategory(name) {
  await supabaseRequest("/categories", {
    method: "POST",
    returnRepresentation: true,
    body: JSON.stringify({ name }),
  });
  await fetchCategories();
}

function renderCategories() {
  const previousTaskCategory = taskCategorySelect.value;
  const previousFilterCategory = filterCategorySelect.value;

  categoryChipsEl.innerHTML = "";
  if (categoriesCache.length === 0) {
    categoryChipsEl.innerHTML = `<span class="status-message">No categories yet.</span>`;
  } else {
    for (const cat of categoriesCache) {
      const chip = document.createElement("span");
      chip.className = "category-chip";
      chip.textContent = cat.name;
      categoryChipsEl.appendChild(chip);
    }
  }

  taskCategorySelect.innerHTML = `<option value="" disabled selected>Choose a category</option>`;
  filterCategorySelect.innerHTML = `<option value="all">All Categories</option>`;

  for (const cat of categoriesCache) {
    const createOption = document.createElement("option");
    createOption.value = String(cat.id);
    createOption.textContent = cat.name;
    taskCategorySelect.appendChild(createOption);

    const filterOption = document.createElement("option");
    filterOption.value = String(cat.id);
    filterOption.textContent = cat.name;
    filterCategorySelect.appendChild(filterOption);
  }

  if (
    previousTaskCategory &&
    [...taskCategorySelect.options].some((opt) => opt.value === previousTaskCategory && !opt.disabled)
  ) {
    taskCategorySelect.value = previousTaskCategory;
  }

  if ([...filterCategorySelect.options].some((opt) => opt.value === previousFilterCategory)) {
    filterCategorySelect.value = previousFilterCategory;
  }
}

function buildTasksQuery() {
  const params = ["select=*,categories(name)", "order=id.desc"];
  const selectedCategory = filterCategorySelect.value;
  const selectedStatus = filterStatusSelect.value;

  if (selectedCategory !== "all") {
    params.push(`category_id=eq.${encodeURIComponent(selectedCategory)}`);
  }

  if (selectedStatus === "incomplete") {
    params.push("completed=eq.false");
  } else if (selectedStatus === "completed") {
    params.push("completed=eq.true");
  }

  return `/tasks?${params.join("&")}`;
}

async function fetchTasks() {
  setStatus("Loading tasks...");
  const query = buildTasksQuery();
  const data = await supabaseRequest(query);
  tasksCache = Array.isArray(data) ? data : [];
  renderTasks();
  setStatus("");
}

async function createTask(title, description, categoryId) {
  await supabaseRequest("/tasks", {
    method: "POST",
    returnRepresentation: true,
    body: JSON.stringify({
      title,
      description: description || null,
      completed: false,
      category_id: Number(categoryId),
    }),
  });
  await fetchTasks();
}

async function toggleTaskCompleted(id, completed) {
  await supabaseRequest(`/tasks?id=eq.${id}`, {
    method: "PATCH",
    returnRepresentation: true,
    body: JSON.stringify({ completed }),
  });
  await fetchTasks();
}

async function updateTask(id, title, description, categoryId) {
  await supabaseRequest(`/tasks?id=eq.${id}`, {
    method: "PATCH",
    returnRepresentation: true,
    body: JSON.stringify({
      title,
      description: description || null,
      category_id: Number(categoryId),
    }),
  });
  await fetchTasks();
}

async function deleteTask(id) {
  await supabaseRequest(`/tasks?id=eq.${id}`, {
    method: "DELETE",
  });
  await fetchTasks();
}

function getTaskCategoryName(task) {
  if (task.categories && task.categories.name) {
    return task.categories.name;
  }
  if (task.category_id != null) {
    const match = categoriesCache.find((c) => Number(c.id) === Number(task.category_id));
    if (match) return match.name;
  }
  return "No Category";
}

function renderTasks() {
  taskListEl.innerHTML = "";
  taskCountEl.textContent = `${tasksCache.length} ${tasksCache.length === 1 ? "task" : "tasks"}`;

  if (tasksCache.length === 0) {
    taskListEl.innerHTML = `<li class="status-message">No tasks match the current selection.</li>`;
    return;
  }

  for (const task of tasksCache) {
    const li = document.createElement("li");
    li.className = `task-item ${task.completed ? "completed" : ""}`;
    li.dataset.id = task.id;

    const mainDiv = document.createElement("div");
    mainDiv.className = "task-main";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-checkbox";
    checkbox.checked = Boolean(task.completed);
    checkbox.setAttribute("aria-label", `Mark "${task.title}" as completed`);
    checkbox.addEventListener("change", async () => {
      try {
        await toggleTaskCompleted(task.id, checkbox.checked);
      } catch (err) {
        setStatus(err.message, true);
        checkbox.checked = !checkbox.checked;
      }
    });

    const textDiv = document.createElement("div");

    const titleRow = document.createElement("div");
    titleRow.className = "task-title-row";

    const titleEl = document.createElement("div");
    titleEl.className = "task-title";
    titleEl.textContent = task.title;
    titleRow.appendChild(titleEl);

    const categoryName = getTaskCategoryName(task);
    const catTag = document.createElement("span");
    catTag.className = "category-tag";
    catTag.textContent = categoryName;
    titleRow.appendChild(catTag);

    textDiv.appendChild(titleRow);

    if (task.description) {
      const descEl = document.createElement("div");
      descEl.className = "task-desc";
      descEl.textContent = task.description;
      textDiv.appendChild(descEl);
    }

    mainDiv.appendChild(checkbox);
    mainDiv.appendChild(textDiv);

    const actionsDiv = document.createElement("div");
    actionsDiv.className = "task-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-secondary";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => openEditForm(li, task));

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn btn-danger";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", async () => {
      try {
        await deleteTask(task.id);
      } catch (err) {
        setStatus(err.message, true);
      }
    });

    actionsDiv.appendChild(editBtn);
    actionsDiv.appendChild(deleteBtn);

    li.appendChild(mainDiv);
    li.appendChild(actionsDiv);
    taskListEl.appendChild(li);
  }
}

function openEditForm(li, task) {
  if (li.querySelector(".edit-box")) {
    return;
  }

  const textDiv = li.querySelector(".task-main > div:last-child");

  const editBox = document.createElement("div");
  editBox.className = "edit-box";

  const titleInput = document.createElement("input");
  titleInput.type = "text";
  titleInput.value = task.title;

  const descInput = document.createElement("textarea");
  descInput.rows = 2;
  descInput.value = task.description || "";
  descInput.placeholder = "Optional description";

  const catSelect = document.createElement("select");
  catSelect.required = true;

  const placeholderOpt = document.createElement("option");
  placeholderOpt.value = "";
  placeholderOpt.textContent = "Choose a category";
  placeholderOpt.disabled = true;
  if (task.category_id == null) {
    placeholderOpt.selected = true;
  }
  catSelect.appendChild(placeholderOpt);

  for (const cat of categoriesCache) {
    const opt = document.createElement("option");
    opt.value = String(cat.id);
    opt.textContent = cat.name;
    if (task.category_id != null && Number(task.category_id) === Number(cat.id)) {
      opt.selected = true;
    }
    catSelect.appendChild(opt);
  }

  const editActions = document.createElement("div");
  editActions.className = "edit-actions";

  const saveBtn = document.createElement("button");
  saveBtn.type = "button";
  saveBtn.className = "btn btn-primary";
  saveBtn.textContent = "Save";
  saveBtn.addEventListener("click", async () => {
    const newTitle = titleInput.value.trim();
    const selectedCategoryId = catSelect.value;

    if (!newTitle) {
      setStatus("Title cannot be empty.", true);
      return;
    }
    if (!selectedCategoryId) {
      setStatus("Please choose a category before saving the task.", true);
      catSelect.focus();
      return;
    }
    try {
      setStatus("");
      await updateTask(task.id, newTitle, descInput.value.trim(), selectedCategoryId);
    } catch (err) {
      setStatus(err.message, true);
    }
  });

  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.className = "btn btn-secondary";
  cancelBtn.textContent = "Cancel";
  cancelBtn.addEventListener("click", () => {
    setStatus("");
    renderTasks();
  });

  editActions.appendChild(saveBtn);
  editActions.appendChild(cancelBtn);

  editBox.appendChild(titleInput);
  editBox.appendChild(descInput);
  editBox.appendChild(catSelect);
  editBox.appendChild(editActions);

  textDiv.appendChild(editBox);
}

taskForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const title = taskTitleInput.value.trim();
  const description = taskDescriptionInput.value.trim();
  const categoryId = taskCategorySelect.value;

  if (!title) {
    setStatus("Please enter a task title.", true);
    return;
  }
  if (!categoryId) {
    setStatus("Please choose a category before adding a task.", true);
    taskCategorySelect.focus();
    return;
  }

  try {
    setStatus("");
    await createTask(title, description, categoryId);
    taskForm.reset();
    taskCategorySelect.value = "";
  } catch (err) {
    setStatus(err.message, true);
  }
});

categoryForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = categoryNameInput.value.trim();
  if (!name) {
    setStatus("Please enter a category name.", true);
    return;
  }

  try {
    setStatus("");
    await createCategory(name);
    categoryForm.reset();
  } catch (err) {
    setStatus(err.message, true);
  }
});

filterCategorySelect.addEventListener("change", async () => {
  try {
    await fetchTasks();
  } catch (err) {
    setStatus(err.message, true);
  }
});

filterStatusSelect.addEventListener("change", async () => {
  try {
    await fetchTasks();
  } catch (err) {
    setStatus(err.message, true);
  }
});

resetFiltersBtn.addEventListener("click", async () => {
  filterCategorySelect.value = "all";
  filterStatusSelect.value = "all";
  try {
    await fetchTasks();
  } catch (err) {
    setStatus(err.message, true);
  }
});

async function init() {
  try {
    await loadConfig();
    await fetchCategories();
    await fetchTasks();
  } catch (err) {
    setStatus(err.message, true);
  }
}

init();
