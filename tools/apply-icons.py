#!/usr/bin/env python3
"""
Замена инлайн-иконок в блоках на спрайт из макета (разовая утилита).

Карта замен — `tools/icons.map.txt` (файл:строка имя-иконки), имена — из
`tools/icons.manifest.json`, сами иконки и спрайт собирает `tools/figma-icons.py`.

Для каждого `<svg>` на указанной строке сохраняются его атрибуты (класс, aria,
data-хуки), а содержимое заменяется на `<use href="assets/icons.svg#i-…"/>`.
Атрибуты width/height/viewBox снимаются: размер и пропорции задаёт `<symbol>`;
если у иконки не было класса с размером, ставим инлайновый `--i` (см. ниже).

Запуск:  python3 tools/apply-icons.py [--dry]
"""

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BLOCKS = ROOT / "src" / "html" / "blocks"
PAGES = ROOT / "src" / "html" / "pages"
MAP_FILE = ROOT / "tools" / "icons.map.txt"
SPRITE = "#i-{}"
SIZES: dict[str, tuple[str, str]] = {}

SVG_START = re.compile(r"<svg\b")
SVG_BLOCK = re.compile(r"<svg\b[^>]*>.*?</svg>", re.S)
DROP_ATTRS = re.compile(r'\s(?:width|height|viewBox|fill|version|xmlns|xmlns:\w+)="[^"]*"')
SIZE_CLASS = re.compile(r'class="[^"]*\b(?:size-|h-|w-)')
SYMBOL_RE = re.compile(r'<symbol id="i-([\w-]+)" viewBox="0 0 ([\d.]+) ([\d.]+)"')


def load_map() -> dict[str, list[tuple[int, str]]]:
    jobs: dict[str, list[tuple[int, str]]] = {}
    for raw in MAP_FILE.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        where, icon = line.split()
        name, number = where.rsplit(":", 1)
        jobs.setdefault(name, []).append((int(number), icon))
    return jobs


def apply(path: Path, jobs: list[tuple[int, str]], dry: bool) -> int:
    text = path.read_text(encoding="utf-8")

    # позиция начала каждой строки файла — чтобы найти <svg> по номеру строки
    line_starts, pos = [0], 0
    for line in text.split("\n")[:-1]:
        pos += len(line) + 1
        line_starts.append(pos)

    def svg_at(line_no: int) -> tuple[int, int]:
        begin = line_starts[line_no - 1]
        end = line_starts[line_no] if line_no < len(line_starts) else len(text)
        match = SVG_START.search(text, begin, end)
        if not match:
            raise SystemExit(f"{path.name}:{line_no}: <svg> не найден")
        block = SVG_BLOCK.match(text, match.start())
        if not block:
            raise SystemExit(f"{path.name}:{line_no}: <svg> не закрыт")
        return block.start(), block.end()

    edits = [(svg_at(line_no), icon) for line_no, icon in jobs]
    edits.sort(reverse=True)

    for (start, end), icon in edits:
        block = text[start:end]
        head = DROP_ATTRS.sub("", block[: block.index(">") + 1])
        if not SIZE_CLASS.search(head):
            # у иконки нет класса с размером → ставим её собственный размер из макета
            w, h = SIZES.get(icon, (None, None))
            if w:
                head = head.replace("<svg", f'<svg width="{w}" height="{h}"', 1)
        text = text[:start] + f"{head}<use href=\"{SPRITE.format(icon)}\"/></svg>" + text[end:]

    if not dry:
        path.write_text(text, encoding="utf-8")
    return len(edits)


def main() -> None:
    global SIZES
    dry = "--dry" in sys.argv
    sprite_text = (ROOT / "src" / "html" / "includes" / "icons-sprite.svg").read_text(encoding="utf-8")
    SIZES = {m.group(1): (m.group(2), m.group(3)) for m in SYMBOL_RE.finditer(sprite_text)}
    jobs = load_map()
    total = 0
    for name, file_jobs in jobs.items():
        path = BLOCKS / name
        if not path.exists():
            path = PAGES / name
        total += apply(path, file_jobs, dry)
    print(f"{'[dry] ' if dry else ''}заменено иконок: {total} в {len(jobs)} блоках")


if __name__ == "__main__":
    main()
