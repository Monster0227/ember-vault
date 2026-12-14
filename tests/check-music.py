"""Exercise the optional score tools outside the project directory."""
import argparse
import hashlib
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
ENTRY = ROOT / 'tools' / 'compose_quay_score.py'
SOURCE = ROOT / 'dist' / 'assets' / 'music'


def check(folder, *args, isolated=False, error=None, overrides=None):
    command = [sys.executable, '-B', '-X', 'utf8']
    if isolated:
        command += ['-I', '-S']
    run = subprocess.run(command + [str(ENTRY), *args], cwd=folder, text=True,
                         env={**os.environ, 'EMBER_MUSIC_OUT': str(folder), **(overrides or {})},
                         capture_output=True, encoding='utf-8', timeout=1800)
    if error is not None:
        options = (error,) if isinstance(error, str) else error
        assert run.returncode == 2 and any(x in run.stderr for x in options), run.stderr
        assert 'Traceback' not in run.stderr, run.stderr
    else:
        assert not run.returncode, run.stderr
    return run.stdout


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--render-all', action='store_true',
                        help='Rebuild and compare all tracks. Binary equality requires matching tool versions.')
    args = parser.parse_args()
    with TemporaryDirectory(prefix='ember-score-') as tmp:
        folder = Path(tmp)
        files = sorted(SOURCE.glob('*.mp3'))
        names = [file.stem for file in files]
        assert len(names) == 22
        assert sorted(check(folder, '--list', isolated=True).splitlines()) == names
        check(folder, 'missing-track', isolated=True, error='未知曲目')
        check(folder, '--check', isolated=True, error='无法加载 NumPy')
        print('PASS 22 cues, unknown name, isolated interpreter without NumPy')
        try:
            import numpy  # noqa: F401
        except ImportError:
            if args.render_all:
                raise
            print('SKIP encoder checks, NumPy missing')
            return
        check(folder, '--check', overrides={'FFMPEG': str(folder / 'absent')}, error='未找到可执行的 FFmpeg')
        check(folder, '--check', overrides={'FFMPEG': sys.executable}, error=('无法运行 FFmpeg', '不是可用的 FFmpeg 程序'))
        assert not list(folder.iterdir())
        print('PASS missing or invalid encoder, no files written on failure')
        if args.render_all:
            print(check(folder, '--check').strip())
            dest = folder / 'out'
            check(folder, '--out', str(dest))
            assert sorted(p.name for p in dest.iterdir()) == [f.name for f in files]
            for file in files:
                assert hashlib.sha256((dest / file.name).read_bytes()).digest() == hashlib.sha256(file.read_bytes()).digest(), file.name
            print('PASS all 22 rendered MP3s match the game byte for byte')


if __name__ == '__main__':
    main()
