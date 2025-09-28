document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const uploadArea = document.getElementById('upload-area');
    const fileInput = document.getElementById('file-input');
    const uploadLabel = document.querySelector('.upload-label');

    const progressSection = document.getElementById('progress-section');
    const progressLabel = document.getElementById('progress-label');
    const progressBar = document.getElementById('progress-bar');
    const progressPercentage = document.getElementById('progress-percentage');

    const resultsSection = document.getElementById('results-section');
    const originalTextArea = document.getElementById('original-text');
    const translatedTextArea = document.getElementById('translated-text');

    const downloadSection = document.getElementById('download-section');
    const downloadBtn = document.getElementById('download-btn');

    const copyBtns = document.querySelectorAll('.copy-btn');

    // State
    let originalFileName = '';
    let translatedTitle = 'documento-traducido';

    // Event Listeners for file upload
    uploadArea.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => handleFile(e.target.files[0]));

    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        uploadArea.addEventListener(eventName, preventDefaults, false);
    });

    ['dragenter', 'dragover'].forEach(eventName => {
        uploadArea.addEventListener(eventName, () => uploadArea.classList.add('dragover'), false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        uploadArea.addEventListener(eventName, () => uploadArea.classList.remove('dragover'), false);
    });

    uploadArea.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const file = dt.files[0];
        handleFile(file);
    }, false);

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    // Main file handling logic
    async function handleFile(file) {
        if (!file || !file.type.includes('pdf')) {
            alert('Por favor, sube un archivo PDF.');
            return;
        }

        originalFileName = file.name.replace('.pdf', '');
        resetUI();
        uploadArea.classList.add('hidden');
        progressSection.classList.remove('hidden');

        try {
            updateProgress('Extrayendo texto del PDF...', 10);
            const text = await extractTextFromPdf(file);
            originalTextArea.value = text;

            if (!text.trim()) {
                 throw new Error("No se pudo extraer texto. El PDF podría ser una imagen.");
            }

            updateProgress('Traduciendo texto...', 50);
            const translationResult = await translateText(text);
            translatedTextArea.value = translationResult.translatedText;
            translatedTitle = translationResult.translatedTitle;

            updateProgress('Traducción completa.', 100);
            showResults();

        } catch (error) {
            console.error('Error en el procesamiento:', error);
            // If text extraction fails, try OCR
            if(error.message.includes("No se pudo extraer texto")){
                try {
                    updateProgress('El PDF parece ser una imagen. Intentando con OCR...', 20);
                    const text = await ocrPdf(file);
                    originalTextArea.value = text;

                    if (!text.trim()) {
                        throw new Error("El OCR no pudo detectar texto en el documento.");
                    }

                    updateProgress('Traduciendo texto extraído por OCR...', 60);
                    const translationResult = await translateText(text);
                    translatedTextArea.value = translationResult.translatedText;
                    translatedTitle = translationResult.translatedTitle;

                    updateProgress('Traducción completa.', 100);
                    showResults();

                } catch (ocrError) {
                    console.error('Error de OCR:', ocrError);
                    alert(`Error final: ${ocrError.message}`);
                    resetUI(true);
                }
            } else {
                 alert(`Ha ocurrido un error: ${error.message}`);
                 resetUI(true);
            }
        }
    }

    function updateProgress(label, percentage) {
        progressLabel.textContent = label;
        progressBar.style.width = `${percentage}%`;
        progressPercentage.textContent = `${percentage}%`;
    }

    function showResults() {
        progressSection.classList.add('hidden');
        resultsSection.classList.remove('hidden');
        downloadSection.classList.remove('hidden');
        downloadBtn.disabled = false;
    }

    function resetUI(showUpload = false) {
        progressSection.classList.add('hidden');
        resultsSection.classList.add('hidden');
        downloadSection.classList.add('hidden');

        originalTextArea.value = '';
        translatedTextArea.value = '';
        downloadBtn.disabled = true;

        if (showUpload) {
            uploadArea.classList.remove('hidden');
        }
    }

    // PDF Text Extraction
    async function extractTextFromPdf(file) {
        const pdfjsLib = window['pdfjs-dist/build/pdf'];
        pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.11.338/pdf.worker.min.js`;

        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
        let fullText = '';

        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const pageText = textContent.items.map(item => item.str).join(' ');
            fullText += pageText + '\n\n';
            updateProgress(`Extrayendo texto de la página ${i}/${pdf.numPages}...`, 10 + (30 * i / pdf.numPages));
        }
        return fullText;
    }

    // OCR for scanned PDFs
    async function ocrPdf(file) {
        const { TesseractWorker } = Tesseract;
        const worker = new TesseractWorker();

        const arrayBuffer = await file.arrayBuffer();

        // We need to convert PDF to images for Tesseract
        const pdfjsLib = window['pdfjs-dist/build/pdf'];
        pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.11.338/pdf.worker.min.js`;
        const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
        let fullText = '';

        for (let i = 1; i <= pdf.numPages; i++) {
             updateProgress(`Procesando página ${i}/${pdf.numPages} con OCR...`, 20 + (40 * (i-1) / pdf.numPages));
            const page = await pdf.getPage(i);
            const viewport = page.getViewport({ scale: 2.0 });
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d');
            canvas.height = viewport.height;
            canvas.width = viewport.width;

            await page.render({ canvasContext: context, viewport: viewport }).promise;

            const { data: { text } } = await Tesseract.recognize(canvas, 'eng+spa', {
                logger: m => {
                    if (m.status === 'recognizing text') {
                         updateProgress(`Reconociendo texto en página ${i}... (${Math.round(m.progress * 100)}%)`, 20 + (40 * (i-1) / pdf.numPages) + (40 * m.progress / pdf.numPages) );
                    }
                }
            });
            fullText += text + '\n\n';
        }
        return fullText;
    }


    // Translation via Backend
    async function translateText(text) {
        // REAL IMPLEMENTATION
        console.log("Enviando texto para traducir al backend:", text.substring(0, 100) + "...");
        const response = await fetch('http://localhost:3000/api/translate', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ text })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Error desconocido en el servidor.' }));
            throw new Error(errorData.error || 'La traducción falló en el servidor.');
        }

        return await response.json();
    }

    // PDF Generation
    downloadBtn.addEventListener('click', () => {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        const text = translatedTextArea.value;
        const margin = 15;
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const usableWidth = pageWidth - (margin * 2);
        const usableHeight = pageHeight - (margin * 2);

        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(12);

        const lines = doc.splitTextToSize(text, usableWidth);
        let cursorY = margin;
        let pageCount = 1;

        lines.forEach(line => {
            if (cursorY + 10 > pageHeight - margin) {
                doc.addPage();
                pageCount++;
                cursorY = margin;
            }
            doc.text(line, margin, cursorY);
            cursorY += 7; // Line height
        });

        // Add page numbers
        for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFontSize(10);
            doc.text(`Página ${i} de ${pageCount}`, pageWidth / 2, pageHeight - 5, { align: 'center' });
        }

        doc.save(`${translatedTitle}.pdf`);
    });

    // Copy to clipboard
    copyBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.getAttribute('data-target');
            const textArea = document.getElementById(targetId);
            textArea.select();
            document.execCommand('copy');

            const originalText = btn.textContent;
            btn.textContent = '¡Copiado!';
            setTimeout(() => {
                btn.textContent = originalText;
            }, 2000);
        });
    });
});