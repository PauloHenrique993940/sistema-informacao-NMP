// Shared request body validation helpers for API routes.
const MAX_FIELD_LENGTH = 4000;

async function parseJsonBody(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return { error: 'Requisição inválida.' };
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Requisição inválida.' };
  }
  return { body };
}

function isValidValue(value) {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value.length <= MAX_FIELD_LENGTH;
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value === 'boolean') return true;
  return false;
}

function validateFields(body, fieldNames) {
  return fieldNames.every((field) => isValidValue(body[field]));
}

module.exports = { parseJsonBody, isValidValue, validateFields, MAX_FIELD_LENGTH };
