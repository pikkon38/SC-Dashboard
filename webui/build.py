"""Builds companion/web/index.html (one self-contained page) from the files in webui/."""
import re


def strip_fontface(css):
    return re.sub(r'@font-face\{[^}]*\}', '', css)


def scope_sel(sel, pre):
    out = []
    for s in sel.split(','):
        s = s.strip()
        if not s:
            continue
        if s in (':root', 'html'):
            out.append(pre)
        elif s == 'body':
            out.append(pre + ' body')
        elif s.startswith(':root'):
            out.append(pre + s[5:])
        elif s.startswith('[data-theme'):
            out.append(pre + s)
        elif s.startswith('html'):
            out.append(pre + s[4:])
        else:
            out.append(pre + ' ' + s)
    return ','.join(out)


def scope(css, pre):
    css = strip_fontface(css)
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    out = []
    i, n = 0, len(css)
    while i < n:
        if css[i].isspace():
            i += 1
            continue
        j = css.index('{', i)
        head = css[i:j].strip()
        d, k = 0, j
        while True:
            if css[k] == '{':
                d += 1
            elif css[k] == '}':
                d -= 1
                if d == 0:
                    break
            k += 1
        body = css[j + 1:k]
        if head.startswith('@keyframes'):
            out.append(head + '{' + body + '}')
        elif head.startswith('@media'):
            out.append(head + '{' + scope(body, pre) + '}')
        else:
            out.append(scope_sel(head, pre) + '{' + body + '}')
        i = k + 1
    return '\n'.join(out)


import os
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'companion', 'web', 'index.html')


def rd(f):
    return open(os.path.join(HERE, f), encoding='utf-8').read()


css = '\n'.join([
    rd('css/common.css'),
    '/* ===== Soft ===== */',
    scope(rd('css/v4.css'), 'html[data-skin=soft]'),
    scope(rd('css/soft-extra.css'), 'html[data-skin=soft]'),
    '/* ===== Flat family: Flight + Slate, Nebula, Ops, Lagoon ===== */',
    scope(rd('css/v3.css'), 'html[data-fam=flat]'),
    scope(rd('css/flight-adapt.css'), 'html[data-fam=flat]'),
    scope(rd('css/flat-tokens.css'), 'html[data-fam=flat]'),
    rd('css/skins.css'),
    '/* ===== MFD ===== */',
    scope(rd('css/mfd.css'), 'html[data-skin=mfd]'),
    rd('css/resp.css'),
    rd('css/app.css'),
])
START = '/* ================= start ================= */'
SHIP3D = rd('ship3d.js').replace('  /*@MODELS@*/', rd('ship3d_models.js').strip()).replace('/*@STATS@*/{}', rd('ship_stats.json').strip())  # more ship models, kept in their own file; hull/armor ratings from the game files
APP = rd('app.js').replace(START, rd('extras.js') + '\n' + SHIP3D + '\n' + START)
assert rd('extras.js') in APP and SHIP3D in APP
html = f'''<!doctype html>
<html lang="en" data-skin="soft" data-fam="soft" data-theme="dark"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="SC Dash">
<title>SC Dashboard</title>
<!-- Built by webui/build.py from webui/. Edit those files, not this one. -->
<style>
{css}
</style></head>
<body>
{rd('body.html')}
<script>
{APP}
</script>
</body></html>'''
with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
    f.write(html)
print(OUT, len(html))
