import mongoose from 'mongoose';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);
export function objectId(value) {
  if (typeof value !== 'string' || !mongoose.isObjectIdOrHexString(value))
    throw new HttpError(400, 'Invalid record ID');
  return value;
}
export function text(value, name, { optional = false, max = 200, empty = false } = {}) {
  if (value === undefined && optional) return undefined;
  if (typeof value !== 'string' || value.length > max || (!empty && !value.trim()))
    throw new HttpError(400, `Invalid ${name}`);
  return value.trim();
}
export function email(value) {
  const result = text(value, 'email', { max: 254 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result)) throw new HttpError(400, 'Invalid email');
  return result;
}
export function phone(value) {
  const result = text(value, 'phone number', { max: 25 });
  if (!/^\+?[0-9 ()-]{7,25}$/.test(result)) throw new HttpError(400, 'Invalid phone number');
  return result;
}
export function number(value, name, { min = 0, max = 1000000, integer = false } = {}) {
  if (!['string', 'number'].includes(typeof value) || String(value).trim() === '')
    throw new HttpError(400, `Invalid ${name}`);
  const result = Number(value);
  if (
    !Number.isFinite(result) ||
    result < min ||
    result > max ||
    (integer && !Number.isInteger(result))
  )
    throw new HttpError(400, `Invalid ${name}`);
  return result;
}
export function list(value, name) {
  const items = typeof value === 'string' ? value.split(',') : value;
  if (!Array.isArray(items) || items.length > 50) throw new HttpError(400, `Invalid ${name}`);
  return [
    ...new Set(items.map((item) => text(item, name, { max: 200, empty: true })).filter(Boolean)),
  ];
}
export function pagination(query) {
  const page = number(query.page ?? 1, 'page', { min: 1, max: 100000, integer: true });
  const limit = number(query.limit ?? 20, 'limit', { min: 1, max: 100, integer: true });
  return { page, limit, skip: (page - 1) * limit };
}
export const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function pageInfo(page, limit, total) {
  return { page, limit, total, pages: Math.ceil(total / limit) };
}
export function errorHandler(error, req, res, _next) {
  if (res.headersSent) return _next(error);
  let status = error.status || 500;
  let message = error.message;
  if (error.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON body';
  }
  if (error.code === 11000) {
    status = 409;
    message = 'A record with these details already exists';
  }
  if (['ValidationError', 'CastError'].includes(error.name)) {
    status = 400;
    message = 'Invalid record data';
  }
  if (error.name === 'MulterError') {
    status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    message = 'Upload rejected: use one file up to 5 MB';
  }
  if (status >= 500) {
    if (req.app.locals.config.production) console.error('Request failed', error.name);
    if (status !== 503 || !(error instanceof HttpError))
      message = 'Something went wrong. Please try again.';
  }
  res.status(status).json({ success: false, message });
}
