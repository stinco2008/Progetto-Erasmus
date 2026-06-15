let currentLang = 'en';
const translations = {
    en: {
        title: "Create New Session",
        lblName: "Event Name",
        lblPin: "Moderator PIN (4 Digits)",
        placeholderName: "e.g., Annual Keynote 2026",
        placeholderPin: "e.g., 1234",
        btnSubmit: "Generate Q&A Board",
        alertError: "Error creating session. Check backend logs."
    },
    fr: {
        title: "Créer une Session",
        lblName: "Nom de l'Événement",
        lblPin: "PIN Modérateur (4 chiffres)",
        placeholderName: "ex: Conférence Annuelle 2026",
        placeholderPin: "ex: 1234",
        btnSubmit: "Générer l'Écran di Salon",
        alertError: "Erreur lors de la création de la session. Vérifiez le backend."
    }
};

function changeLanguage(lang) {
    currentLang = lang;
    document.documentElement.lang = lang;
    document.getElementById('txt-title').innerText = translations[lang].title;
    document.getElementById('lbl-name').innerText = translations[lang].lblName;
    document.getElementById('lbl-pin').innerText = translations[lang].lblPin;
    document.getElementById('eventName').placeholder = translations[lang].placeholderName;
    document.getElementById('moderatorPin').placeholder = translations[lang].placeholderPin;
    document.getElementById('btn-submit').innerText = translations[lang].btnSubmit;
}

async function handleCreateSession(e) {
    e.preventDefault();
    const name = document.getElementById('eventName').value.trim();
    const pin = document.getElementById('moderatorPin').value.trim();

    try {
        const response = await fetch('http://localhost:3000/api/sessions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ event_name: name, pin: pin }) 
        });

        if (response.ok) {
            const data = await response.json();
            const code = data.room_code || data.id; 
            window.location.href = `../Presentation/Presentation.html?room=${code.toLowerCase()}`;
        } else {
            const error = await response.json();
            alert("Errore: " + error.error);
        }
    } catch (err) {
        console.error(err);
        alert(translations[currentLang].alertError);
    }
}