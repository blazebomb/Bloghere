from pathlib import Path

replacements = {
    "…": "...",
    "•": "-",
    "“": "\"",
    "”": "\"",
    "’": "'",
    "–": "-",
    "—": "-",
    "-": "-",
    " ": " ",
}

path = Path("app/page.tsx")
text = path.read_bytes().decode("cp1252")
for old, new in replacements.items():
    text = text.replace(old, new)
path.write_text(text, encoding="utf-8")
