const express = require('express');

const path = require('path');

const multer = require('multer');

const fs = require('fs');

const pdfParse = require('pdf-extraction');

const cors = require('cors');

require('dotenv').config(); // Carrega o arquivo .env
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();


const port = 3000;

app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname, 'public')));

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const upload = multer ({
    dest: 'uploads/'
});



app.get('/', (req, res) => {
    res.send('Servidor funcionando')
})

app.post('/upload', upload.single('arquivo'), async (req, res) => {
    if(!req.file){
        return res.status(400).json({erro: 'Nenhum arquivo enviado'});
    }

    try{
        console.log(`Arquivo recebido: ${req.file.originalname}`)

        const dataBuffer = fs.readFileSync(req.file.path);

        const pdfData = await pdfParse(dataBuffer);

        const textoExtraido = pdfData.text;

        res.json({
            sucesso: true,
            mensagem: "Arquivo recebido com sucesso!",
            preview: textoExtraido.substring(0,200) + "..."
        });
    }catch (erro) {
        console.error("Erro ao processar PDF: ", erro);

        res.status(500).json({
            erro: "Falha ao ler o arquivo PDF."
        });
    }
}
)

app.post('/chat', async (req, res) => {
    const { pergunta, contexto } = req.body;

    if(!pergunta || !contexto){
        return res.status(400).json({erro: "Faltou a pergunta ou texto do pdf"})
    }

    try {

        const model = genAI.getGenerativeModel({model: "gemini-2.5-flash"});

        const prompt = `
        Você é um assistente inteligente. Use APENAS o texto abaixo para responder à pergunta do usuário.
        Se a resposta não estiver no texto, diga educadamente que o documento não menciona isso.

        --- TEXTO DO DOCUMENTO ---
        ${contexto}
        --------------------------

        PERGUNTA DO USUÁRIO: ${pergunta}
        `;

        const result = await model.generateContent(prompt);

        const response = await result.response;

        const text = response.text();

        res.json({
            resposta: text
        })


    }catch(erro){
        console.error("Erro na IA", erro);

        res.status(500).json({
            erro: "Erro ao falar com Gemini"
        });


    }
});

app.listen(port, () => {
    console.log(`http://localhost:${port}`);
});

