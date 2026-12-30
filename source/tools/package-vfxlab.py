"""Build the single-resource VFXLab 3.1 package from tracked project sources."""
from pathlib import Path
import argparse, shutil, tempfile, zipfile

root = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser()
parser.add_argument('--output', type=Path, default=root/'lab/fivemro-native-vfx-lab-v3.1.zip')
args = parser.parse_args()
with tempfile.TemporaryDirectory() as directory:
    staging = Path(directory)
    shutil.copytree(root/'native-tester/fivemro_native_vfx_tester', staging/'fivemro_native_vfx_tester')
    shutil.copytree(root/'lab/world/assets', staging/'fivemro_native_vfx_tester/world/assets', dirs_exist_ok=True)
    shutil.copyfile(root/'lab/README-v3.1.md', staging/'README.md')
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
