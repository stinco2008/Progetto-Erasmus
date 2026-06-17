const express = require('express');
const router = express.Router();
const { prisma } = require('../db');
const { generateRoomId, normalizeRoomId, sendError, asyncHandler } = require('../utils'); // Vedi punto 4

router.post('/', asyncHandler(async (req, res) => {
    const { event_name, pin } = req.body;
    if (!event_name || !pin) return sendError(res, 400, "Nome evento e PIN obbligatori.");
    
    const roomId = generateRoomId();
    const newSession = await prisma.session.create({
        data: { id: roomId, event_name: String(event_name).trim(), moderator_code: String(pin).trim(), active: true }
    });
    res.status(201).json(newSession);
}));

router.get('/:id', asyncHandler(async (req, res) => {
    const session = await prisma.session.findUnique({ where: { id: normalizeRoomId(req.params.id) } });
    if (!session) return sendError(res, 404, 'Stanza non trovata.');
    res.json(session);
}));

router.get('/:id/questions', asyncHandler(async (req, res) => {
    const sessionId = normalizeRoomId(req.params.id);
    const session = await prisma.session.findUnique({ where: { id: sessionId } });
    if (!session) return sendError(res, 404, 'Stanza non trovata.');

    const questions = await prisma.question.findMany({
        where: { session_id: sessionId },
        orderBy: { created_at: 'asc' }
    });
    res.json(questions);
}));

router.get('/:id/moderator/questions', asyncHandler(async (req, res) => {
    const sessionId = normalizeRoomId(req.params.id);
    const session = await prisma.session.findUnique({ where: { id: sessionId } });
    if (!session) return sendError(res, 404, 'Stanza non trovata.');

    const questions = await prisma.question.findMany({
        where: { session_id: sessionId },
        orderBy: { created_at: 'asc' }
    });
    res.json(questions);
}));

router.delete('/:id', asyncHandler(async (req, res) => {
    const session = await prisma.session.findUnique({ where: { id: normalizeRoomId(req.params.id) } });
    if (!session || session.moderator_code !== String(req.body?.pin ?? '').trim()) {
        return sendError(res, 401, 'PIN non valido.');
    }
    await prisma.session.delete({ where: { id: session.id } });
    res.json({ message: 'Sessione eliminata.' });
}));

module.exports = router;