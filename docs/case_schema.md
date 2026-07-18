# Esquema de caso

Cada expediente publicado se representa como JSON y mantiene sus datos separados de la interfaz.

## Campos de ejecución

- `id`: identificador estable, por ejemplo `case-001`.
- `caseNumber`: número visible con ceros iniciales.
- `title`, `level`, `status`, `location`, `victim` y `report`.
- `objective.find`: roles que se deben resolver.
- `wordSearch.grid`: matriz cuadrada de letras.
- `wordSearch.words`: respuestas normalizadas que usa el juego.
- `wordSearch.wordPatterns` (opcional): representación impresa, incluidos guiones bajos.
- `wordSearch.missingWordRole`: `killer`, `weapon` o `scene`.
- `solution.killer`, `solution.weapon` y `solution.scene`.
- `finalExplanation`: texto mostrado al cerrar el caso.
- `source` (opcional): páginas de origen para trazabilidad.

`missingWordRole` reemplaza al antiguo booleano `missingWordIsWeapon`, porque la palabra ausente puede representar cualquiera de los tres roles.

## Metadatos de borrador

El importador puede añadir campos que la aplicación no necesita en tiempo de ejecución:

- `wordSearch.entries`: patrón, respuesta, presencia y trayectoria por la grilla.
- `importMeta.status`: `verified` o `needs_review`.
- `importMeta.gridMethod`: método de OCR utilizado.
- `importMeta.corrections`: autocorrecciones inequívocas.
- `importMeta.warnings`: anomalías que requieren revisión humana.

Estos metadatos permiten auditar un caso antes de registrarlo en `src/data/cases.ts`.
