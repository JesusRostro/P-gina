# Traductor de Documentos PDF con IA (Gemini)

Esta es una aplicación web de una sola página que te permite subir un documento PDF, extraer su contenido (incluso de documentos escaneados mediante OCR), traducirlo al español utilizando la API de Google Gemini y descargar un nuevo PDF con el texto traducido.

## Características

- **Interfaz Intuitiva:** Sube archivos fácilmente con un sistema de arrastrar y soltar.
- **Extracción de Texto y OCR:** Extrae texto de PDFs nativos y también de PDFs escaneados (imágenes).
- **Traducción con IA:** Utiliza la API de Gemini para una traducción precisa que respeta el contexto y el tono del documento original.
- **Generación de PDF:** Crea un nuevo documento PDF con el texto traducido, bien formateado y con paginación automática.
- **Barra de Progreso:** Sigue el estado del proceso de extracción y traducción en tiempo real.
- **Seguridad:** Tu clave de API de Gemini se gestiona de forma segura en un backend y no queda expuesta en el navegador.

## Cómo Poner en Marcha la Aplicación

Para poder utilizar la aplicación en tu máquina local, sigue estos 3 sencillos pasos.

### Prerrequisitos

- Tener [Node.js](https://nodejs.org/) instalado (que incluye `npm`).

### Paso 1: Instalar las Dependencias

Abre una terminal o línea de comandos en la carpeta del proyecto y ejecuta el siguiente comando. Esto instalará todos los componentes necesarios para que el servidor funcione.

```bash
npm install
```

### Paso 2: Configurar tu Clave de API de Gemini

La aplicación necesita una clave de API de Google Gemini para realizar las traducciones.

1.  **Crea un nuevo archivo** en la carpeta del proyecto y llámalo `.env`.
2.  **Copia el contenido** del archivo `.env.example` y pégalo en tu nuevo archivo `.env`.
3.  **Reemplaza el texto `TU_API_KEY_DE_GEMINI`** con tu clave de API real. El resultado debería ser algo así:

    ```
    GEMINI_API_KEY="a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6"
    ```

El archivo `.gitignore` ya está configurado para que tu archivo `.env` (y tu clave) nunca se suban a un repositorio, manteniéndolo seguro.

### Paso 3: Iniciar el Servidor

Una vez instaladas las dependencias y configurada tu clave, inicia el servidor con este comando:

```bash
npm start
```

Verás un mensaje en la terminal que dice `Servidor escuchando en http://localhost:3000`. ¡Eso es todo! El backend ya está funcionando.

### Paso 4: Usar la Aplicación

Abre tu navegador web y ve al archivo `index.html` (puedes simplemente hacer doble clic en él). La página se cargará y ya podrás empezar a subir tus PDFs para traducirlos. La interfaz se comunicará automáticamente con tu servidor local.

---
Desarrollado por Jules.