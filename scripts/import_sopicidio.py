#!/usr/bin/env python3
"""Importa casos de Sopicidio desde el PDF escaneado.

El importador usa OCR local y geometría fija. No llama APIs externas ni modelos
generativos. Los archivos producidos son borradores: cada caso incluye su
trazabilidad y las advertencias detectadas durante la validación.
"""

from __future__ import annotations

import argparse
import csv
import json
import re
import shutil
import subprocess
import sys
import unicodedata
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path
from typing import Iterable

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_PDF = ROOT / "references" / "Sopicidio_comprimido.pdf"
DEFAULT_OUTPUT = ROOT / "content" / "cases" / "drafts"
DEFAULT_REPORT = ROOT / "reports" / "sopicidio-import-pilot.csv"
DEFAULT_SUMMARY = ROOT / "reports" / "sopicidio-import-pilot.md"
WORK_ROOT = ROOT / "tmp" / "pdfs" / "sopicidio-import"

# Coordenadas medidas sobre las imágenes originales de 2004 x 3004 px.
GRID_BOX = (250, 350, 1750, 1850)
GRID_CELL_ORIGIN = (76, 95)
GRID_CELL_STEP = (139, 140)
GRID_CELL_SIZE = 100
GRID_COMPOSITE_SPACING = 180

WORD_COLUMNS = (150, 550, 1000, 1420)
WORD_ROW_START = 2070
WORD_ROW_STEP = 80
WORD_CROP_SIZE = (450, 80)

NOTE_BOX = (200, 2350, 1800, 2530)
SOLUTION_COLUMNS = (620, 1470)
SOLUTION_ROW_START = 620
SOLUTION_ROW_STEP = 800
SOLUTION_CROP_SIZE = (410, 430)

DIRECTIONS = tuple(
    (row_step, col_step)
    for row_step in (-1, 0, 1)
    for col_step in (-1, 0, 1)
    if row_step or col_step
)

SPANISH_REPLACEMENTS = {
    "policia": "policía",
    "archivo": "archivó",
    "que paso": "qué pasó",
    "quien movio": "quién movió",
    "ultima": "última",
    "victima": "víctima",
    "habia": "había",
    "dejo": "dejó",
    "relojeria": "relojería",
    "galeria": "galería",
    "anden": "andén",
    "vacio": "vacío",
}

CANONICAL_TERMS = {
    "RELOJERIA": "Relojería",
    "GALERIA": "Galería",
    "ADRIAN": "Adrián",
    "ANDRES": "Andrés",
}


@dataclass(frozen=True)
class WordMatch:
    word: str
    path: tuple[tuple[int, int], ...]


def run(command: list[str], *, capture: bool = True) -> str:
    result = subprocess.run(
        command,
        check=True,
        text=True,
        stdout=subprocess.PIPE if capture else None,
        stderr=subprocess.PIPE if capture else None,
    )
    return result.stdout if capture else ""


def require_tools() -> None:
    missing = [tool for tool in ("pdfimages", "pdftotext", "tesseract") if not shutil.which(tool)]
    if missing:
        raise RuntimeError(f"Faltan herramientas requeridas: {', '.join(missing)}")


def threshold(image: Image.Image, cutoff: int) -> Image.Image:
    return image.convert("L").point(lambda pixel: 255 if pixel > cutoff else 0)


def ocr_image(
    image: Image.Image,
    destination: Path,
    *,
    psm: int,
    language: str = "eng",
    whitelist: str | None = None,
) -> str:
    image.save(destination)
    command = ["tesseract", str(destination), "stdout", "--psm", str(psm), "-l", language]
    if whitelist:
        command.extend(["-c", f"tessedit_char_whitelist={whitelist}"])
    return run(command).strip()


def extract_page_text(pdf: Path, page: int) -> str:
    return run(["pdftotext", "-f", str(page), "-l", str(page), "-layout", str(pdf), "-"])


