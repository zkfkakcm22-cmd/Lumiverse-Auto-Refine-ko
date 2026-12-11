#!/usr/bin/env bash
# Auto Refine-ko, GPL-3.0-only. Run only with Lumiverse backend stopped.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
data="${1:-}"
if [ -z "$data" ] || [ ! -d "$data" ]; then
  printf '사용법: bash scripts/install-local-ko.sh "실제 Lumiverse 데이터 폴더"\n' >&2; exit 2
fi
data="$(cd "$data" && pwd)"
test -f "$root/spindle.json" && test -f "$root/dist/frontend.js" && test -f "$root/dist/backend.js"
ext="$data/extensions/auto_refine"
repo="$ext/repo"
[ ! -L "$ext" ] && [ ! -L "$repo" ] || { echo '심볼릭 링크 경로에는 설치하지 않습니다.' >&2; exit 2; }
if [ -e "$ext/spindle.json" ] || [ -e "$ext/spindlefile" ] || [ -e "$ext/spindlefile.json" ]; then
  echo '기존 확장이 직접 배치되어 있습니다. 수동 백업 및 repo 구조로 정리가 필요합니다.' >&2; exit 2
fi
echo "대상: $repo"
echo '백엔드/리파인이 중지되었고 서버 전체와 설정 JSON을 백업했는지 확인하세요.'
read -r -p '계속하려면 YES를 입력: ' answer
[ "$answer" = YES ] || { echo '취소했습니다.'; exit 0; }
mkdir -p "$ext"
stage="$(mktemp -d "$ext/.ko-stage.XXXXXX")"
# Copy the already built package; omit nested repository metadata and dependencies.
( cd "$root"; tar --exclude='./node_modules' --exclude='./.git' --exclude='./.git/*' -cf - . ) | ( cd "$stage"; tar -xf - )
test -f "$stage/spindle.json" && test -f "$stage/dist/frontend.js" && test -f "$stage/dist/backend.js"
if [ -e "$repo" ]; then
  backup="$data/auto-refine-ko-backups/$(date +%Y%m%d-%H%M%S)-$$"
  mkdir -p "$backup"
  mv "$repo" "$backup/repo"
  echo "기존 repo 백업: $backup/repo"
  if ! mv "$stage" "$repo"; then
    mv "$backup/repo" "$repo"; echo '교체 실패. 이전 repo를 복원했습니다.' >&2; exit 1
  fi
else
  mv "$stage" "$repo"
fi
echo '한국어 파일 배치 완료. 기존 storage 및 DB는 건드리지 않았습니다.'
echo 'Lumiverse 재시작 후 새 설치는 Import Local, 기존 설치는 가이드에 따라 활성화하세요.'
