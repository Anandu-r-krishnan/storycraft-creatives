#!/usr/bin/env python3
"""Puts the app page together.  tools/join.py OUT

src/page.html is the outline. A line like   @@js/05-jobs.js@@   is replaced by that file from src/.
The js files are not modules: they are one script, joined in the order of src/page.html,
so a function in one file can use everything in the others.
"""
import os, re, sys

SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src')


def join():
    used = set()

    def part(m):
        name = m.group(1)
        if name in used:
            sys.exit('src/page.html uses %s twice' % name)
        used.add(name)
        with open(os.path.join(SRC, name), encoding='utf-8', newline='') as f:
            t = f.read()
        if not t.endswith('\n'):
            sys.exit('src/%s must end with a new line' % name)
        return t

    with open(os.path.join(SRC, 'page.html'), encoding='utf-8', newline='') as f:
        page = re.sub(r'^@@(.+?)@@\n', part, f.read(), flags=re.M)
    have = {os.path.join(d, f) for d in ('css', 'html', 'js', 'lib') for f in os.listdir(os.path.join(SRC, d)) if not f.startswith('.')}
    if have - used:
        sys.exit('Not used in src/page.html: ' + ', '.join(sorted(have - used)))
    return page


if __name__ == '__main__':
    with open(sys.argv[1], 'w', encoding='utf-8', newline='') as f:
        f.write(join())