def extract_page_images(pdf: Path, first_page: int, last_page: int, target: Path) -> list[Path]:
    target.mkdir(parents=True, exist_ok=True)
    prefix = target / "page"
    run(
        [
            "pdfimages",
            "-f",
            str(first_page),
            "-l",
            str(last_page),
            "-png",
            str(pdf),
            str(prefix),
        ],
        capture=False,
    )
    images = sorted(target.glob("page-*.png"))
    expected = last_page - first_page + 1
    if len(images) != expected:
        raise RuntimeError(f"Se esperaban {expected} imágenes y se extrajeron {len(images)}")
    return images


def normalize_spanish(text: str) -> str:
    normalized = re.sub(r"\s+", " ", text).strip()
    for source, target in SPANISH_REPLACEMENTS.items():
        normalized = re.sub(rf"\b{source}\b", target, normalized, flags=re.IGNORECASE)
    return normalized


def sentence_case(text: str) -> str:
    normalized = normalize_spanish(text.lower())
    return normalized[:1].upper() + normalized[1:]


def canonical_term(text: str) -> str:
    cleaned = re.sub(r"[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]", "", text).strip()
    cleaned = re.sub(r"\s+", " ", cleaned)
    key = re.sub(r"[^A-Z]", "", cleaned.upper())
    return CANONICAL_TERMS.get(key, cleaned.title())


def ascii_letters(text: str) -> str:
    decomposed = unicodedata.normalize("NFD", text.upper())
    return re.sub(r"[^A-Z]", "", "".join(char for char in decomposed if not unicodedata.combining(char)))


def extract_case_copy(text: str, case_number: int) -> tuple[dict[str, object], list[str]]:
    warnings: list[str] = []
    lines = [line.strip() for line in text.splitlines()]
    header_index = next(
        (index for index, line in enumerate(lines) if re.search(rf"CASO\s*:?\s*0*{case_number}\b", line)),
        None,
    )
    if header_index is None:
        title = f"Caso {case_number:03d}"
        warnings.append("No se pudo extraer el título")
    else:
        title = next((line for line in lines[header_index + 1 :] if line), f"Caso {case_number:03d}")
    title = sentence_case(re.sub(r"^[^A-ZÁÉÍÓÚÑ]+", "", title, flags=re.IGNORECASE))

    level_match = re.search(r"NIVEL\s+(\d+)", text, flags=re.IGNORECASE)
    level = int(level_match.group(1)) if level_match else 1
    if not level_match:
        warnings.append("Nivel inferido como 1")

    report_match = re.search(
        r"INFORME\s+DEL\s+CASO\s+(.*?)(?:DEBES\s+ENCONTRAR|La\s+respuesta)",
        text,
        flags=re.IGNORECASE | re.DOTALL,
    )
    if report_match:
        report = normalize_spanish(report_match.group(1))
    else:
        report = ""
        warnings.append("No se pudo extraer el informe")

    location_match = re.search(r"^\s*LUGAR\s+([^\n]+)", text, flags=re.IGNORECASE | re.MULTILINE)
    victim_match = re.search(r"^\s*VICTIMA\s+([^\n]+)", text, flags=re.IGNORECASE | re.MULTILINE)

    if location_match:
        location = canonical_term(location_match.group(1))
    else:
        location_from_report = re.search(
            r"cuando\s+(?:el|la)\s+([A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)\s+ya\s+estaba",
            report,
            flags=re.IGNORECASE,
        )
        location = canonical_term(location_from_report.group(1)) if location_from_report else ""
        if not location:
            warnings.append("No se pudo extraer el lugar")

    if victim_match:
        victim = canonical_term(victim_match.group(1))
    else:
        victim_from_report = re.search(
            r"\b(el|la)\s+([A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)\s+fue\s+hallad[oa]",
            report,
            flags=re.IGNORECASE,
        )
        victim = (
            f"{victim_from_report.group(1).capitalize()} {canonical_term(victim_from_report.group(2))}"
            if victim_from_report
            else ""
        )
        if not victim:
            warnings.append("No se pudo extraer la víctima")

    return {
        "title": title,
        "level": level,
        "status": "Expediente sin cerrar",
        "location": location,
        "victim": victim,
        "report": report,
    }, warnings


