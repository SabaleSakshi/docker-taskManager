import { useEffect, useMemo, useState } from "react";
import "./App.css";

const formatTimestamp = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString();
};

const parseErrorMessage = async (res) => {
  try {
    const data = await res.json();
    if (data?.error) return data.error;
  } catch {
    // ignore
  }
  return `Request failed (${res.status})`;
};

const apiRequest = async (path, options) => {
  const res = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
  });

  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }

  // Some endpoints return no JSON payload.
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return res.json();
  }

  return null;
};

function App() {
  const [items, setItems] = useState([]);
  const [name, setName] = useState("");
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setError("");

    apiRequest("/api/items")
      .then((data) => {
        if (!isMounted) return;
        setItems(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err?.message || "Failed to load tasks");
      })
      .finally(() => {
        if (!isMounted) return;
        setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const selectedCount = selectedIds.size;
  const hasItems = items.length > 0;

  const selectedLabel = useMemo(() => {
    if (selectedCount === 0) return "";
    return `${selectedCount} selected`;
  }, [selectedCount]);

  const resetEditState = () => {
    setEditingId(null);
    setEditingName("");
  };

  const addItem = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;

    setIsSaving(true);
    setError("");
    try {
      const created = await apiRequest("/api/items", {
        method: "POST",
        body: JSON.stringify({ name: trimmed }),
      });
      if (created) {
        setItems((prev) => [created, ...prev]);
      }
      setName("");
    } catch (err) {
      setError(err?.message || "Failed to add task");
    } finally {
      setIsSaving(false);
    }
  };

  const startEdit = (item) => {
    resetEditState();
    setEditingId(item._id);
    setEditingName(item.name || "");
  };

  const saveEdit = async (id) => {
    const trimmed = editingName.trim();
    if (!trimmed) return;

    setIsSaving(true);
    setError("");
    try {
      const updated = await apiRequest(`/api/items/${id}`, {
        method: "PUT",
        body: JSON.stringify({ name: trimmed }),
      });

      if (updated) {
        setItems((prev) => prev.map((it) => (it._id === id ? updated : it)));
      }
      resetEditState();
    } catch (err) {
      setError(err?.message || "Failed to update task");
    } finally {
      setIsSaving(false);
    }
  };

  const deleteOne = async (id) => {
    setIsSaving(true);
    setError("");
    try {
      await apiRequest(`/api/items/${id}`, { method: "DELETE" });
      setItems((prev) => prev.filter((it) => it._id !== id));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      if (editingId === id) resetEditState();
    } catch (err) {
      setError(err?.message || "Failed to delete task");
    } finally {
      setIsSaving(false);
    }
  };

  const toggleSelected = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const deleteSelected = async () => {
    if (selectedCount === 0) return;
    const confirmed = window.confirm(
      `Delete ${selectedCount} selected task(s)? This cannot be undone.`,
    );
    if (!confirmed) return;

    setIsSaving(true);
    setError("");
    const ids = Array.from(selectedIds);
    try {
      await apiRequest("/api/items", {
        method: "DELETE",
        body: JSON.stringify({ ids }),
      });

      setItems((prev) => prev.filter((it) => !selectedIds.has(it._id)));
      setSelectedIds(new Set());
      if (editingId && selectedIds.has(editingId)) resetEditState();
    } catch (err) {
      setError(err?.message || "Failed to delete selected tasks");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="tm">
      <header className="tm__header">
        <div>
          <h1 className="tm__title">Task Manager</h1>
          <p className="tm__subtitle">Add, edit, and manage tasks.</p>
        </div>
        <div className="tm__meta">
          <span className="tm__pill">
            {hasItems ? `${items.length} tasks` : "No tasks"}
          </span>
        </div>
      </header>

      <section className="tm__card">
        <form
          className="tm__form"
          onSubmit={(e) => {
            e.preventDefault();
            addItem();
          }}
        >
          <label className="tm__label" htmlFor="taskName">
            Task name
          </label>
          <div className="tm__formRow">
            <input
              id="taskName"
              className="tm__input"
              value={name}
              placeholder="e.g. Review PR, Pay bills, Study"
              onChange={(e) => setName(e.target.value)}
              disabled={isSaving}
            />
            <button
              className="tm__btn tm__btn--primary"
              type="submit"
              disabled={isSaving || !name.trim()}
            >
              Add task
            </button>
          </div>
        </form>

        <div className="tm__toolbar">
          <div className="tm__toolbarLeft">
            {selectedCount > 0 ? (
              <span className="tm__toolbarText">{selectedLabel}</span>
            ) : (
              <span className="tm__toolbarText">
                Select tasks to delete multiple
              </span>
            )}
          </div>
          <div className="tm__toolbarRight">
            <button
              className="tm__btn tm__btn--danger"
              type="button"
              onClick={deleteSelected}
              disabled={isSaving || selectedCount === 0}
            >
              Delete selected
            </button>
          </div>
        </div>

        {error ? <div className="tm__error">{error}</div> : null}

        {isLoading ? (
          <div className="tm__empty">Loading…</div>
        ) : items.length === 0 ? (
          <div className="tm__empty">No tasks yet. Add one above.</div>
        ) : (
          <ul className="tm__list">
            {items.map((item) => {
              const isSelected = selectedIds.has(item._id);
              const isEditing = editingId === item._id;
              const timestamp = formatTimestamp(item.createdAt);

              return (
                <li
                  key={item._id}
                  className={
                    isSelected ? "tm__item tm__item--selected" : "tm__item"
                  }
                >
                  <div className="tm__itemLeft">
                    <input
                      aria-label="Select task"
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelected(item._id)}
                      disabled={isSaving}
                    />
                    <div className="tm__itemBody">
                      {isEditing ? (
                        <input
                          className="tm__input tm__input--inline"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          disabled={isSaving}
                        />
                      ) : (
                        <div className="tm__itemTitle">{item.name}</div>
                      )}
                      {timestamp ? (
                        <div className="tm__itemMeta">Created: {timestamp}</div>
                      ) : null}
                    </div>
                  </div>

                  <div className="tm__itemActions">
                    {isEditing ? (
                      <>
                        <button
                          className="tm__btn tm__btn--primary tm__btn--small"
                          type="button"
                          onClick={() => saveEdit(item._id)}
                          disabled={isSaving || !editingName.trim()}
                        >
                          Save
                        </button>
                        <button
                          className="tm__btn tm__btn--ghost tm__btn--small"
                          type="button"
                          onClick={resetEditState}
                          disabled={isSaving}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          className="tm__btn tm__btn--ghost tm__btn--small"
                          type="button"
                          onClick={() => startEdit(item)}
                          disabled={isSaving}
                        >
                          Edit
                        </button>
                        <button
                          className="tm__btn tm__btn--danger tm__btn--small"
                          type="button"
                          onClick={() => deleteOne(item._id)}
                          disabled={isSaving}
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <footer className="tm__footer">
        <span>Tip: select multiple tasks, then delete.</span>
      </footer>
    </div>
  );
}

export default App;
