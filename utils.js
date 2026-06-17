const crypto = require('crypto');
function generateRoomId() { return crypto.randomBytes(3).toString('hex').toUpperCase(); }
function normalizeRoomId(id) { return String(id ?? '').trim().toUpperCase(); }
function sendError(res, status, message) { return res.status(status).json({ error: message }); }
function asyncHandler(fn) { return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next); }

module.exports = { generateRoomId, normalizeRoomId, sendError, asyncHandler };