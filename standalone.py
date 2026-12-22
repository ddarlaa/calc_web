"""Собрать переносимую версию для запуска с диска без сетевых запросов."""
from pathlib import Path
import base64
import re
import sys

source = Path(__file__).parent / 'dist'
page = (source / 'index.html').read_text(encoding='utf-8')
style = (source / 'styles.css').read_text(encoding='utf-8')
def embed(match):
    file = source / match[1]
    mime = {'.woff':'font/woff', '.webp':'image/webp'}[file.suffix]
    return 'url(data:' + mime + ';base64,' + base64.b64encode(file.read_bytes()).decode('ascii') + ')'
style = re.sub(r'url\(((?:fonts|assets)/[^)]+)\)', embed, style)
page = page.replace('<link rel="stylesheet" href="styles.css">', '<style>\n' + style + '\n</style>')
scripts = []
for filename in ('engine.js', 'icons.js', 'app.js'):
    page = page.replace('<script defer src="'+filename+'"></script>', '')
    scripts.append('<script>\n'+(source / filename).read_text(encoding='utf-8')+'\n</script>')
licences = '\n'.join(f.read_text(encoding='utf-8') for f in sorted((source / 'fonts').glob('*OFL.txt')))
page = page.replace('</body>', '\n'.join(scripts) + '\n<!--\n' + licences + '\n-->\n</body>')
assert '<script defer' not in page and 'url(assets/' not in page and 'url(fonts/' not in page
assert page.count('data:image/webp;base64,') == 3
assert page.count('data:font/woff;base64,') == 3
Path(sys.argv[1]).write_text(page, encoding='utf-8')
