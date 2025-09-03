export function normalizeTitle(input = '') {
  return String(input).trim().replace(/\s+/g, ' ');
}

export function validateTitle(input) {
  const value = normalizeTitle(input);
  if (!value) {
    return { valid: false, message: 'Title is required.' };
  }
  if (value.length > 100) {
    return { valid: false, message: 'Title must be 100 characters or fewer.' };
  }
  return { valid: true, value };
}

export function normalizeDescription(input = '') {
  return String(input).trim();
}

