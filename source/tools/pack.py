import argparse, base64, json
from pathlib import Path
p=argparse.ArgumentParser()
p.add_argument('--output',required=True)
p.add_argument('--atlases',type=Path)
a=p.parse_args()
root=Path(__file__).resolve().parents[1]
web=root/'web'
html=(web/'index.html').read_text()
css=(web/'style.css').read_text()
js=(web/'ragekit-lab.js').read_text()
app=(web/'app.js').read_text()
model=(web/'real-scene.js').read_text()
def b64(path):return base64.b64encode(path.read_bytes()).decode()
wasm=b64(web/'ragekit-lab.wasm')
atlas={}
if a.atlases:
    for kind in ('in','out'):atlas[kind]='data:image/png;base64,'+b64(a.atlases/f'void_{kind}.png')
inline='window.LAB_WASM=Uint8Array.from(atob('+json.dumps(wasm)+'),c=>c.charCodeAt(0));window.LAB_ATLASES='+json.dumps(atlas)+';'
license=(root/'LICENSE-RAGEKIT.txt').read_text()
html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
html=html.replace('<script src="ragekit-lab.js"></script><script src="real-scene.js"></script><script src="app.js"></script>', '<!-- RageKit license:\n'+license+'\n--><script>'+inline+'</script><script>'+js.replace('</script','<\\/script')+'</script><script>'+model.replace('</script','<\\/script')+'</script><script>'+app.replace('</script','<\\/script')+'</script>')
out=Path(a.output);out.parent.mkdir(parents=True,exist_ok=True);out.write_text(html)
print(out, out.stat().st_size)
