const urlParams = new URLSearchParams(window.location.search);
const roomId = urlParams.get('room');
let currentFilter = 'all'; 
let localQuestionsArray = []; 
let currentLang = 'en';
let dragSourceId = null;
let currentSortOrder = 'default';
const ORDER_STORAGE_PREFIX = 'presentation-question-order-';
let manualQuestionOrder = [];

const translations = {
    en: {
        title: "All the Questions",
        room: "Room Code: ",
        filterAll: "All Questions",
        filterPending: "Pending Only",
        filterAnswered: "Answered Only",
        timeline: "Livxzc e Timeline",
        emptyInitial: "No questions yet. Scan the QR Code to submit the first one!",
        emptyFilter: "No questions found matching this filter.",
        reorderHelp: "Drag the cards to reorder the questions as you prefer.",
        sidebarTitle: "Scan to Ask!",
        sidebarDesc: "Point your phone camera here to participate and vote in real-time.",
        btnDelete: "Delete Session",
        btnCloseScreen: "✕ Close Screen",
        projectionFooter: "Live Audience Question • EVENT Q&A APPLICATION Project",
        btnDone: "✓ Answered",
        btnProject: "📺 Project Fullscreen",
        btnDeleteCard: "🗑️ Delete",
        btnRestore: "↩ Restore Pending",
        labelAnswered: "Answered ✓",
        errorNoRoom: "<h1 style='color:#dc3545; text-align:center; margin-top:50px;'>Error: No room code specified.</h1>",
        promptPin: "🔒 Restricted Access. Please enter the 4-digit Moderator PIN:",
        alertNoPin: "Access denied. PIN is required.",
        alertRoomNotFound: "Room not found or session has expired.",
        alertWrongPin: "❌ Invalid Moderator PIN! Access denied.",
        alertConnError: "Connection error with the server.",
        confirmDeleteCard: "Are you sure you want to remove this question?",
        alertErrorDeleteCard: "Error deleting the question.",
        confirmDeleteSession: "Are you sure you want to permanently close and delete this session?",
        promptConfirmDeletePin: "Enter the 4-digit Moderator PIN to confirm:",
        alertSessionDeleted: "Session deleted."
    },
    fr: {
        title: "Toutes le Questions",
        room: "Code Salon: ",
        filterAll: "Toutes les Questions",
        filterPending: "En Attente",
        filterAnswered: "Répondues",
        timeline: "Flux en Direct",
        emptyInitial: "Aucune question pour le momento. Scannez le code QR pour soumettre la première !",
        emptyFilter: "Aucune question ne correspond a ce filtre.",
        reorderHelp: "Faites glisser les cartes pour réorganiser les questions comme vous le souhaitez.",
        sidebarTitle: "Scannez pour Poser una Question !",
        sidebarDesc: "Pointez l'appareil photo de votre téléphone ici pour participer et voter en temps réel.",
        btnDelete: "Supprimer la Session",
        btnCloseScreen: "✕ Fermer l'Écran",
        projectionFooter: "Question du Public en Direct • Projet EVENT Q&A APPLICATION",
        btnDone: "✓ Répondu",
        btnProject: "📺 Projeter Plein Écran",
        btnDeleteCard: "🗑️ Supprimer",
        btnRestore: "↩ Rétablir En Attente",
        labelAnswered: "Répondu ✓",
        errorNoRoom: "<h1 style='color:#dc3545; text-align:center; margin-top:50px;'>Erreur : Aucun code de salon spécifié.</h1>",
        promptPin: "🔒 Accès Réservé. Veuillez saisir le PIN Modérateur à 4 chiffres :",
        alertNoPin: "Accès refusé. Le PIN est obligatoire.",
        alertRoomNotFound: "Salon introuvable o session expirée.",
        alertWrongPin: "❌ Code PIN Modérateur invalide ! Accès refusé.",
        alertConnError: "Erreur de connexion avec le serveur.",
        confirmDeleteCard: "Êtes-vous sûr de vouloir supprimer cette question ?",
        alertErrorDeleteCard: "Erreur lors de la suppression de la question.",
        confirmDeleteSession: "Êtes-vous sûr de vouloir fermer et supprimer définitivement cette session ?",
        promptConfirmDeletePin: "Saisissez le PIN Modérateur à 4 chiffres pour confirmer :",
        alertSessionDeleted: "Session supprimée."
    }
};

