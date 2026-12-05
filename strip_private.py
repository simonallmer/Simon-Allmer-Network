#!/usr/bin/env python3
"""Git filter: removes private fields before contacts.js / projects.js reach git.

Your own contacts.js keeps its ratings, rating comments and notes. Git only
ever stores (and pushes) the stripped version. Set up in .gitattributes and
.git/config ("filter.private"); git runs it by itself on every commit.

Reads the file on stdin, writes the stripped file to stdout. If the file can't
be read, it fails, and git then refuses the commit instead of storing it raw.
"""
import json
import re
import sys

PRIVATE = {
    "CONTACTS": ("rating", "review", "notes"),
    "PROJECTS": ("notes",),
}


def main():
    text = sys.stdin.read()
    m = re.search(r"window\.(CONTACTS|PROJECTS)\s*=\s*(\[.*\])\s*;?\s*$", text, re.S)
    if not m:
        sys.exit("strip_private: no window.CONTACTS or window.PROJECTS list found")
    var, data = m.group(1), json.loads(m.group(2))
    fields = PRIVATE[var]
    data = [{k: v for k, v in item.items() if k not in fields} for item in data]
    sys.stdout.write(text[:m.start()] + f"window.{var} = " +
                     json.dumps(data, ensure_ascii=False, indent=2) + ";\n")


if __name__ == "__main__":
    main()
