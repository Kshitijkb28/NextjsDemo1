import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';

const STATUS = ['all', 'active', 'completed'];

function useDebouncedCallback(cb, delay) {
  const timer = useRef(null);
  return (...args) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => cb(...args), delay);
  };
}

export default function Home() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');

  const [status, setStatus] = useState('all');
  const [q, setQ] = useState('');

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [message, setMessage] = useState('');

  // Initialize from URL on first render when router is ready
  useEffect(() => {
    if (!router.isReady) return;
    const { status: qsStatus, q: qsQ } = router.query;
    const s = typeof qsStatus === 'string' && STATUS.includes(qsStatus) ? qsStatus : 'all';
    const search = typeof qsQ === 'string' ? qsQ : '';
    setStatus(s);
    setQ(search);
  }, [router.isReady]);

  const updateQuery = (next = {}) => {
    const query = {};
    if ((next.status ?? status) && (next.status ?? status) !== 'all') query.status = next.status ?? status;
    if ((next.q ?? q)) query.q = next.q ?? q;
    router.push({ pathname: '/', query }, undefined, { shallow: true });
  };

  async function fetchTasks() {
    setLoading(true);
    setListError('');
    try {
      const params = new URLSearchParams();
      if (status && status !== 'all') params.set('status', status);
      if (q) params.set('q', q);
      const url = '/api/tasks' + (params.toString() ? `?${params.toString()}` : '');
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load tasks');
      setTasks(data.tasks || []);
    } catch (err) {
      setListError(err.message || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!router.isReady) return;
    fetchTasks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.isReady, status, q]);

  const debouncedQuery = useDebouncedCallback((text) => {
    updateQuery({ q: text });
  }, 300);

  async function handleCreate(e) {
    e.preventDefault();
    setFormError('');
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'Unable to add task');
        return;
      }
      setTitle('');
      setDescription('');
      setMessage('Task added');
      setTimeout(() => setMessage(''), 1800);
      await fetchTasks();
    } catch (err) {
      setFormError(err.message || 'Unable to add task');
    }
  }

  async function toggleTask(task) {
    const newDone = !task.done;
    // optimistic
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, done: newDone } : t)));
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ done: newDone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update');
      setMessage(newDone ? 'Task marked completed' : 'Task marked active');
      setTimeout(() => setMessage(''), 1500);
      await fetchTasks();
    } catch (err) {
      // revert
      setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, done: task.done } : t)));
      alert(err.message || 'Failed to update');
    }
  }

  async function deleteTask(id) {
    const prev = tasks;
    setTasks((p) => p.filter((t) => t.id !== id));
    try {
      const res = await fetch(`/api/tasks/${id}`, { method: 'DELETE' });
      if (res.status === 204) {
        setMessage('Task deleted');
        setTimeout(() => setMessage(''), 1500);
        return;
      }
      const data = await res.json();
      throw new Error(data.error || 'Failed to delete');
    } catch (err) {
      setTasks(prev);
      alert(err.message || 'Failed to delete');
    } finally {
      fetchTasks();
    }
  }

  return (
    <div className="container">
      <h1 className="title">Mini Task Tracker</h1>
      <p className="subtle">Create, search, filter, toggle, and delete tasks.</p>

      {message ? (
        <div className="message" role="status" aria-live="polite">{message}</div>
      ) : null}

      <div className="spacer" />

      <section className="panel" aria-labelledby="create-heading">
        <h2 id="create-heading" className="sr-only">Create task</h2>
        <form onSubmit={handleCreate} className="col" noValidate>
          <div className="form-grid">
            <div className="col">
              <label htmlFor="title">Title</label>
              <input
                id="title"
                type="text"
                placeholder="e.g., Review PR #42"
                value={title}
                maxLength={100}
                onChange={(e) => setTitle(e.target.value)}
                required
                aria-invalid={!!formError}
                aria-describedby={formError ? 'title-error' : undefined}
              />
              {formError ? (
                <div id="title-error" className="error">{formError}</div>
              ) : null}
            </div>
            <div className="col">
              <label htmlFor="description">Description (optional)</label>
              <textarea
                id="description"
                placeholder="Short details..."
                rows={1}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="col" style={{ justifyContent: 'end' }}>
              <label className="sr-only" htmlFor="create-btn">Create</label>
              <button id="create-btn" type="submit" className="btn">Add Task</button>
            </div>
          </div>
        </form>
      </section>

      <div className="spacer" />

      <section className="panel" aria-labelledby="filters-heading">
        <h2 id="filters-heading" className="sr-only">Filters and search</h2>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div role="tablist" aria-label="Filter tasks" className="tabs">
            {STATUS.map((s) => (
              <button
                key={s}
                role="tab"
                className="tab"
                aria-selected={status === s}
                onClick={() => {
                  setStatus(s);
                  updateQuery({ status: s });
                }}
                type="button"
              >
                {s[0].toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
          <div style={{ minWidth: 240, flex: 1, maxWidth: 360 }}>
            <label htmlFor="search" className="sr-only">Search</label>
            <input
              id="search"
              type="search"
              placeholder="Search title or description"
              value={q}
              onChange={(e) => {
                const text = e.target.value;
                setQ(text);
                debouncedQuery(text);
              }}
            />
          </div>
        </div>
      </section>

      <div className="spacer" />

      <section aria-labelledby="list-heading">
        <h2 id="list-heading" className="sr-only">Task list</h2>
        {listError ? (
          <div className="message error" role="alert">{listError}</div>
        ) : null}
        {loading ? (
          <div className="subtle">Loading tasks…</div>
        ) : tasks.length === 0 ? (
          <div className="subtle">No tasks found. Add a task to get started.</div>
        ) : (
          <div className="tasks">
            {tasks.map((t) => (
              <div key={t.id} className="task-item">
                <div>
                  <label className="sr-only" htmlFor={`toggle-${t.id}`}>Toggle done</label>
                  <input
                    id={`toggle-${t.id}`}
                    type="checkbox"
                    checked={t.done}
                    onChange={() => toggleTask(t)}
                    aria-checked={t.done}
                  />
                </div>
                <div>
                  <div className={`task-title ${t.done ? 'done' : ''}`}>{t.title}</div>
                  {t.description ? <div className="task-desc">{t.description}</div> : null}
                  <div className="task-meta">Created {new Date(t.createdAt).toLocaleString()}</div>
                </div>
                <div>
                  <button className="btn btn-danger" onClick={() => deleteTask(t.id)} aria-label={`Delete ${t.title}`}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