if (!roomId) {
    document.body.innerHTML = translations[currentLang].errorNoRoom;
} else {
    checkModeratorAccess();
}

function changeLanguage(lang) {
    currentLang = lang;
    document.documentElement.lang = lang;
    
    document.getElementById('event-title').innerText = translations[lang].title;
    document.getElementById('room-display').innerText = `${translations[lang].room}${roomId.toUpperCase()}`;
    document.getElementById('filter-all').innerText = translations[lang].filterAll;
    document.getElementById('filter-pending').innerText = translations[lang].filterPending;
    document.getElementById('filter-answered').innerText = translations[lang].filterAnswered;
    document.getElementById('section-title').innerText = translations[lang].timeline;
    document.getElementById('reorder-help').innerText = translations[lang].reorderHelp;
    document.getElementById('sidebar-title').innerText = translations[lang].sidebarTitle;
    document.getElementById('sidebar-desc').innerText = translations[lang].sidebarDesc;
    document.getElementById('deleteBtn').innerText = translations[lang].btnDelete;
    document.getElementById('btn-close-screen').innerText = translations[lang].btnCloseScreen;
    document.getElementById('projection-footer-text').innerText = translations[lang].projectionFooter;

    renderQuestionsUI();
}

async function checkModeratorAccess() {
    const enteredPin = prompt(translations[currentLang].promptPin);
    
    if (!enteredPin) {
        alert(translations[currentLang].alertNoPin);
        window.location.href = 'createEvent.html';
        return;
    }

    try {
        const response = await fetch(`http://localhost:3000/api/sessions/${roomId}`);
        if (!response.ok) {
            alert(translations[currentLang].alertRoomNotFound);
            window.location.href = 'createEvent.html';
            return;
        }

        
    const session = await response.json();

    const pinDalDatabase = String(session.moderator_code).trim();
    const pinInserito = String(enteredPin).trim();

    console.log("Debug PIN - Database:", pinDalDatabase, "Inserito:", pinInserito);

    if (pinDalDatabase === pinInserito) {
        document.getElementById('room-display').innerText = `${translations[currentLang].room}${roomId.toUpperCase()}`;

        const baseUrl = "https://stinco2008.github.io/Progetto-Erasmus";

        const studentLink = `${baseUrl}/Student/Student.html?room=${roomId}`;

        console.log("Il link che lo studente aprirà è:", studentLink);

        const initQRCode = () => {
            if (typeof QRCode !== 'undefined') {
                const qrContainer = document.getElementById("qrcode");
                qrContainer.innerHTML = ""; // Pulisce il vecchio QR
                
                new QRCode(qrContainer, {
                    text: studentLink,
                    width: 180,
                    height: 180
                });
            } else {
                setTimeout(initQRCode, 100);
            }
        };
        initQRCode();

        fetchQuestions();
        setInterval(fetchQuestions, 3000); 
    } else {
        alert(translations[currentLang].alertWrongPin);
        window.location.href = 'createEvent.html';
    }

    } catch (error) {
        console.error("Security framework exception:", error);
        alert(translations[currentLang].alertConnError);
        window.location.href = 'createEvent.html';
    }
}

function setFilter(e, filterType) {
    currentFilter = filterType;
    const buttons = document.querySelectorAll('.filter-btn');
    buttons.forEach(btn => btn.classList.remove('active'));
    if (e && e.target) {
        e.target.classList.add('active');
    }
    renderQuestionsUI(); 
}

function changeSortOrder(sortValue) {
    currentSortOrder = sortValue;
    renderQuestionsUI();
}

async function fetchQuestions() {
    if (!roomId) return;
    try {
        const response = await fetch(`http://localhost:3000/api/sessions/${roomId}/moderator/questions`);
        const fetchedQuestions = await response.json();
        localQuestionsArray = mergeQuestionsWithOrder(fetchedQuestions);
        saveQuestionOrder();
        renderQuestionsUI();
    } catch (error) {
        console.error("Error executing network fetch:", error);
    }
}

function getOrderStorageKey() {
    return `${ORDER_STORAGE_PREFIX}${roomId ? roomId.toUpperCase() : 'default'}`;
}

function saveQuestionOrder() {
    if (!roomId) return;
    const order = localQuestionsArray.map(q => q.id);
    localStorage.setItem(getOrderStorageKey(), JSON.stringify(order));
}

