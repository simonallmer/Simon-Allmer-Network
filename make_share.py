#!/usr/bin/env python3
"""Build share.html: one self-contained file to send to other people.

It contains no star ratings, no rating comments and no contact or project
notes at all (they are removed from the data, not just hidden), and it is
read-only. Run it again after you change contacts.js or projects.js:

    python3 make_share.py
"""
import base64
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
PRIVATE_CONTACT_FIELDS = ("rating", "review", "notes")
PRIVATE_PROJECT_FIELDS = ("notes",)


def read_list(name, var):
    """Read the JSON array out of a file like `window.CONTACTS = [...];`."""
    text = (HERE / name).read_text(encoding="utf-8")
    m = re.search(r"window\." + var + r"\s*=\s*(\[.*\])\s*;?\s*$", text, re.S)
    if not m:
        raise SystemExit(f"Could not find window.{var} in {name}")
    return json.loads(m.group(1))


def strip(items, fields):
    return [{k: v for k, v in item.items() if k not in fields} for item in items]


def js_value(value):
    # "</" would end the <script> tag early
    return json.dumps(value, ensure_ascii=False, indent=2).replace("</", "<\\/")


def inline_script(code):
    return "<script>\n" + code.replace("</script", "<\\/script") + "\n</script>"


def main():
    contacts = strip(read_list("contacts.js", "CONTACTS"), PRIVATE_CONTACT_FIELDS)
    projects = strip(read_list("projects.js", "PROJECTS"), PRIVATE_PROJECT_FIELDS)

    html = (HERE / "index.html").read_text(encoding="utf-8")
    css = (HERE / "style.css").read_text(encoding="utf-8")
    app = (HERE / "app.js").read_text(encoding="utf-8")
    logo = "data:image/png;base64," + base64.b64encode((HERE / "logo.png").read_bytes()).decode()

    data = (
        "window.NETWORK_PUBLIC = true; // read-only, ratings and notes removed\n"
        f"window.CONTACTS = {js_value(contacts)};\n"
        f"window.PROJECTS = {js_value(projects)};"
    )

    replacements = [
        ("<title>Allmer Network</title>", "<title>Allmer Network — Shared</title>"),
        ('<link rel="stylesheet" href="style.css">', "<style>\n" + css + "\n</style>"),
        ('src="logo.png"', f'src="{logo}"'),
        (
            '<script src="contacts.js"></script>\n    <script src="projects.js"></script>\n    <script src="app.js"></script>',
            inline_script(data) + "\n    " + inline_script(app),
        ),
    ]
    for old, new in replacements:
        if old not in html:
            raise SystemExit(f"index.html changed, could not find: {old}")
        html = html.replace(old, new, 1)

    out = HERE / "share.html"
    out.write_text(html, encoding="utf-8")

    # Safety check: nothing private may be left in the file
    left = re.findall(r'"(?:rating|review)"\s*:', html)
    if left:
        raise SystemExit("Private fields still found in share.html, not safe to send")
    print(f"Wrote {out.name}: {len(contacts)} contacts, {len(projects)} projects, no ratings or notes")


if __name__ == "__main__":
    main()
