const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');

// --- CONFIGURACIÓN ---
const app = express();
const PORT = 3000;

// Cargar variables de entorno desde un archivo .env
require('dotenv').config();

// Reemplaza "TU_API_KEY_DE_GEMINI" con tu clave real.
// Es recomendable usar variables de entorno para mayor seguridad.
const API_KEY = process.env.GEMINI_API_KEY;

// --- MIDDLEWARE ---
app.use(cors()); // Permite peticiones desde el frontend
app.use(bodyParser.json({ limit: '10mb' })); // Permite recibir cuerpos de petición grandes (para textos largos)

// --- INICIALIZACIÓN DE GEMINI ---
let genAI, model;

if (!API_KEY) {
    console.warn("ADVERTENCIA: La clave de API de Gemini (GEMINI_API_KEY) no está configurada en el archivo .env. El servicio de traducción no funcionará.");
} else {
    genAI = new GoogleGenerativeAI(API_KEY);
    model = genAI.getGenerativeModel({ model: "gemini-pro" });
}

// --- RUTAS ---
app.get('/', (req, res) => {
    res.send('Servidor del Traductor de PDF funcionando. ¡Listo para recibir peticiones!');
});

app.post('/api/translate', async (req, res) => {
    const { text } = req.body;

    if (!text) {
        return res.status(400).json({ error: 'No se ha proporcionado texto para traducir.' });
    }

    if (!API_KEY || API_KEY === 'TU_API_KEY_DE_GEMINI') {
         return res.status(500).json({ error: 'La API de Gemini no está configurada en el servidor.' });
    }

    try {
        console.log("Traducción solicitada para un texto de", text.length, "caracteres.");

        const prompt = `
            Eres un experto traductor. Tu tarea es realizar tres acciones a partir del texto que te proporcionaré:
            1.  Detecta el idioma del siguiente texto.
            2.  Tradúcelo al español, manteniendo el registro lingüístico (formal, informal, técnico, etc.) del original.
            3.  Crea un título corto y descriptivo para el documento traducido, en español y en formato "kebab-case" (ejemplo: "informe-anual-de-ventas").

            El texto a procesar es el siguiente:
            ---
            ${text}
            ---

            Devuelve tu respuesta únicamente en formato JSON, sin añadir ninguna explicación o texto adicional. La estructura debe ser la siguiente:
            {
              "originalLanguage": "el idioma que detectaste",
              "translatedText": "el texto completo traducido al español",
              "translatedTitle": "el-titulo-en-kebab-case"
            }
        `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const responseText = response.text();

        // Limpiar la respuesta para asegurarse de que es un JSON válido
        const jsonResponse = JSON.parse(responseText.replace(/```json/g, '').replace(/```/g, '').trim());

        console.log("Traducción completada. Título sugerido:", jsonResponse.translatedTitle);
        res.json(jsonResponse);

    } catch (error) {
        console.error('Error al contactar con la API de Gemini:', error);
        res.status(500).json({ error: 'Ocurrió un error durante el proceso de traducción.' });
    }
});


// --- INICIAR SERVIDOR ---
app.listen(PORT, () => {
    console.log(`Servidor escuchando en http://localhost:${PORT}`);
});