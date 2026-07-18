# Importación de casos desde el PDF

El importador transforma el libro en borradores JSON sin enviar páginas a servicios externos. Está pensado para reducir tanto el trabajo manual como el costo computacional.

## Estrategia

Cada caso ocupa dos páginas:

- Caso `N`: página narrativa `2N - 1`.
- Caso `N`: sopa de letras `2N`.
- Los solucionarios comienzan en la página 161 y contienen seis casos por página.

La extracción combina tres técnicas:

1. `pdftotext` recupera el título, lugar, víctima e informe desde la capa textual existente.
2. `pdfimages` extrae la imagen original solo de las páginas necesarias; no renderiza el libro completo.
3. Tesseract procesa recortes fijos: una composición compacta de las 100 celdas, cada patrón de palabra, la nota de palabra ausente y la ficha correspondiente del solucionario.

Así se evita analizar 174 páginas como imágenes completas o introducir todo el contenido en el contexto de un modelo.

## Ejecutar el piloto

```bash
npm run import:pilot
```

Equivale a:

```bash
python3 scripts/import_sopicidio.py --first-case 1 --last-case 6
```

Los resultados quedan en:

- `content/cases/drafts/case-001.json` a `case-006.json`.
- `reports/sopicidio-import-pilot.csv` para filtrado y revisión tabular.
- `reports/sopicidio-import-pilot.md` como resumen legible.

Los archivos temporales se crean bajo `tmp/pdfs/sopicidio-import/` y se eliminan después de una ejecución correcta.

## Validación automática

Un borrador se marca como `verified` solo cuando:

- La grilla contiene 10 filas y 10 letras válidas por fila.
- Se pudo extraer el rol de la pista ausente: asesino, arma o escena.
- El solucionario contiene las tres respuestas.
- Hay exactamente una palabra ausente de la grilla.
- La palabra ausente coincide con la respuesta del solucionario para ese rol.
- Los demás patrones tienen una trayectoria horizontal, vertical o diagonal en la grilla.

Las correcciones inequívocas de OCR se conservan en `importMeta.corrections`. Los problemas no resueltos aparecen en `importMeta.warnings` y cambian el estado a `needs_review`.

## Escalar a los 80 casos

Después de revisar visualmente el piloto, el mismo proceso puede ejecutarse por lotes pequeños:

```bash
python3 scripts/import_sopicidio.py --first-case 7 --last-case 20
```

Se recomienda avanzar en bloques de 10 a 15 casos, revisar el informe y corregir geometrías o vocabulario antes del siguiente bloque. Para una corrida completa, una vez estabilizado el extractor:

```bash
python3 scripts/import_sopicidio.py --first-case 1 --last-case 80
```

Los borradores no se registran automáticamente en `src/data/cases.ts`. Esa promoción debe realizarse después de la revisión humana para evitar publicar OCR defectuoso.
