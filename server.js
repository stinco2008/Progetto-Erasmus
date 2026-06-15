const express = require('express');
const crypto = require('crypto');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');

const app = express();
const prisma = new PrismaClient();

app.use(cors());
app.use(express.json());

const VALID_QUESTION_STATUSES = ['pending', 'highlighted', 'answered'];

function normalizeRoomId(id) {
    return String(id ?? '').trim().toUpperCase();
}

function generateRoomId() {
    return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function sendError(res, status, message) {
    return res.status(status).json({ error: message });
}

function asyncHandler(handler) {
    return (req, res, next) => {
        Promise.resolve(handler(req, res, next)).catch(next);
    };
}

// 1. GESTIONE SESSIONI

app.post('/api/sessions', asyncHandler(async (req, res) => {
    const { event_name, pin } = req.body;

    if (!event_name || !pin) {
        return sendError(res, 400, "Il nome dell'evento e il PIN sono obbligatori.");
    }

    const roomId = generateRoomId();
    const normalizedName = String(event_name).trim();

    const newSession = await prisma.session.create({
        data: {
            id: roomId,
            event_name: normalizedName,
            moderator_code: String(pin).trim(),
            active: true
        }
    });

    res.status(201).json(newSession);
}));

app.get('/api/sessions/:id', asyncHandler(async (req, res) => {
    const id = normalizeRoomId(req.params.id);

    const session = await prisma.session.findUnique({
        where: { id }
    });

    if (!session) {
        return sendError(res, 404, 'Stanza non trovata.');
    }

    res.json(session);
}));

app.delete('/api/sessions/:id', asyncHandler(async (req, res) => {
    const id = normalizeRoomId(req.params.id);
    const pin = String(req.body?.pin ?? '').trim();

    if (!pin) {
        return sendError(res, 400, 'Il PIN del moderatore è obbligatorio.');
    }

    const session = await prisma.session.findUnique({
        where: { id }
    });

    if (!session) {
        return sendError(res, 404, 'Stanza non trovata.');
    }

    if (session.moderator_code !== pin) {
        return sendError(res, 401, 'PIN Moderatore non valido.');
    }

    await prisma.session.delete({
        where: { id }
    });

    res.json({ message: 'Sessione eliminata con successo.' });
}));

// 2. GESTIONE DOMANDE

app.post('/api/questions', asyncHandler(async (req, res) => {
    const content = String(req.body?.content ?? '').trim();
    const sessionId = normalizeRoomId(req.body?.session_id);

    if (!content || !sessionId) {
        return sendError(res, 400, 'Contenuto della domanda e ID sessione sono richiesti.');
    }

    const session = await prisma.session.findUnique({
        where: { id: sessionId }
    });

    if (!session || !session.active) {
        return sendError(res, 404, 'La sessione non esiste o non è più attiva.');
    }

    const newQuestion = await prisma.question.create({
        data: {
            text: content,
            session_id: sessionId,
            status: 'pending'
        }
    });

    res.status(201).json(newQuestion);
}));

app.get('/api/sessions/:roomId/questions', asyncHandler(async (req, res) => {
    const roomId = normalizeRoomId(req.params.roomId);

    const questions = await prisma.question.findMany({
        where: {
            session_id: roomId,
            status: { in: ['pending', 'highlighted'] }
        },
        orderBy: [
            { status: 'desc' },
            { likes: 'desc' },
            { created_at: 'asc' }
        ]
    });

    res.json(questions);
}));

app.get('/api/sessions/:roomId/moderator/questions', asyncHandler(async (req, res) => {
    const roomId = normalizeRoomId(req.params.roomId);

    const questions = await prisma.question.findMany({
        where: { session_id: roomId },
        orderBy: [
            { status: 'desc' },
            { likes: 'desc' },
            { created_at: 'asc' }
        ]
    });

    res.json(questions);
}));

app.post('/api/questions/:id/upvote', asyncHandler(async (req, res) => {
    const questionId = Number(req.params.id);

    if (!Number.isInteger(questionId) || questionId <= 0) {
        return sendError(res, 400, 'ID domanda non valido.');
    }

    const existingQuestion = await prisma.question.findUnique({
        where: { id: questionId }
    });

    if (!existingQuestion) {
        return sendError(res, 404, 'Domanda non trovata.');
    }

    const updatedQuestion = await prisma.question.update({
        where: { id: questionId },
        data: {
            likes: { increment: 1 }
        }
    });

    res.json(updatedQuestion);
}));

app.put('/api/questions/:id/status', asyncHandler(async (req, res) => {
    const questionId = Number(req.params.id);
    const status = String(req.body?.status ?? '').trim().toLowerCase();

    if (!Number.isInteger(questionId) || questionId <= 0) {
        return sendError(res, 400, 'ID domanda non valido.');
    }

    if (!VALID_QUESTION_STATUSES.includes(status)) {
        return sendError(res, 400, 'Parametri di aggiornamento dello stato non validi.');
    }

    if (status === 'highlighted') {
        const currentQuestion = await prisma.question.findUnique({
            where: { id: questionId }
        });

        if (currentQuestion) {
            await prisma.question.updateMany({
                where: {
                    session_id: currentQuestion.session_id,
                    status: 'highlighted'
                },
                data: {
                    status: 'pending'
                }
            });
        }
    }

    const updatedQuestion = await prisma.question.update({
        where: { id: questionId },
        data: { status }
    });

    res.json(updatedQuestion);
}));

app.delete('/api/questions/:id', asyncHandler(async (req, res) => {
    const questionId = Number(req.params.id);

    if (!Number.isInteger(questionId) || questionId <= 0) {
        return sendError(res, 400, 'ID non valido.');
    }

    await prisma.question.delete({
        where: { id: questionId }
    });

    res.json({ message: 'Domanda eliminata con successo.' });
}));

// 3. PULIZIA SESSIONI VECCHIE

async function deleteOldSessions() {
    try {
        const ventiquattroOreFa = new Date(Date.now() - 24 * 60 * 60 * 1000);

        const result = await prisma.session.deleteMany({
            where: {
                created_at: {
                    lt: ventiquattroOreFa
                }
            }
        });

        if (result.count > 0) {
            console.log(`Pulizia automatica: eliminate ${result.count} sessioni scadute (più vecchie di 24 ore).`);
        }
    } catch (error) {
        console.error('Errore durante la pulizia automatica:', error);
    }
}

setInterval(deleteOldSessions, 60000);

// 4. GESTIONE ERRORI

app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'Errore interno del server.' });
});

// 5. AVVIO SERVER

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`EVENT Q&A APPLICATION Backend running on http://localhost:${PORT}`);
});

process.on('SIGINT', async () => {
    await prisma.$disconnect();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    await prisma.$disconnect();
    process.exit(0);
});