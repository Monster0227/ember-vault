#!/bin/sh
set -eu
cd -P "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1 || ! node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 18 ? 0 : 1)"; then
  printf "%s\n" "本地服务需要 Node.js 18 或更高版本。也可直接打开 dist/index.html 离线游玩。" >&2
  if [ -t 0 ]; then printf "%s" "按回车键退出。"; read -r _ || true; fi
  exit 1
fi
export PORT=8844 EMBER_IDLE_MINUTES=0
exec node tools/serve-local.cjs --open
