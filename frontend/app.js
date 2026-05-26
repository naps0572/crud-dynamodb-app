const apiUrl = window.APP_CONFIG?.apiUrl?.replace(/\/$/, "");
const state = {
  items: [],
  nextToken: null,
  loading: false
};

const form = document.querySelector("#itemForm");
const alertBox = document.querySelector("#alert");
const body = document.querySelector("#itemsBody");
const summary = document.querySelector("#summary");
const search = document.querySelector("#search");
const loadMoreButton = document.querySelector("#loadMoreButton");

document.querySelector("#refreshButton").addEventListener("click", () => loadItems({ reset: true }));
document.querySelector("#resetButton").addEventListener("click", resetForm);
loadMoreButton.addEventListener("click", () => loadItems({ reset: false }));
search.addEventListener("input", debounce(() => loadItems({ reset: true }), 350));
form.addEventListener("submit", saveItem);

loadItems({ reset: true });

async function loadItems({ reset }) {
  if (state.loading) return;
  state.loading = true;
  showAlert();

  if (reset) {
    state.items = [];
    state.nextToken = null;
  }

  const params = new URLSearchParams({ limit: "20" });
  if (search.value.trim()) params.set("search", search.value.trim());
  if (state.nextToken) params.set("nextToken", state.nextToken);

  try {
    const data = await request(`/items?${params}`);
    state.items = [...state.items, ...data.items];
    state.nextToken = data.nextToken;
    renderItems();
  } catch (error) {
    showAlert(error.message, "error");
  } finally {
    state.loading = false;
  }
}

async function saveItem(event) {
  event.preventDefault();

  const id = document.querySelector("#itemId").value;
  const version = document.querySelector("#itemVersion").value;
  const payload = {
    name: form.name.value,
    category: form.category.value,
    description: form.description.value,
    price: Number(form.price.value),
    stock: Number(form.stock.value)
  };

  try {
    const saved = await request(id ? `/items/${id}` : "/items", {
      method: id ? "PUT" : "POST",
      headers: version ? { "If-Match": version } : {},
      body: JSON.stringify(payload)
    });
    showAlert(id ? "Producto actualizado." : "Producto creado.", "success");
    resetForm();
    upsertLocalItem(saved);
    renderItems();
  } catch (error) {
    showAlert(error.message, "error");
  }
}

function editItem(id) {
  const item = state.items.find((candidate) => candidate.id === id);
  if (!item) return;

  form.itemId.value = item.id;
  form.itemVersion.value = item.version;
  form.name.value = item.name;
  form.category.value = item.category;
  form.price.value = item.price;
  form.stock.value = item.stock;
  form.description.value = item.description || "";
  document.querySelector("#saveButton").textContent = "Actualizar";
  form.name.focus();
}

async function deleteItem(id) {
  const item = state.items.find((candidate) => candidate.id === id);
  if (!item) return;

  const confirmed = window.confirm(`Eliminar "${item.name}" de DynamoDB?`);
  if (!confirmed) return;

  try {
    await request(`/items/${id}`, { method: "DELETE" });
    state.items = state.items.filter((candidate) => candidate.id !== id);
    showAlert("Producto eliminado.", "success");
    renderItems();
  } catch (error) {
    showAlert(error.message, "error");
  }
}

async function request(path, options = {}) {
  const response = await fetch(`${apiUrl}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "No se pudo completar la operacion.");
  return data;
}

function renderItems() {
  body.innerHTML = "";

  if (state.items.length === 0) {
    const row = document.createElement("tr");
    row.innerHTML = `<td colspan="6" class="empty">No hay productos para mostrar.</td>`;
    body.append(row);
  }

  for (const item of state.items) {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td><strong>${escapeHtml(item.name)}</strong><span>${escapeHtml(item.description || "")}</span></td>
      <td>${escapeHtml(item.category)}</td>
      <td>${formatMoney(item.price)}</td>
      <td>${item.stock}</td>
      <td>${formatDate(item.updatedAt)}</td>
      <td class="row-actions">
        <button type="button" data-action="edit" data-id="${item.id}">Editar</button>
        <button type="button" data-action="delete" data-id="${item.id}">Eliminar</button>
      </td>
    `;
    body.append(row);
  }

  summary.textContent = `${state.items.length} producto(s) cargado(s)`;
  loadMoreButton.hidden = !state.nextToken;
}

body.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.action === "edit") editItem(button.dataset.id);
  if (button.dataset.action === "delete") deleteItem(button.dataset.id);
});

function resetForm() {
  form.reset();
  form.itemId.value = "";
  form.itemVersion.value = "";
  document.querySelector("#saveButton").textContent = "Guardar";
}

function upsertLocalItem(item) {
  const index = state.items.findIndex((candidate) => candidate.id === item.id);
  if (index >= 0) state.items[index] = item;
  else state.items.unshift(item);
}

function showAlert(message = "", type = "success") {
  alertBox.hidden = !message;
  alertBox.textContent = message;
  alertBox.className = `alert ${type}`;
}

function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#039;"
  })[char]);
}

function formatMoney(value) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
  }).format(value || 0);
}

function formatDate(value) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}
