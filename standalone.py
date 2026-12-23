"""Bundle the current game with all local runtime assets and the Three.js license."""
import re
from pathlib import Path

root = Path(__file__).resolve().parent
source = (root / 'index.html').read_text()
source = re.sub(r'<link rel="stylesheet" href="([\w.]+)" />',
                lambda match: '<style>\n' + (root / match[1]).read_text() + '\n</style>', source)
source = re.sub(r'<script src="([\w.]+)"></script>',
                lambda match: '<script>\n' + (root / match[1]).read_text() + '\n</script>', source)
source = source.replace('<a class="chip hideSmall" href="classic.html">Classic ↗</a>', '')
source = source.replace(' or <a href="classic.html">play Classic</a>', '')
source = source.replace('</head>', '<!--\n' + (root / 'THREE-LICENSE.txt').read_text() + '\n-->\n</head>')
assert 'classic.html' not in source and '<script src=' not in source
(root.parent / 'Apex-Shift-V13-Unlimited.html').write_text(source)
