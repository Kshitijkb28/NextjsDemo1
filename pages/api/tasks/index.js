import { listTasks, createTask } from '../../../lib/tasksStore';
import { validateTitle, normalizeDescription } from '../../../lib/validation';

const ALLOWED_STATUS = new Set(['all', 'active', 'completed']);

export default function handler(req, res) {
  if (req.method === 'GET') {
    const { status = 'all', q = '' } = req.query;
    const s = typeof status === 'string' && ALLOWED_STATUS.has(status) ? status : 'all';
    const tasks = listTasks({ status: s, q: typeof q === 'string' ? q : '' });
    res.status(200).json({ tasks });
    return;
  }

  if (req.method === 'POST') {
    const { title, description = '' } = req.body || {};
    const validated = validateTitle(title);
    if (!validated.valid) {
      res.status(400).json({ error: validated.message });
      return;
    }
    const task = createTask({ title: validated.value, description: normalizeDescription(description) });
    res.status(201).json({ task });
    return;
  }

  res.setHeader('Allow', 'GET, POST');
  res.status(405).json({ error: 'Method not allowed' });
}

