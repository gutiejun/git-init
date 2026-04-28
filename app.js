(() => {
  "use strict";

  const STORAGE_KEY = "todo.items.v1";

  /** @typedef {{ id: string, text: string, done: boolean, createdAt: number, updatedAt: number }} Todo */

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const els = {
    form: $("#todo-form"),
    input: $("#todo-input"),
    list: $("#todo-list"),
    empty: $("#empty"),
    stats: $("#stats"),
    clearDone: $("#clear-done"),
    filterChips: $$(".chip[data-filter]"),
  };

  /** @type {Todo[]} */
  let items = load();
  /** @type {"all" | "active" | "done"} */
  let filter = "all";
  /** @type {string | null} */
  let editingId = null;

  function now() {
    return Date.now();
  }

  function uid() {
    // Sufficiently unique for this single-user, local app.
    return `${now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
  }

  function formatTime(ts) {
    try {
      return new Intl.DateTimeFormat("zh-CN", {
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(ts));
    } catch {
      return new Date(ts).toLocaleString();
    }
  }

  function normalizeText(s) {
    return String(s ?? "").trim().replace(/\s+/g, " ");
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((x) => x && typeof x === "object")
        .map((x) => ({
          id: String(x.id ?? uid()),
          text: normalizeText(x.text ?? ""),
          done: Boolean(x.done),
          createdAt: Number(x.createdAt ?? now()),
          updatedAt: Number(x.updatedAt ?? x.createdAt ?? now()),
        }))
        .filter((x) => x.text.length > 0);
    } catch {
      return [];
    }
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }

  function setFilter(next) {
    filter = next;
    for (const chip of els.filterChips) {
      const isActive = chip.dataset.filter === filter;
      chip.classList.toggle("is-active", isActive);
      chip.setAttribute("aria-selected", isActive ? "true" : "false");
    }
    render();
  }

  function filteredItems() {
    if (filter === "active") return items.filter((t) => !t.done);
    if (filter === "done") return items.filter((t) => t.done);
    return items;
  }

  function updateStats() {
    const total = items.length;
    const done = items.filter((t) => t.done).length;
    const active = total - done;
    els.stats.textContent = `${active} 进行中 · ${done} 已完成 · 共 ${total}`;
    els.clearDone.disabled = done === 0;
  }

  function escapeHtml(s) {
    return String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function iconCheck() {
    return `
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M20 7L10 17l-5-5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"></path>
      </svg>
    `;
  }

  function iconTrash() {
    return `
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M9 3h6m-8 4h10m-9 0 1 15h6l1-15" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M10 11v7M14 11v7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `;
  }

  function iconEdit() {
    return `
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 20h9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `;
  }

  function render() {
    updateStats();

    const visible = filteredItems();
    els.empty.hidden = visible.length !== 0;

    const parts = visible.map((t) => {
      const doneClass = t.done ? "is-done" : "";
      const isEditing = editingId === t.id;

      const main = isEditing
        ? `<input class="edit" data-edit-input value="${escapeHtml(t.text)}" />`
        : `<div class="text" data-text title="双击编辑">${escapeHtml(t.text)}</div>`;

      const meta = `<div class="meta">创建：${escapeHtml(formatTime(t.createdAt))}${
        t.updatedAt !== t.createdAt ? ` · 更新：${escapeHtml(formatTime(t.updatedAt))}` : ""
      }</div>`;

      return `
        <li class="item ${doneClass}" data-id="${escapeHtml(t.id)}">
          <button class="check" type="button" data-action="toggle" aria-label="${
            t.done ? "标记为未完成" : "标记为已完成"
          }">
            ${iconCheck()}
          </button>
          <div class="content">
            ${main}
            ${isEditing ? "" : meta}
          </div>
          <div class="item-actions">
            <button class="icon-btn" type="button" data-action="edit" aria-label="编辑">
              ${iconEdit()}
            </button>
            <button class="icon-btn danger" type="button" data-action="delete" aria-label="删除">
              ${iconTrash()}
            </button>
          </div>
        </li>
      `;
    });

    els.list.innerHTML = parts.join("");

    if (editingId) {
      const li = els.list.querySelector(`.item[data-id="${CSS.escape(editingId)}"]`);
      const input = li?.querySelector("[data-edit-input]");
      if (input && input instanceof HTMLInputElement) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    }
  }

  function addItem(text) {
    const normalized = normalizeText(text);
    if (!normalized) return;
    const ts = now();
    items.unshift({
      id: uid(),
      text: normalized,
      done: false,
      createdAt: ts,
      updatedAt: ts,
    });
    save();
    render();
  }

  function toggleItem(id) {
    const t = items.find((x) => x.id === id);
    if (!t) return;
    t.done = !t.done;
    t.updatedAt = now();
    save();
    render();
  }

  function deleteItem(id) {
    items = items.filter((x) => x.id !== id);
    if (editingId === id) editingId = null;
    save();
    render();
  }

  function clearDone() {
    items = items.filter((x) => !x.done);
    if (editingId && !items.some((x) => x.id === editingId)) editingId = null;
    save();
    render();
  }

  function beginEdit(id) {
    const t = items.find((x) => x.id === id);
    if (!t) return;
    editingId = id;
    render();
  }

  function commitEdit(id, nextText) {
    const t = items.find((x) => x.id === id);
    if (!t) return;
    const normalized = normalizeText(nextText);
    if (!normalized) {
      deleteItem(id);
      return;
    }
    if (t.text !== normalized) {
      t.text = normalized;
      t.updatedAt = now();
      save();
    }
    editingId = null;
    render();
  }

  function cancelEdit() {
    if (!editingId) return;
    editingId = null;
    render();
  }

  // Events
  els.form.addEventListener("submit", (e) => {
    e.preventDefault();
    addItem(els.input.value);
    els.input.value = "";
    els.input.focus();
  });

  els.clearDone.addEventListener("click", () => clearDone());

  for (const chip of els.filterChips) {
    chip.addEventListener("click", () => setFilter(chip.dataset.filter));
  }

  els.list.addEventListener("click", (e) => {
    const target = /** @type {HTMLElement} */ (e.target instanceof HTMLElement ? e.target : null);
    if (!target) return;
    const li = target.closest(".item");
    if (!li) return;
    const id = li.getAttribute("data-id");
    if (!id) return;

    const actionEl = target.closest("[data-action]");
    const action = actionEl?.getAttribute("data-action");
    if (!action) return;

    if (action === "toggle") toggleItem(id);
    if (action === "delete") deleteItem(id);
    if (action === "edit") beginEdit(id);
  });

  els.list.addEventListener("dblclick", (e) => {
    const target = /** @type {HTMLElement} */ (e.target instanceof HTMLElement ? e.target : null);
    if (!target) return;
    const li = target.closest(".item");
    if (!li) return;
    const id = li.getAttribute("data-id");
    if (!id) return;
    if (target.closest("[data-text]")) beginEdit(id);
  });

  els.list.addEventListener("keydown", (e) => {
    const target = /** @type {HTMLElement} */ (e.target instanceof HTMLElement ? e.target : null);
    if (!target) return;
    if (!editingId) return;
    const input = target.closest("[data-edit-input]");
    if (!input || !(input instanceof HTMLInputElement)) return;
    const li = input.closest(".item");
    const id = li?.getAttribute("data-id");
    if (!id) return;

    if (e.key === "Enter") {
      e.preventDefault();
      commitEdit(id, input.value);
    } else if (e.key === "Escape") {
      e.preventDefault();
      cancelEdit();
    }
  });

  // Click outside edit input to commit
  document.addEventListener("mousedown", (e) => {
    if (!editingId) return;
    const target = e.target instanceof HTMLElement ? e.target : null;
    if (!target) return;
    const editingLi = els.list.querySelector(`.item[data-id="${CSS.escape(editingId)}"]`);
    if (!editingLi) return;
    const input = editingLi.querySelector("[data-edit-input]");
    if (!input || !(input instanceof HTMLInputElement)) return;
    if (target === input || input.contains(target)) return;
    const id = editingLi.getAttribute("data-id");
    if (!id) return;
    commitEdit(id, input.value);
  });

  // Initial render
  setFilter("all");
})();
