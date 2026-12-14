"""Render the chamber arrangement of 渡灯谣. Requires numpy and ffmpeg (PATH or FFMPEG)."""
from pathlib import Path
import os
import sys

TOOLS = Path(__file__).resolve().parent
if str(TOOLS) not in sys.path:
    sys.path.insert(0, str(TOOLS))

import score_waterways
import score_wall_and_crypt
import score_clocktower

OUT = Path(os.getenv('EMBER_MUSIC_OUT', Path(__file__).resolve().parents[1] / 'dist/assets/music'))
# Bars are written in scale degrees; / gives a note its length in beats and _ is a rest.
# The opening leap and the two short answering notes belong to the child's lamp signal.
CUES = {
    'quay-bell': (62,'major',74,3,'felt',[0,3,5,2,3,0,4,0],[
        '0/.75 4/1.5 _/.75','_/.5 3 2/.5 0','5/2 4/.5 2/.5','_ 2/1.5 _/.5',
        '3/.5 4/.5 7/2','6 4/1.5 _/.5','1/1.5 _/.5 -1','0/2 _']),
    'quay-procession': (62,'major',78,3,'flute',[0,3,5,4,0,3,1,0],[
        '_/.5 4/.5 7/1.5 _/.5','_/.5 6/.5 4/1.5 _/.5','5 7/.5 9/1.5','7/2.5 _/.5',
        '_ 4/.5 7/1.5','6/1.5 _/.5 3','2/.5 4/.5 1','0/1.5 _/1.5']),
    'quay-warden': (62,'phrygian',62,4,'cello',[0,1,5,0],[
        '-3/1.5 _/.5 1/2','1/2.5 0/.5 _','_ -2/2 1','0/2.5 _/1.5']),
    # A single cue covers the furnace, shaft and awakening; its low phrase opens into a high piano answer.
    'quay-furnace': (62,'dorian',77,3,'cello',[0,1,5,4,0,3,5,4,3,0,4,0],[
        '4/1.5 3/.5 0','1/2 _','2/.5 0/.5 -2/1.5 _/.5','-3/2 _',
        '-7/2.5 _/.5','_ 0/.5 2/.5 3','5/1.5 _/.5 2','1/2 _',
        '3 4/.5 7/1.5','6/1.5 4/.5 _','2/1.5 1/.5 -1','0/2 _'])
}

# Each biome has a different pulse, ornament, register and answering instrument.
# The second half moves the first phrase into another voice and develops the second phrase.
MAPS = {
    'menu': (62,'major',80,3,'lute',[0,3,5,4,0,2,3,4,5,3,0,6,1,3,4,0],[
        '0/.5 4/.5 2/1.5 3/.5','4/2 _','6/1.5 5/.5 4','2/2 1','0 4 7','9/.5 8/.5 7/2','5/.5 4/.5 3/2','4/2 _',
        '7/1.5 9/.5 8','7/.5 6/.5 5/2','4/2 2','1/.5 2/.5 4/2','5/1.5 3/.5 1','3/.5 4/.5 5 2','1 4 1','0/2 _']),
    'rest': (60,'major',72,3,'felt',[0,2,5,3,0,6,1,4,5,3,2,4,0,5,4,0],[
        '4/1.5 2/.5 0','2/2 _','5/.5 4/.5 2 0','3/2 2','4/.5 7/.5 6/2','4/1.5 2/.5 1','2 3 5','4/2 _',
        '7/.5 8/.5 9/2','7/1.5 5/.5 3','4/2 2','1/.5 4/.5 2/2','0 2 4','5/1.5 2/.5 0','1/2 -1','0/2 _']),

}

# Each pair of regions has its own written score and accompaniment.
CHAPTER_PARTS = {}
for book in (score_waterways, score_wall_and_crypt, score_clocktower):
    MAPS.update(book.SCORES)
    for region_name in book.SCORES:
        CHAPTER_PARTS[region_name] = book.accompany

