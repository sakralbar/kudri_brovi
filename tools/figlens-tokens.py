#!/usr/bin/env python3
"""Собирает дизайн-токены из бандла figlens (design/nodes.json) в отчёты.

Использование:
    python3 tools/figlens-tokens.py макеты/figlens/desktop/design/nodes.json > /tmp/tokens.txt
"""
import json
import sys
from collections import Counter, defaultdict


def hex_of(c):
    r = round(c.get("r", 0) * 255)
    g = round(c.get("g", 0) * 255)
    b = round(c.get("b", 0) * 255)
    a = c.get("a", 1.0)
    h = "#%02X%02X%02X" % (r, g, b)
    return h if a == 1.0 else "%s (%.0f%%)" % (h, a * 100)


def walk(node, out):
    out.append(node)
    for ch in node.get("children") or []:
        walk(ch, out)


def main(path):
    data = json.load(open(path))
    styles = data.get("styles", {})
    doc = data["document"]
    nodes = []
    walk(doc, nodes)

    fill_by_style = defaultdict(Counter)
    text_by_style = defaultdict(set)
    raw_colors = Counter()
    radii = Counter()
    effects = Counter()
    strokes = Counter()

    for n in nodes:
        st = n.get("styles") or {}
        for f in n.get("fills") or []:
            if f.get("type") == "SOLID" and f.get("visible", True) and f.get("color"):
                col = hex_of(f["color"])
                raw_colors[col] += 1
                key = st.get("fill")
                name = styles.get(key, {}).get("name") if key else None
                fill_by_style[name or "(без стиля)"][col] += 1

        key = st.get("text")
        if key and n.get("style"):
            s = n["style"]
            text_by_style[styles.get(key, {}).get("name", key)].add(
                (
                    s.get("fontFamily"),
                    s.get("fontWeight"),
                    s.get("fontSize"),
                    round(s.get("lineHeightPx") or 0, 1),
                    s.get("lineHeightUnit"),
                    s.get("letterSpacing"),
                    s.get("textCase") or "-",
                )
            )

        for side in ("topLeftRadius", "topRightRadius", "bottomRightRadius", "bottomLeftRadius"):
            v = n.get(side)
            if v:
                radii[v] += 1
        if n.get("cornerRadius"):
            radii[n["cornerRadius"]] += 1

        for e in n.get("effects") or []:
            if not e.get("visible", True):
                continue
            effects[
                (
                    e.get("type"),
                    e.get("offset", {}).get("x"),
                    e.get("offset", {}).get("y"),
                    e.get("radius"),
                    e.get("spread"),
                    hex_of(e["color"]) if e.get("color") else None,
                )
            ] += 1

        for s in n.get("strokes") or []:
            if s.get("type") == "SOLID" and s.get("visible", True) and s.get("color"):
                strokes[(hex_of(s["color"]), n.get("strokeWeight"), n.get("strokeAlign"))] += 1

    print("## FILL-стили (Figma styles)")
    for name, cols in sorted(fill_by_style.items(), key=lambda kv: -sum(kv[1].values())):
        total = sum(cols.values())
        variants = ", ".join("%s×%d" % (c, k) for c, k in cols.most_common())
        print("%-28s total=%4d  %s" % (name, total, variants))

    print("\n## TEXT-стили")
    for name, variants in sorted(text_by_style.items()):
        for v in sorted(variants):
            print("%-24s family=%-8s weight=%-6s size=%-5s lh=%-6s unit=%-8s ls=%-6s case=%s" % ((name,) + v))

    print("\n## Цвета без стиля / топ-30")
    for c, k in raw_colors.most_common(30):
        print("%-20s %d" % (c, k))

    print("\n## Радиусы")
    for r, k in sorted(radii.items()):
        print("radius=%-6s %d" % (r, k))

    print("\n## Тени / эффекты")
    for e, k in effects.most_common():
        print("%s" % (str(e),), "×", k)

    print("\n## Обводки (цвет, weight, align)")
    for s, k in strokes.most_common():
        print(s, "×", k)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "макеты/figlens/desktop/design/nodes.json")
