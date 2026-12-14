"""Dependency checks shared by the score entry point and the arranger."""
from functools import lru_cache
import os
import shutil
import subprocess


def require_ffmpeg():
    return _checked(os.getenv('FFMPEG') or 'ffmpeg')


@lru_cache(maxsize=4)
def _checked(requested):
    binary = shutil.which(requested)
    if not binary:
        raise RuntimeError('未找到可执行的 FFmpeg。请加入 PATH 或将 FFMPEG 设为程序路径。')

    def query(option):
        try:
            run = subprocess.run([binary, '-hide_banner', option], capture_output=True,
                                 check=True, timeout=12)
        except (OSError, subprocess.SubprocessError) as error:
            raise RuntimeError('无法运行 FFmpeg，请检查 FFMPEG 指定的程序。') from error
        return (run.stdout + run.stderr).decode('utf-8', 'replace')

    if 'ffmpeg version' not in query('-version').lower():
        raise RuntimeError('FFMPEG 指定的文件不是可用的 FFmpeg 程序。')
    if 'libmp3lame' not in query('-encoders') or 'ebur128' not in query('-filters'):
        raise RuntimeError('此 FFmpeg 需要包含 libmp3lame 编码器和 ebur128 滤镜。')
    return binary
