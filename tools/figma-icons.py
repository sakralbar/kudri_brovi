#!/usr/bin/env python3
"""
Иконки страницы HydraFacial прямо из макета `.fig` → `assets/icons/*.svg` + спрайт `src/html/includes/icons-sprite.svg`.

Зачем: figlens умеет рендерить любой узел макета в SVG (`figlens export <node> out.svg`),
и это ровно та геометрия, которую рисует рендерер макета (штрихи уже развёрнуты в контуры).
Экспорт из Figma через UI даёт другой результат, поэтому берём вектор из файла.

Что делает скрипт:
  1. читает `tools/icons.manifest.json` — список иконок: {name, node, section, note};
  2. одним прогоном `figlens export --frames` рендерит все узлы в SVG;
  3. нормализует каждый SVG:
       • координаты сдвигаются в 0,0 (убираем `transform="translate(-6000 -…)"`),
       • заливка → `currentColor` (цвет задаётся классами Tailwind у <svg>),
       • числа округляются до 0.01,
       • `width`/`height` убираются — размер задаёт разметка (`size-5`, `size-[22px]`…);
  4. пишет файлы `assets/icons/<name>.svg`;
  5. собирает спрайт `src/html/includes/icons-sprite.svg` с `<symbol id="i-<name>">`.

Использование в разметке (спрайт подключается в страницу один раз, инлайн — чтобы работало и по file://):
    <svg class="size-5 text-accent" aria-hidden="true"><use href="#i-clock"/></svg>

Запуск:
    python3 tools/figma-icons.py            # пересобрать иконки и спрайт
    python3 tools/figma-icons.py --check    # только проверить, что узлы манифеста на месте
"""

import argparse
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FIG = ROOT / "макеты" / "maket_kudri-brovi.fig"
MANIFEST = ROOT / "tools" / "icons.manifest.json"
ICONS_DIR = ROOT / "assets" / "icons"
SPRITE = ROOT / "src" / "html" / "includes" / "icons-sprite.svg"

CMD = "MmLlHhVvCcSsQqTtAaZz"
CMD_CLASS = f"[{CMD}]"
NUM = r"-?\d*\.?\d+(?:[eE][-+]?\d+)?"
TOKEN_RE = re.compile(f"{CMD_CLASS}|{NUM}")
ARGS = {"M": 2, "L": 2, "T": 2, "H": 1, "V": 1, "C": 6, "S": 4, "Q": 4, "A": 7, "Z": 0}


def fmt(value: float) -> str:
    """Число в путь SVG: 2 знака, без хвостовых нулей."""
    text = f"{value:.2f}".rstrip("0").rstrip(".")
    return "0" if text in ("-0", "") else text


def shift_path(d: str, dx: float, dy: float) -> str:
    """Сдвигает абсолютные координаты пути на (dx, dy); относительные не трогает."""
    tokens = TOKEN_RE.findall(d)
    out = []
    i = 0
    cmd = None
    while i < len(tokens):
        token = tokens[i]
        if token in CMD:
            cmd = token
            i += 1
            out.append(token)
            continue
        if cmd is None:  # путь без команды — не должно случаться
            raise ValueError(f"путь без команды: {d[:60]}")
        upper = cmd.upper()
        size = ARGS[upper]
        values = [float(v) for v in tokens[i : i + size]]
        i += size
        relative = cmd.islower()

        if not relative:
            if upper == "H":
                values[0] += dx
            elif upper == "V":
                values[0] += dy
            elif upper == "A":
                values[5] += dx
                values[6] += dy
            else:
                for k in range(0, size, 2):
                    values[k] += dx
                    values[k + 1] += dy
        out.append(" ".join(fmt(v) for v in values))

    # Склеиваем без лишних пробелов: "M 0 0 L 1 1" → "M0 0L1 1"
    text = " ".join(out).replace(" -", "-")
    return re.sub(rf"({CMD_CLASS}) ", r"\1", text)


