const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

// Importa le rotte
app.use('/api/sessions', require('./routes/sessionRoutes'));
app.use('/api/questions', require('./routes/questionRoutes'));

setInterval(async () => { /* ... logica pulizia ... */ }, 60000);

app.listen(3000, () => console.log('Server running...'));