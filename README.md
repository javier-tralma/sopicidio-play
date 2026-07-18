# Sopicidios — prototipo web

Prototipo jugable con los primeros treinta casos de **Sopicidios**. Cada expediente recorre la portada del juego, el informe, una sopa de letras interactiva, una pizarra de anagramas y el formulario de resolución.

## Requisitos

- Node.js 20.19 o superior
- npm 10 o superior

## Ejecutar en desarrollo

```bash
npm install
npm run dev
```

Vite mostrará la URL local, normalmente `http://localhost:5173`.

## Comandos disponibles

```bash
npm run dev      # servidor de desarrollo
npm run build    # comprobación de TypeScript y build de producción
npm run preview  # previsualiza el build
npm run lint     # validación estática
npm run import:pilot # extrae y audita los casos 001–006 del PDF
```

## Cómo jugar

En la sopa de letras puedes seleccionar una palabra de dos formas:

- Arrastra desde la primera letra hasta la última, en línea horizontal, vertical o diagonal.
- Haz clic en la primera letra y luego en la última. El mismo flujo funciona con `Enter` o espacio para navegación por teclado.

Cada caso contiene una palabra ausente de forma intencional. Según el expediente, esa ausencia señala al asesino, el arma o la escena. Al localizar las demás palabras se desbloquea la pizarra de deducción.

En la pizarra puedes:

- Tocar fichas para formar un anagrama en el orden elegido.
- Archivar una hipótesis para retirar temporalmente sus letras del inventario.
- Devolver una hipótesis y recuperar sus fichas.
- Asignar una hipótesis a asesino, arma o lugar mediante los controles `A`, `W` y `L`.

El formulario final valida las tres respuestas configuradas en el JSON y muestra si el caso fue resuelto.

## Casos resueltos e historial

Al resolver un caso correctamente:

- El cierre queda guardado en `localStorage` y sobrevive a recargas del navegador.
- La tarjeta del home cambia a estado **Resuelto**.
- Al volver a entrar se abre el expediente cerrado, donde se puede consultar el historial o jugar nuevamente.
- Cada nueva resolución crea un registro con fecha, respuestas, palabras encontradas e hipótesis archivadas.
- Jugar nuevamente limpia solamente la partida activa; el historial anterior se conserva.

## Estructura

```text
content/cases/        Datos de cada caso en JSON
src/components/       Piezas visuales reutilizables
src/data/             Registro y acceso tipado a los casos
src/lib/              Lógica de la sopa y del inventario residual
src/screens/          Home, expediente, investigación, resolución e historial
src/store/            Estado global de la partida con Zustand
src/types/            Contratos TypeScript de los casos
```

Los casos publicados 001–030 están registrados en `src/data/cases.ts`. Para añadir nuevos expedientes, promueve un borrador verificado a `content/cases/` y regístralo en ese catálogo.

## Importar casos desde el libro

El importador piloto procesa el PDF localmente, sin APIs externas ni consumo de tokens de un modelo. Aprovecha la capa de texto para el relato y usa OCR únicamente en recortes pequeños y predecibles de la grilla, la lista de palabras y el solucionario.

Requiere Python 3 con Pillow, Poppler (`pdfimages` y `pdftotext`) y Tesseract. En Debian/Ubuntu:

```bash
sudo apt install poppler-utils tesseract-ocr
python3 -m pip install Pillow
npm run import:pilot
```

El proceso no sobrescribe casos publicados. Genera borradores en `content/cases/drafts/` y una auditoría en `reports/sopicidio-import-pilot.md`. El diseño completo y los criterios para ampliar la importación están documentados en `docs/import_pipeline.md`.