def parse_grid_ocr(text: str) -> list[list[str]] | None:
    rows = [re.sub(r"[^A-Z]", "", line.upper()) for line in text.splitlines()]
    rows = [row for row in rows if len(row) == 10]
    if len(rows) != 10:
        return None
    return [list(row) for row in rows]


def extract_grid(page_image: Image.Image, work_dir: Path) -> tuple[list[list[str]], str]:
    grid = threshold(page_image.crop(GRID_BOX), 184)
    canvas_size = GRID_COMPOSITE_SPACING * 10
    composite = Image.new("L", (canvas_size, canvas_size), 255)
    origin_x, origin_y = GRID_CELL_ORIGIN
    step_x, step_y = GRID_CELL_STEP
    inset = (GRID_COMPOSITE_SPACING - GRID_CELL_SIZE) // 2

    for row in range(10):
        for col in range(10):
            x = origin_x + col * step_x
            y = origin_y + row * step_y
            cell = grid.crop((x, y, x + GRID_CELL_SIZE, y + GRID_CELL_SIZE))
            composite.paste(
                cell,
                (col * GRID_COMPOSITE_SPACING + inset, row * GRID_COMPOSITE_SPACING + inset),
            )

    text = ocr_image(
        composite,
        work_dir / "grid-composite.png",
        psm=6,
        whitelist="ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    )
    parsed = parse_grid_ocr(text)
    if parsed:
        return parsed, "composite"

    rows: list[list[str]] = []
    for row in range(10):
        letters: list[str] = []
        for col in range(10):
            x = origin_x + col * step_x
            y = origin_y + row * step_y
            cell = grid.crop((x, y, x + GRID_CELL_SIZE, y + GRID_CELL_SIZE))
            result = ocr_image(
                cell,
                work_dir / "grid-cell.png",
                psm=10,
                whitelist="ABCDEFGHIJKLMNOPQRSTUVWXYZ",
            )
            letter = re.sub(r"[^A-Z]", "", result.upper())[:1]
            letters.append(letter or "?")
        rows.append(letters)
    return rows, "cell-fallback"


def extract_word_patterns(page_image: Image.Image, work_dir: Path) -> list[str]:
    patterns: list[str] = []
    crop_width, crop_height = WORD_CROP_SIZE
    for row in range(4):
        y = WORD_ROW_START + row * WORD_ROW_STEP
        for col, x in enumerate(WORD_COLUMNS):
            crop = page_image.crop((x, y, x + crop_width, y + crop_height))
            crop = threshold(crop.resize((crop_width * 2, crop_height * 2)), 178)
            text = ocr_image(
                crop,
                work_dir / f"word-{row}-{col}.png",
                psm=7,
                whitelist="ABCDEFGHIJKLMNOPQRSTUVWXYZ_",
            )
            candidates = re.findall(r"[A-Z_]{3,}", text.upper())
            if candidates:
                patterns.append(max(candidates, key=len))
    return patterns


def extract_missing_role(page_image: Image.Image, work_dir: Path) -> str | None:
    crop = page_image.crop(NOTE_BOX).resize((3200, 360))
    crop = threshold(crop, 204)
    text = ocr_image(crop, work_dir / "missing-role.png", psm=6, language="spa+eng").lower()
    if re.search(r"es\s+el\s+arma", text):
        return "weapon"
    if re.search(r"es\s+el\s+asesino", text):
        return "killer"
    if re.search(r"es\s+la\s+escena", text):
        return "scene"
    return None


def extract_solution(solution_image: Image.Image, slot: int, work_dir: Path) -> dict[str, str]:
    zero_based = slot - 1
    row, col = divmod(zero_based, 2)
    x = SOLUTION_COLUMNS[col]
    y = SOLUTION_ROW_START + row * SOLUTION_ROW_STEP
    width, height = SOLUTION_CROP_SIZE
    crop = threshold(solution_image.crop((x, y, x + width, y + height)), 204)
    text = ocr_image(
        crop,
        work_dir / f"solution-{slot}.png",
        psm=6,
        whitelist="ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    )
    words = [word for word in re.findall(r"[A-Z]{4,}", text.upper())]
    if len(words) < 3:
        return {"killer": "", "weapon": "", "scene": ""}
    killer, weapon, scene = words[:3]
    return {
        "killer": canonical_term(killer),
        "weapon": canonical_term(weapon),
        "scene": canonical_term(scene),
    }


def sequences_for_length(grid: list[list[str]], length: int) -> Iterable[WordMatch]:
    for row in range(10):
        for col in range(10):
            for row_step, col_step in DIRECTIONS:
                end_row = row + (length - 1) * row_step
                end_col = col + (length - 1) * col_step
                if not (0 <= end_row < 10 and 0 <= end_col < 10):
                    continue
                path = tuple((row + index * row_step, col + index * col_step) for index in range(length))
                yield WordMatch("".join(grid[path_row][path_col] for path_row, path_col in path), path)


def pattern_matches(pattern: str, word: str) -> bool:
    return len(pattern) == len(word) and all(
        expected == "_" or expected == actual for expected, actual in zip(pattern, word, strict=True)
    )


def find_pattern_matches(grid: list[list[str]], pattern: str) -> list[WordMatch]:
    unique: dict[str, WordMatch] = {}
    for candidate in sequences_for_length(grid, len(pattern)):
        if pattern_matches(pattern, candidate.word):
            unique.setdefault(candidate.word, candidate)
    return list(unique.values())


def wildcard_edit_distance(pattern: str, word: str) -> int:
    previous = list(range(len(word) + 1))
    for pattern_index, expected in enumerate(pattern, start=1):
        current = [pattern_index]
        for word_index, actual in enumerate(word, start=1):
            substitution = 0 if expected == "_" or expected == actual else 1
            current.append(
                min(
                    current[-1] + 1,
                    previous[word_index] + 1,
                    previous[word_index - 1] + substitution,
                )
            )
        previous = current
    return previous[-1]


def resolve_patterns(
    patterns: list[str],
    grid: list[list[str]],
    solution: dict[str, str],
    missing_role: str | None,
) -> tuple[list[dict[str, object]], list[str], list[str]]:
    entries: list[dict[str, object]] = []
    warnings: list[str] = []
    corrections: list[str] = []
    solution_words = {key: ascii_letters(value) for key, value in solution.items()}

    for raw_pattern in patterns:
        pattern = re.sub(r"[^A-Z_]", "", raw_pattern.upper())
        variants = [pattern]
        if len(pattern) > 3:
            variants.extend([pattern[1:], pattern[:-1]])

        matches: list[WordMatch] = []
        selected_pattern = pattern
        for variant in variants:
            matches = find_pattern_matches(grid, variant)
            if len(matches) == 1:
                selected_pattern = variant
                break

        if len(matches) == 1:
            match = matches[0]
            entries.append(
                {
                    "pattern": selected_pattern,
                    "answer": match.word,
                    "presentInGrid": True,
                    "path": [{"row": row, "col": col} for row, col in match.path],
                }
            )
            continue

        missing_answer = solution_words.get(missing_role or "", "")
        if missing_answer and wildcard_edit_distance(pattern, missing_answer) <= 1:
            entries.append(
                {
                    "pattern": pattern,
                    "answer": missing_answer,
                    "presentInGrid": False,
                    "path": [],
                }
            )
            continue

        candidates = [
            candidate
            for length in range(max(3, len(pattern) - 1), min(10, len(pattern) + 1) + 1)
            for candidate in sequences_for_length(grid, length)
        ]
        if candidates:
            minimum = min(wildcard_edit_distance(pattern, candidate.word) for candidate in candidates)
            closest = {
                candidate.word: candidate
                for candidate in candidates
                if wildcard_edit_distance(pattern, candidate.word) == minimum
            }
            if minimum <= 1 and len(closest) == 1:
                match = next(iter(closest.values()))
                corrections.append(f"Patrón {pattern} corregido por proximidad a {match.word}")
                entries.append(
                    {
                        "pattern": pattern,
                        "answer": match.word,
                        "presentInGrid": True,
                        "path": [{"row": row, "col": col} for row, col in match.path],
                    }
                )
                continue

        warnings.append(f"No se pudo resolver el patrón {pattern}")
        entries.append(
            {
                "pattern": pattern,
                "answer": pattern.replace("_", "?"),
                "presentInGrid": False,
                "path": [],
            }
        )

    return entries, warnings, corrections


def build_case(
    case_number: int,
    pdf: Path,
    case_image: Image.Image,
    puzzle_image: Image.Image,
    solution_image: Image.Image,
    work_dir: Path,
) -> dict[str, object]:
    case_page = case_number * 2 - 1
    puzzle_page = case_number * 2
    solution_page = 161 + (case_number - 1) // 6
    solution_slot = (case_number - 1) % 6 + 1
    warnings: list[str] = []

    copy, copy_warnings = extract_case_copy(extract_page_text(pdf, case_page), case_number)
    warnings.extend(copy_warnings)

    grid, grid_method = extract_grid(puzzle_image, work_dir)
    if any(len(row) != 10 or any(letter not in "ABCDEFGHIJKLMNOPQRSTUVWXYZ" for letter in row) for row in grid):
        warnings.append("La grilla contiene celdas no reconocidas")

    patterns = extract_word_patterns(puzzle_image, work_dir)
    if len(patterns) < 10:
        warnings.append(f"Solo se extrajeron {len(patterns)} patrones")

    missing_role = extract_missing_role(puzzle_image, work_dir)
    if not missing_role:
        warnings.append("No se pudo determinar el rol de la palabra ausente")

    solution = extract_solution(solution_image, solution_slot, work_dir)
    if not all(solution.values()):
        warnings.append("Solución incompleta")

    entries, entry_warnings, corrections = resolve_patterns(patterns, grid, solution, missing_role)
    warnings.extend(entry_warnings)
    present_count = sum(1 for entry in entries if entry["presentInGrid"])
    missing_count = sum(1 for entry in entries if not entry["presentInGrid"])
    if missing_count != 1:
        warnings.append(f"Se detectaron {missing_count} palabras ausentes; se esperaba 1")

    status = "verified" if not warnings else "needs_review"
    case_id = f"case-{case_number:03d}"
    return {
        "id": case_id,
        "caseNumber": f"{case_number:03d}",
        **copy,
        "objective": {"find": ["asesino", "arma", "escena"]},
        "wordSearch": {
            "grid": grid,
            "words": [entry["answer"] for entry in entries],
            "wordPatterns": [entry["pattern"] for entry in entries],
            "entries": entries,
            "missingWordRole": missing_role,
        },
        "solution": solution,
        "finalExplanation": "",
        "source": {
            "casePage": case_page,
            "puzzlePage": puzzle_page,
            "solutionPage": solution_page,
            "solutionSlot": solution_slot,
        },
        "importMeta": {
            "status": status,
            "gridMethod": grid_method,
            "patternsExtracted": len(patterns),
            "wordsPresentInGrid": present_count,
            "corrections": corrections,
            "warnings": warnings,
        },
    }


def write_reports(cases: list[dict[str, object]], report_path: Path, summary_path: Path) -> None:
    report_path.parent.mkdir(parents=True, exist_ok=True)
    with report_path.open("w", encoding="utf-8", newline="") as report_file:
        writer = csv.writer(report_file)
        writer.writerow(
            [
                "case",
                "status",
                "case_page",
                "puzzle_page",
                "solution_page",
                "patterns",
                "present_in_grid",
                "missing_role",
                "killer",
                "weapon",
                "scene",
                "corrections",
                "warnings",
            ]
        )
        for case in cases:
            source = case["source"]
            meta = case["importMeta"]
            solution = case["solution"]
            word_search = case["wordSearch"]
            writer.writerow(
                [
                    case["caseNumber"],
                    meta["status"],
                    source["casePage"],
                    source["puzzlePage"],
                    source["solutionPage"],
                    meta["patternsExtracted"],
                    meta["wordsPresentInGrid"],
                    word_search["missingWordRole"],
                    solution["killer"],
                    solution["weapon"],
                    solution["scene"],
                    " | ".join(meta["corrections"]),
                    " | ".join(meta["warnings"]),
                ]
            )

    verified = sum(1 for case in cases if case["importMeta"]["status"] == "verified")
    lines = [
        "# Auditoría de importación de Sopicidio",
        "",
        f"Generado: {datetime.now(UTC).isoformat()}",
        "",
        f"- Casos procesados: {len(cases)}",
        f"- Verificados tras validación: {verified}",
        f"- Requieren revisión: {len(cases) - verified}",
        "",
        "| Caso | Estado | Patrones | En grilla | Rol ausente | Solución |",
        "|---|---|---:|---:|---|---|",
    ]
    for case in cases:
        meta = case["importMeta"]
        solution = case["solution"]
        word_search = case["wordSearch"]
        lines.append(
            f"| {case['caseNumber']} | {meta['status']} | {meta['patternsExtracted']} | "
            f"{meta['wordsPresentInGrid']} | {word_search['missingWordRole']} | "
            f"{solution['killer']} / {solution['weapon']} / {solution['scene']} |"
        )
    notes = [case for case in cases if case["importMeta"]["warnings"] or case["importMeta"]["corrections"]]
    if notes:
        lines.extend(["", "## Notas de extracción", ""])
        for case in notes:
            meta = case["importMeta"]
            if meta["warnings"]:
                lines.append(f"- **{case['caseNumber']} — advertencias:** " + "; ".join(meta["warnings"]))
            if meta["corrections"]:
                lines.append(f"- **{case['caseNumber']} — correcciones OCR:** " + "; ".join(meta["corrections"]))
    summary_path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pdf", type=Path, default=DEFAULT_PDF)
    parser.add_argument("--first-case", type=int, default=1)
    parser.add_argument("--last-case", type=int, default=6)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument("--report", type=Path, default=DEFAULT_REPORT)
    parser.add_argument("--summary", type=Path, default=DEFAULT_SUMMARY)
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    require_tools()
    if not args.pdf.exists():
        raise FileNotFoundError(args.pdf)
    if not 1 <= args.first_case <= args.last_case <= 80:
        raise ValueError("El rango de casos debe estar entre 1 y 80")

    if WORK_ROOT.exists():
        shutil.rmtree(WORK_ROOT)
    case_pages_dir = WORK_ROOT / "case-pages"
    solution_pages_dir = WORK_ROOT / "solution-pages"
    work_dir = WORK_ROOT / "ocr"
    work_dir.mkdir(parents=True, exist_ok=True)

    first_page = args.first_case * 2 - 1
    last_page = args.last_case * 2
    page_images = extract_page_images(args.pdf, first_page, last_page, case_pages_dir)

    first_solution_page = 161 + (args.first_case - 1) // 6
    last_solution_page = 161 + (args.last_case - 1) // 6
    solution_images = extract_page_images(
        args.pdf,
        first_solution_page,
        last_solution_page,
        solution_pages_dir,
    )

    args.output.mkdir(parents=True, exist_ok=True)
    cases: list[dict[str, object]] = []
    for case_number in range(args.first_case, args.last_case + 1):
        relative_case_index = case_number - args.first_case
        case_image = Image.open(page_images[relative_case_index * 2]).convert("RGB")
        puzzle_image = Image.open(page_images[relative_case_index * 2 + 1]).convert("RGB")
        solution_page = 161 + (case_number - 1) // 6
        solution_image = Image.open(solution_images[solution_page - first_solution_page]).convert("RGB")
        case = build_case(case_number, args.pdf, case_image, puzzle_image, solution_image, work_dir)
        cases.append(case)
        destination = args.output / f"case-{case_number:03d}.json"
        destination.write_text(json.dumps(case, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"{case['caseNumber']}: {case['importMeta']['status']}")

    write_reports(cases, args.report, args.summary)
    shutil.rmtree(WORK_ROOT)
    print(f"Borradores: {args.output}")
    print(f"Auditoría: {args.report}")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (RuntimeError, ValueError, FileNotFoundError, subprocess.CalledProcessError) as error:
        print(f"Error: {error}", file=sys.stderr)
        raise SystemExit(1) from error
