import { deleteTask, getTask, updateTask } from '../../../lib/tasksStore';
import { validateTitle, normalizeDescription } from '../../../lib/validation';

export default function handler(req, res) {
  const {
    query: { id },
    method,
  } = req;

  if (!id || typeof id !== 'string') {
    res.status(400).json({ error: 'Invalid id' });
    return;
  }

  if (method === 'PATCH' || method === 'PUT') {
    const existing = getTask(id);
    if (!existing) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }
    const { title, description, done } = req.body || {};

    const updates = {};
    if (typeof done !== 'undefined') {
      if (typeof done !== 'boolean') {
        res.status(400).json({ error: 'done must be a boolean' });
        return;
      }
      updates.done = done;
    }
    if (typeof title !== 'undefined') {
      const v = validateTitle(title);
      if (!v.valid) {
        res.status(400).json({ error: v.message });
        return;
      }
      updates.title = v.value;
    }
    if (typeof description !== 'undefined') {
      updates.description = normalizeDescription(description);
    }

    if (Object.keys(updates).length === 0) {
      res.status(400).json({ error: 'No valid fields to update' });
      return;
    }

    const updated = updateTask(id, updates);
    res.status(200).json({ task: updated });
    return;
  }

  if (method === 'DELETE') {
    const ok = deleteTask(id);
    if (!ok) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }
    res.status(204).end();
    return;
  }

  res.setHeader('Allow', 'PATCH, PUT, DELETE');
  res.status(405).json({ error: 'Method not allowed' });
}