# The jail keys answer after three beats; the standard-bearer has a dotted march.
# The mother and the warden get longer bowed notes. Both phases have their own composed B phrase.
BATTLES = {
    'lock': (55,'dorian',88,5,'lute',[0,0,3,1,0,5,4,0],[
        '0/1.5 _/.5 -3 4/2','_ 4/.5 3/.5 1/2 _','3 -2 0/2 2','1/3 _/2',
        '_/.5 0/.5 2 4/.5 5/.5 7/2','5/2 _ 2 3','4/.5 3/.5 1/2 -1 _','0/3 _/2']),
    'lock2': (55,'dorian',101,5,'cello',[0,3,1,4,0,5,6,0],[
        '0/.75 2/.25 4 7/1.5 _/.5 6','5/1.5 3/.5 2 _ 0','1/.5 3/.5 5/2 4 2','4/3 _ 1',
        '_/.5 4/.5 7/1.5 9/.5 7/2','5 3/1.5 2/.5 _ 0','6 4/.5 3/.5 1/2 -1','0/3.5 _/1.5']),
    'brood': (58,'phrygian',64,3,'flute',[0,1,3,0,5,1,4,0],[
        '_ 4/.5 5/1.5','1/2.5 _/.5','3/.5 5/.5 6/1.5 5/.5','4/2 _',
        '5/1.5 _/.5 2','1/.5 3/.5 5/2','4/1.5 1/.5 _','0/2 _']),
    'brood2': (58,'phrygian',77,3,'strings',[0,1,5,3,1,3,4,0],[
        '7/1.5 5/.5 4','_/.5 5/.5 8/2','6/.5 5/.5 2/1.5 _/.5','3/2 1',
        '1/.5 3/.5 5/.5 8/1.5','6 5 3','4/1.5 1/.5 -1','0/2 _']),
    'standard': (60,'mix',94,4,'reed',[0,6,3,4,5,3,4,0],[
        '0/.75 2/.25 4/2 _','6/1.5 4/.5 2 _','3/.75 5/.25 7/2 5','4/2.5 _/1.5',
        '5 7/.75 8/.25 9/2','7/1.5 5/.5 3/2','4 1/.5 2/.5 -1/2','0/3 _']),
    'standard2': (60,'mix',107,4,'strings',[0,3,6,4,5,3,4,0],[
        '_/.5 4/.5 7/.75 6/.25 4/1.5 2/.5','3 5/.5 7/.5 9/2','6/.5 7/.5 4 2/2','4/2 _ 1',
        '5/.75 7/.25 9/.75 8/.25 7/2','5 3 5/.5 4/.5 3','1/.5 4/.5 2 -1/2','0/2.5 _/1.5']),
    'epic-boss': (55,'minor',70,4,'cello',[0,5,3,4,0,1,4,0],[
        '-3/2 _ 0','2/1.5 0/.5 -2/2','3/2 _/.5 2/.5 1','-1/3 _',
        '_ 0/.75 4/.25 7/2','5/1.5 3/.5 1/2','4/2 1 -1','0/3 _']),
    'warden2': (55,'minor',83,4,'felt',[0,3,5,4,0,5,4,0],[
        '0 4/.5 7/1.5 6','5/2 3/.5 2/.5 1','_/.5 5/.5 7 9/2','7/1.5 4/.5 _/2',
        '0/.75 2/.25 4 7/.75 9/.25 11','9/1.5 7/.5 5/2','4/1.5 3/.5 1 -1','0/3 _'])
}
INTERLUDES = {
    'furnace': (65,'major',76,3,'lute',[0,3,5,4,0,3,4,0],[
        '0 2/.5 4/1.5','3/2 2','5 4/.5 2/.5 _','1/2 _','_/.5 0/.5 4 7','5/2 3','2/.5 4/.5 1','0/2 _']),
    'arena': (55,'dorian',60,4,'felt',[0,3,1,0],[
        '-7/2 _/2','_ -2/.5 0/1.5 _','1/2 _ 4','-3/1.5 _/2.5']),
    'ending': (62,'major',70,3,'flute',[0,3,5,4,3,0,4,0],[
        '_/.5 0/.5 4/1.5 2/.5','3 2/.5 0/1.5','5/1.5 7/.5 9','7/2 4',
        '5/.5 4/.5 3 2','4/1.5 _/.5 2','1 4/.5 -1/1.5','0/2 _'])
}

def render(name, score, out=OUT):
    from score_lantern_variations import render as arrange
    out.mkdir(parents=True,exist_ok=True)
    arrange(name,score,name in MAPS,name in BATTLES,CHAPTER_PARTS.get(name),out)

def main(argv=None):
    from argparse import ArgumentParser
    import subprocess
    from music_tools import require_ffmpeg

    scores = {**CUES, **MAPS, **BATTLES, **INTERLUDES}
    parser = ArgumentParser(description='将《余烬地牢》乐谱渲染为 MP3。默认处理全部曲目。')
    parser.add_argument('names', nargs='*', metavar='曲目', help='选填，用空格分隔，名称不带 .mp3')
    parser.add_argument('--list', action='store_true', help='列出曲名，无需音频依赖')
    parser.add_argument('--check', action='store_true', help='仅检查 NumPy 和 FFmpeg 环境')
    parser.add_argument('--out', type=Path, default=OUT, help='输出目录，默认使用 EMBER_MUSIC_OUT 或游戏的配乐目录')
    args = parser.parse_args(argv)
    unknown = sorted(set(args.names) - scores.keys())
    if unknown:
        parser.error('未知曲目 ' + '、'.join(unknown) + '。请用 --list 查看可用名称。')
    if args.list:
        print('\n'.join(scores))
        return
    try:
        import numpy as np
    except ImportError:
        parser.error('无法加载 NumPy。请运行 python -m pip install -r "' +
                     str(TOOLS / 'requirements.txt') + '"。')
    try:
        binary = require_ffmpeg()
        if args.check:
            print('NumPy ' + np.__version__ + ' / FFmpeg ' + binary)
            return
        for name in dict.fromkeys(args.names or scores):
            render(name, scores[name], args.out)
    except subprocess.CalledProcessError as error:
        detail = (error.stderr or b'').decode('utf-8', 'replace').strip().splitlines()
        parser.error('FFmpeg 未能写入曲目。' + (detail[-1] if detail else '请检查编码器和输出目录。'))
    except (OSError, RuntimeError, subprocess.TimeoutExpired) as error:
        parser.error(str(error))


if __name__ == '__main__':
    main()
