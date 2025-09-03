// JSON file-backed task store (persists during runtime)
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'tasks.json');

let tasks = [];
let loaded = false;

function ensureDir() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  } catch {}
}

function loadFromDisk() {
  if (loaded) return;
  ensureDir();
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw || '[]');
      if (Array.isArray(parsed)) tasks = parsed;
      else tasks = [];
    } else {
      tasks = [];
      fs.writeFileSync(DATA_FILE, '[]', 'utf8');
    }
  } catch {
    tasks = [];
  } finally {
    loaded = true;
  }
}

function saveToDisk() {
  try {
    ensureDir();
    const tmp = DATA_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(tasks, null, 2), 'utf8');
    fs.renameSync(tmp, DATA_FILE);
  } catch {
    // Best-effort persistence; ignore write errors for this demo
  }
}

function newId() {
  return 't_' + Math.random().toString(36).slice(2, 10);
}

export function listTasks({ status = 'all', q = '' } = {}) {
  loadFromDisk();
  const query = String(q || '').toLowerCase();
  let res = tasks.slice();
  if (status === 'active') res = res.filter((t) => !t.done);
  if (status === 'completed') res = res.filter((t) => t.done);
  if (query) {
    res = res.filter(
      (t) =>
        (t.title && t.title.toLowerCase().includes(query)) ||
        (t.description && t.description.toLowerCase().includes(query))
    );
  }
  res.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  return res;
}

export function createTask({ title, description = '' }) {
  loadFromDisk();
  const now = new Date().toISOString();
  const task = { id: newId(), title, description, done: false, createdAt: now };
  tasks.unshift(task);
  saveToDisk();
  return task;
}

export function getTask(id) {
  loadFromDisk();
  return tasks.find((t) => t.id === id) || null;
}

export function updateTask(id, updates) {
  loadFromDisk();
  const idx = tasks.findIndex((t) => t.id === id);
  if (idx === -1) return null;
  tasks[idx] = { ...tasks[idx], ...updates };
  saveToDisk();
  return tasks[idx];
}

export function deleteTask(id) {
  loadFromDisk();
  const idx = tasks.findIndex((t) => t.id === id);
  if (idx === -1) return false;
  tasks.splice(idx, 1);
  saveToDisk();
  return true;
}
