"""Build the single-resource VFXLab 3.7 package from tracked project sources."""
from pathlib import Path
import argparse, shutil, tempfile, zipfile, hashlib, json

root = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser()
parser.add_argument('--output', type=Path, default=root/'lab/fivemro-native-vfx-lab-v3.7.zip')
args = parser.parse_args()
native = root/'native-tester/fivemro_native_vfx_tester/ember'
assert (root/'footsteps/kinetic.js').read_bytes() == (native/'kinetic.js').read_bytes()
assert (root/'footsteps/blood-peel.js').read_bytes() == (native/'blood-peel.js').read_bytes()
assert (root/'footsteps/styles.js').read_bytes() == (native/'styles.js').read_bytes()
assert (root/'footsteps/v3/trail-core.js').read_bytes() == (native/'trail-core.js').read_bytes()
for texture in [*(root/'footsteps/styles-assets').glob('*.png'), *(root/'footsteps/v3/assets').glob('*.png')]:
    assert texture.read_bytes() == (native/'assets'/texture.name).read_bytes()
with tempfile.TemporaryDirectory() as directory:
    staging = Path(directory)
    shutil.copytree(root/'native-tester/fivemro_native_vfx_tester', staging/'fivemro_native_vfx_tester')
    shutil.copytree(root/'lab/world/assets', staging/'fivemro_native_vfx_tester/world/assets', dirs_exist_ok=True)
    shutil.copyfile(root/'lab/README-v3.7.md', staging/'README.md')
    shutil.copytree(root/'lab/tests', staging/'tests', ignore=shutil.ignore_patterns('__pycache__'))
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(args.output, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for file in sorted(staging.rglob('*')):
            if file.is_file():
                archive.write(file, file.relative_to(staging))
    with zipfile.ZipFile(args.output) as archive:
        assert archive.testzip() is None
        assert not any(name.startswith('fivemro_ember_steps') for name in archive.namelist())
print(args.output)
if args.output.parent == root/'lab':
    data=args.output.read_bytes(); parts=[]
    for i,offset in enumerate(range(0,len(data),4*1024*1024),1):
        part=args.output.name+f'.{i:03d}'
        (args.output.parent/part).write_bytes(data[offset:offset+4*1024*1024]);parts.append(part)
    (root/'lab/download-v3.7.json').write_text(json.dumps({'name':args.output.name,'size':len(data),'sha256':hashlib.sha256(data).hexdigest(),'parts':parts},indent=2)+'\n')
