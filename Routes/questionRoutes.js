// routes/questionRoutes.js
const express = require('express');
const router = express.Router();
const { prisma } = require('../db');
const { normalizeRoomId, sendError, asyncHandler } = require('../utils');

const VALID_QUESTION_STATUSES = ['pending', 'highlighted', 'answered'];

// 1. POST: Creazione domanda
router.post('/', asyncHandler(async (req, res) => {
    const { content, session_id } = req.body;
    if (!content || !session_id) return sendError(res, 400, 'Dati mancanti.');
    
    const newQuestion = await prisma.question.create({
        data: { 
            text: String(content).trim(), 
            session_id: normalizeRoomId(session_id), 
            status: 'pending' 
        }
    });
    res.status(201).json(newQuestion);
}));

// 2. PATCH: Upvote
router.patch('/:id/upvote', asyncHandler(async (req, res) => {
    const updated = await prisma.question.update({
        where: { id: Number(req.params.id) },
        data: { likes: { increment: 1 } }
    });
    res.json(updated);
}));

router.post('/:id/upvote', asyncHandler(async (req, res) => {
    const updated = await prisma.question.update({
        where: { id: Number(req.params.id) },
        data: { likes: { increment: 1 } }
    });
    res.json(updated);
}));

// 3. PUT: Cambio stato
router.put('/:id/status', asyncHandler(async (req, res) => {
    const questionId = Number(req.params.id);
    const status = String(req.body?.status ?? '').trim().toLowerCase();

    if (!Number.isInteger(questionId) || questionId <= 0 || !VALID_QUESTION_STATUSES.includes(status)) {
        return sendError(res, 400, 'Dati non validi.');
    }

    if (status === 'highlighted') {
        const currentQuestion = await prisma.question.findUnique({ where: { id: questionId } });
        if (currentQuestion) {
            await prisma.question.updateMany({
                where: { session_id: currentQuestion.session_id, status: 'highlighted' },
                data: { status: 'pending' }
            });
        }
    }

    const updatedQuestion = await prisma.question.update({
        where: { id: questionId },
        data: { status }
    });
    res.json(updatedQuestion);
}));

// 4. DELETE: Cancellazione
router.delete('/:id', asyncHandler(async (req, res) => {
    const questionId = Number(req.params.id);
    if (!Number.isInteger(questionId) || questionId <= 0) return sendError(res, 400, 'ID non valido.');

    await prisma.question.delete({ where: { id: questionId } });
    res.json({ message: 'Domanda eliminata con successo.' });
}));

module.exports = router;