function loadQuestionOrder() {
    if (!roomId) return [];
    try {
        const saved = localStorage.getItem(getOrderStorageKey());
        return saved ? JSON.parse(saved) : [];
    } catch (error) {
        console.warn('Unable to load question order from storage.', error);
        return [];
    }
}

function mergeQuestionsWithOrder(fetchedQuestions = []) {
    const previousOrder = localQuestionsArray.map(q => q.id);
    const previousOrderMap = new Map(previousOrder.map((id, index) => [id, index]));

    return [...fetchedQuestions].sort((a, b) => {
        const aIndex = previousOrderMap.get(a.id);
        const bIndex = previousOrderMap.get(b.id);

        if (aIndex !== undefined && bIndex !== undefined) {
            return aIndex - bIndex;
        }
        if (aIndex !== undefined) return -1;
        if (bIndex !== undefined) return 1;
        return 0;
    });
}

function sortQuestionsForDisplay(questions) {
    const normalizedQuestions = [...questions];

    if (currentSortOrder === 'manual') {
        const savedOrder = loadQuestionOrder();
        if (!savedOrder.length) return normalizedQuestions;

        const orderMap = new Map(savedOrder.map((id, index) => [id, index]));
        return normalizedQuestions.sort((a, b) => {
            const aIndex = orderMap.get(a.id);
            const bIndex = orderMap.get(b.id);

            if (aIndex !== undefined && bIndex !== undefined) {
                return aIndex - bIndex;
            }
            if (aIndex !== undefined) return -1;
            if (bIndex !== undefined) return 1;
            return 0;
        });
    }

    if (currentSortOrder === 'newest') {
        return normalizedQuestions.sort((a, b) => {
            const timeA = new Date(a.created_at || a.createdAt || 0).getTime();
            const timeB = new Date(b.created_at || b.createdAt || 0).getTime();
            return timeB - timeA;
        });
    }

    if (currentSortOrder === 'oldest') {
        return normalizedQuestions.sort((a, b) => {
            const timeA = new Date(a.created_at || a.createdAt || 0).getTime();
            const timeB = new Date(b.created_at || b.createdAt || 0).getTime();
            return timeA - timeB;
        });
    }

    if (currentSortOrder === 'likes') {
        return normalizedQuestions.sort((a, b) => (b.likes || 0) - (a.likes || 0));
    }

    return normalizedQuestions;
}

function reorderQuestions(sourceId, targetId) {
    const sourceIndex = localQuestionsArray.findIndex(q => q.id === sourceId);
    const targetIndex = localQuestionsArray.findIndex(q => q.id === targetId);

    if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return;

    const [movedQuestion] = localQuestionsArray.splice(sourceIndex, 1);
    localQuestionsArray.splice(targetIndex, 0, movedQuestion);

    saveQuestionOrder();
    renderQuestionsUI();
}

function handleDragStart(event) {
    dragSourceId = Number(event.currentTarget.dataset.questionId);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(dragSourceId));
    event.currentTarget.classList.add('dragging');
}

function handleDragOver(event) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    event.currentTarget.classList.add('drag-over');
}

function handleDrop(event) {
    event.preventDefault();
    const targetId = Number(event.currentTarget.dataset.questionId);
    if (dragSourceId && targetId && dragSourceId !== targetId) {
        reorderQuestions(dragSourceId, targetId);
    }
    event.currentTarget.classList.remove('drag-over');
}

function handleDragEnd(event) {
    document.querySelectorAll('.question-card').forEach(card => {
        card.classList.remove('dragging', 'drag-over');
    });
    dragSourceId = null;
}

