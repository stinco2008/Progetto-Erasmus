const urlParams = new URLSearchParams(window.location.search);
const roomId = urlParams.get('room');
let currentLang = 'en';
let votedQuestions = JSON.parse(localStorage.getItem('voted_' + roomId) || '[]');

const translations = {
    en: {
        title: "Ask the Speaker",
        lblName: "Your Name / Nickname (Required)",
        lblMsg: "Your Question",
        placeholderName: "e.g., Alex",
        placeholderMsg: "Type your question here...",
        btnSubmit: "Send Question",
        timeline: "Live Questions",
        empty: "No active questions yet. Be the first to ask!",
        errorNoRoom: "<div class='noscript-alert'>Error: No room code specified.</div>",
        alertSuccess: "Question sent successfully!",
        alertError: "Error sending your question.",
        anonymous: "Anonymous"
    },
    fr: {
        title: "Poser une Question",
        lblName: "Votre Nom / Pseudo (Requis)",
        lblMsg: "Votre Question",
        placeholderName: "ex: Alex",
        placeholderMsg: "Écrivez votre question ici...",
        btnSubmit: "Envoyer la Question",
        timeline: "Questions en Direct",
        empty: "Aucune question active. Soyez le premier à en poser une !",
        errorNoRoom: "<div class='noscript-alert'>Erreur : Aucun code de salon spécifié.</div>",
        alertSuccess: "Question envoyée avec succès !",
        alertError: "Erreur lors de l'envoi de la question.",
        anonymous: "Anonyme"
    }
};

if (!roomId) {
    document.body.innerHTML = translations[currentLang].errorNoRoom;
} else {
    document.getElementById('room-display').innerText = roomId.toUpperCase();
    setInterval(fetchActiveQuestions, 3000);
    fetchActiveQuestions();
}

function changeLanguage(lang) {
    currentLang = lang;
    document.documentElement.lang = lang;
    document.getElementById('txt-title').innerText = translations[lang].title;
    document.getElementById('lbl-name').innerText = translations[lang].lblName;
    document.getElementById('lbl-msg').innerText = translations[lang].lblMsg;
    document.getElementById('nicknameInput').placeholder = translations[lang].placeholderName;
    document.getElementById('questionInput').placeholder = translations[lang].placeholderMsg;
    document.getElementById('btn-submit').innerText = translations[lang].btnSubmit;
    document.getElementById('txt-timeline').innerText = translations[lang].timeline;
    fetchActiveQuestions();
}

async function fetchActiveQuestions() {
    if (!roomId) return;
    try {
        const response = await fetch(`http://localhost:3000/api/sessions/${roomId}/questions`);
        const questions = await response.json();
        const listContainer = document.getElementById('questions-list');

        if (questions.length === 0) {
            listContainer.innerHTML = `<p class="empty-state">${translations[currentLang].empty}</p>`;
            return;
        }

        listContainer.innerHTML = "";
        questions.forEach(q => {
            const card = document.createElement('div');
            card.className = 'q-card';
            
            let author = translations[currentLang].anonymous;
            let cleanText = q.text;
            
            if (q.text.startsWith('[')) {
                const closeIdx = q.text.indexOf(']');
                if (closeIdx > 1) {
                    author = q.text.substring(1, closeIdx);
                    cleanText = q.text.substring(closeIdx + 1).trim();
                }
            }

            const isVoted = votedQuestions.includes(q.id);
            
            card.innerHTML = `
                <div class="q-text-box">
                    <span class="author">👤 ${author}</span>
                    <p class="q-text">${cleanText}</p>
                </div>
                <button class="vote-btn ${isVoted ? 'voted' : ''}" onclick="voteQuestion(${q.id}, this)">
                    👍 ${q.likes}
                </button>
            `;
            listContainer.appendChild(card);
        });
    } catch (err) {
        console.error("Fetch error:", err);
    }
}

async function submitQuestion(e) {
    e.preventDefault();
    const nickname = document.getElementById('nicknameInput').value.trim();
    const rawMsg = document.getElementById('questionInput').value.trim();
    
    if(!rawMsg) return;

    const finalPayloadText = nickname ? `[${nickname}] ${rawMsg}` : `[${translations[currentLang].anonymous}] ${rawMsg}`;

    try {
        const response = await fetch(`http://localhost:3000/api/questions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                content: finalPayloadText, 
                session_id: roomId         
            })
        });

        if (response.ok) {
            alert(translations[currentLang].alertSuccess);
            document.getElementById('questionInput').value = "";
            fetchActiveQuestions();
        } else {
            alert(translations[currentLang].alertError);
        }
    } catch (err) {
        alert(translations[currentLang].alertError);
    }
}

async function voteQuestion(id, btn) {
    if (votedQuestions.includes(id)) return; 

    try {
        const response = await fetch(`http://localhost:3000/api/questions/${id}/upvote`, { 
            method: 'POST' 
        });
        
        if (response.ok) {
            votedQuestions.push(id);
            localStorage.setItem('voted_' + roomId, JSON.stringify(votedQuestions));
            btn.classList.add('voted');
            fetchActiveQuestions();
        } else {
            console.error("Errore nel voto:", response.statusText);
        }
    } catch (err) {
        console.error("Errore di connessione durante il voto:", err);
    }
}