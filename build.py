"""Build the single-file site: inlines src/js/*.js into src/template.html -> index.html.
Usage: python build.py          (writes index.html)
       DEBUG=1 python build.py  (writes dist-debug/index.html with a window.__CSL test hook)"""
import os, pathlib
root = pathlib.Path(__file__).parent
order = ['util', 'masks', 'patterns', 'render', 'freehand', 'showcase', 'app-core', 'app-tools', 'app-print', 'app-ui']
js = '\n'.join((root / 'src' / 'js' / f'{n}.js').read_text(encoding='utf-8') for n in order)
debug = bool(os.environ.get('DEBUG'))
if debug:
    js += '\nwindow.__CSL={S,P,R,M,FH,U,commit,refreshAll,renderNow,setStep,setFxTab,setFhTool,setTool,doExport,projectJSON,loadProjectText,previewFx,renderFx,active,fitView,toScr};'
js = '(function(){"use strict";\n' + js + '\n})();'
html = (root / 'src' / 'template.html').read_text(encoding='utf-8').replace('/*__JS__*/', js)
out = root / ('dist-debug/index.html' if debug else 'index.html')
out.parent.mkdir(exist_ok=True)
out.write_text(html, encoding='utf-8')
print(f'wrote {out} ({len(html):,} bytes)')