function renderQuestionsUI() {
    const listContainer = document.getElementById('questions-list');
    if (!listContainer) return;
    
    let questions = [...localQuestionsArray];

    if (currentFilter === 'pending') {
        questions = questions.filter(q => q.status === 'pending' || q.status === 'highlighted');
    } else if (currentFilter === 'answered') {
        questions = questions.filter(q => q.status === 'answered');
    }

    questions = sortQuestionsForDisplay(questions);

    if (questions.length === 0) {
        const msg = currentFilter === 'all' ? translations[currentLang].emptyInitial : translations[currentLang].emptyFilter;
        listContainer.innerHTML = `<p class="empty-state">${msg}</p>`;
        return;
    }

    listContainer.innerHTML = "";
    questions.forEach(q => {
        const card = document.createElement('div');
        card.className = `question-card status-${q.status}`;
        card.draggable = true;
        card.dataset.questionId = q.id;
        card.addEventListener('dragstart', handleDragStart);
        card.addEventListener('dragover', handleDragOver);
        card.addEventListener('drop', handleDrop);
        card.addEventListener('dragend', handleDragEnd);
        
        let authorHTML = '';
        let cleanText = q.text;
        if (q.text.startsWith('[')) {
            const closeBracketIndex = q.text.indexOf(']');
            if (closeBracketIndex > 1) {
                const nickname = q.text.substring(1, closeBracketIndex);
                authorHTML = `<span class="author-tag">👤 ${nickname}</span>`;
                cleanText = q.text.substring(closeBracketIndex + 1).trim();
            }
        }

        let actionButtons = '';
        let textStyle = '';
        
        if (q.status === 'answered') {
            textStyle = 'style="text-decoration: line-through; color: #4a5568;"';
            actionButtons = `
                <span class="status-label-done">${translations[currentLang].labelAnswered}</span>
                <button class="action-btn btn-restore" onclick="updateStatus(${q.id}, 'pending')">${translations[currentLang].btnRestore}</button>
            `;
        } else {
            actionButtons = `
                <button class="action-btn btn-done" onclick="updateStatus(${q.id}, 'answered')">${translations[currentLang].btnDone}</button>
                <button class="action-btn btn-project" onclick="projectQuestion(${q.id})">${translations[currentLang].btnProject}</button>
            `;
        }

        card.innerHTML = `
            <div class="question-header">
                <div class="question-main-box">
                    ${authorHTML}
                    <p class="question-text" ${textStyle}>${cleanText}</p>
                </div>
                <span class="likes-badge">👍 ${q.likes}</span>
            </div>
            <div class="card-actions">
                ${actionButtons}
                <button class="action-btn btn-del" onclick="deleteQuestion(${q.id})">${translations[currentLang].btnDeleteCard}</button>
            </div>
        `;
        listContainer.appendChild(card);
    });
}

async function updateStatus(questionId, newStatus) {
    try {
        const response = await fetch(`http://localhost:3000/api/questions/${questionId}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus })
        });
        if (response.ok) {
            fetchQuestions();
            return true;
        }
        return false;
    } catch (error) {
        console.error("Network infrastructure exception:", error);
        return false;
    }
}

async function deleteQuestion(questionId) {
    if (!confirm(translations[currentLang].confirmDeleteCard)) return;
    try {
        const response = await fetch(`http://localhost:3000/api/questions/${questionId}`, {
            method: 'DELETE'
        });
        if (response.ok) {
            fetchQuestions();
        } else {
            alert(translations[currentLang].alertErrorDeleteCard);
        }
    } catch (error) {
        console.error("Network error execution:", error);
    }
}

async function projectQuestion(questionId) {
    const targetQuestion = localQuestionsArray.find(q => q.id === questionId);
    let questionText = targetQuestion ? targetQuestion.text : "Question Text Empty";
    
    if (questionText.startsWith('[')) {
        const closeBracketIndex = questionText.indexOf(']');
        if (closeBracketIndex > 1) {
            questionText = questionText.substring(closeBracketIndex + 1).trim();
        }
    }
    
    document.getElementById('projectedText').innerText = questionText;
    document.getElementById('projectionView').style.display = 'flex';

    updateStatus(questionId, 'highlighted');
}

function closeProjection() {
    document.getElementById('projectionView').style.display = 'none';
}

document.getElementById('deleteBtn').addEventListener('click', async () => {
    const confirmDelete = confirm(translations[currentLang].confirmDeleteSession);
    if (!confirmDelete) return;

    const pin = prompt(translations[currentLang].promptConfirmDeletePin);
    if (!pin) return;

    try {
        const response = await fetch(`http://localhost:3000/api/sessions/${roomId}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pin: pin })
        });
        const data = await response.json();
        if (response.ok) {
            alert(translations[currentLang].alertSessionDeleted);
            window.location.href = 'createEvent.html'; 
        } else {
            alert("Error: " + data.error);
        }
    } catch (error) {
        console.error("Deletion cycle failure:", error);
    }
});