def normalize(svg: str, name: str, node: str) -> tuple[str, str]:
    """Возвращает (файл иконки, содержимое <symbol>)."""
    head = re.search(r"<svg[^>]*>", svg).group(0)
    view = re.search(r'viewBox="([^"]+)"', head)
    if not view:
        raise ValueError(f"{name}: нет viewBox")
    view_box = view.group(1)

    offset = re.search(r'transform="translate\(([-\d.]+)[ ,]+([-\d.]+)\)"', svg)
    dx, dy = (float(offset.group(1)), float(offset.group(2))) if offset else (0.0, 0.0)

    body = re.sub(r"^.*?<svg[^>]*>", "", svg, flags=re.S)
    body = re.sub(r"</svg>\s*$", "", body, flags=re.S)
    if offset:
        # снимаем только внешнюю обёртку <g transform="translate(…)"> вместе с её </g>
        body = body.replace(f"<g {offset.group(0)}>", "", 1)
        close = body.rstrip().rfind("</g>")
        if close != -1:
            body = body[:close] + body[close + 4 :]
    body = re.sub(r"<defs>\s*</defs>", "", body)

    # координаты путей → сдвиг в 0,0
    body = re.sub(r'(?<![\w-])d="([^"]+)"', lambda m: f'd="{shift_path(m.group(1), dx, dy)}"', body)

    # clipPath из figlens повторяет рамку значка: при внешнем <use> ссылка url(#…)
    # ищется в документе страницы, поэтому такой clip только вредит — убираем,
    # если прямоугольник клипа совпадает с viewBox
    clip = re.search(r'<clipPath[^>]*>(.*?)</clipPath>', body, re.S)
    if clip:
        nums = [float(n) for n in re.findall(NUM, clip.group(1))]
        xs, ys = nums[0::2], nums[1::2]
        vb = [float(v) for v in view_box.split()]
        if (
            abs(min(xs)) < 0.2
            and abs(min(ys)) < 0.2
            and abs(max(xs) - vb[2]) < 0.2
            and abs(max(ys) - vb[3]) < 0.2
        ):
            body = re.sub(r"<defs>.*?</defs>", "", body, flags=re.S)
            body = re.sub(r'\sclip-path="url\(#[^)]*\)"', "", body)

    # цвет → currentColor (кроме fill="none")
    body = re.sub(r'fill="#(?!none)[0-9a-fA-F]{3,8}"', 'fill="currentColor"', body)
    body = re.sub(r'stroke="#[0-9a-fA-F]{3,8}"', 'stroke="currentColor"', body)
    # пустые <g> (без атрибутов) разворачиваем: <g>…</g> → …, сохраняя вложенность
    for _ in range(5):
        unwrapped = re.sub(r"<g\s*>(?:(?!<g[\s>])[\s\S])*?</g>", lambda m: m.group(0)[3:-4], body)
        if unwrapped == body:
            break
        body = unwrapped
    body = re.sub(r"\n\s*\n+", "\n", body).strip()

    icon = (
        f"<!-- Иконка из макета: {node} → assets/icons/{name}.svg\n"
        f"     Сгенерировано tools/figma-icons.py, не редактировать вручную. -->\n"
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view_box}" fill="none">\n'
        f"{body}\n</svg>\n"
    )
    symbol = (
        f'  <symbol id="i-{name}" viewBox="{view_box}">\n    '
        + body.replace("\n", "\n    ")
        + "\n  </symbol>\n"
    )
    return icon, symbol


def run_export(nodes: list[str], out_dir: Path) -> None:
    if not FIG.exists():
        sys.exit(f"нет файла макета: {FIG}")
    ids = out_dir / "ids.txt"
    ids.write_text("\n".join(nodes), encoding="utf-8")
    result = subprocess.run(
        [
            "npx",
            "figlens",
            "export",
            str(FIG),
            "--frames",
            str(ids),
            "--out-dir",
            str(out_dir),
            "--format",
            "svg",
        ],
        cwd=ROOT,
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        sys.exit(f"figlens export упал:\n{result.stderr[-2000:]}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Иконки из .fig → assets/icons + спрайт")
    parser.add_argument("--check", action="store_true", help="только проверить узлы манифеста")
    args = parser.parse_args()

    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    icons = manifest["icons"]
    nodes = [icon["node"] for icon in icons]

    tmp = Path(tempfile.mkdtemp(prefix="figicons-"))
    try:
        run_export(nodes, tmp)
        if args.check:
            missing = [n for n in nodes if not (tmp / f"{n.replace(':', '-')}.svg").exists()]
            print(f"иконок в манифесте: {len(icons)}, не выгрузилось: {len(missing)}")
            for node in missing:
                print("  нет узла:", node)
            return

        ICONS_DIR.mkdir(parents=True, exist_ok=True)
        symbols = []
        total = 0
        for icon in icons:
            node = icon["node"]
            src = tmp / f"{node.replace(':', '-')}.svg"
            if not src.exists():
                sys.exit(f"figlens не выгрузил узел {node} ({icon['name']})")
            icon_svg, symbol = normalize(src.read_text(encoding="utf-8"), icon["name"], node)
            dest = ICONS_DIR / f"{icon['name']}.svg"
            dest.write_text(icon_svg, encoding="utf-8")
            total += len(icon_svg.encode())
            symbols.append(symbol)

        sprite = (
            "<!-- Спрайт иконок страницы HydraFacial.\n"
            "     Источник — макет maket_kudri-brovi.fig (узлы из tools/icons.manifest.json).\n"
            "     Сгенерировано tools/figma-icons.py, не редактировать вручную. -->\n"
            '<svg xmlns="http://www.w3.org/2000/svg" style="display:none" aria-hidden="true">\n'
            + "".join(symbols)
            + "</svg>\n"
        )
        SPRITE.parent.mkdir(parents=True, exist_ok=True)
        SPRITE.write_text(sprite, encoding="utf-8")
        print(
            f"✓ иконок: {len(icons)} → assets/icons/ ({total / 1024:.0f} КБ), "
            f"спрайт src/html/includes/icons-sprite.svg ({len(sprite.encode()) / 1024:.0f} КБ)"
        )
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    main()
