#!/bin/sh
# Project-local compiler installation. The built CLI does not run this script.
set -eu
case "$(uname -s):$(uname -m)" in
  Darwin:arm64) ;;
  *) printf '%s\n' 'Blood 实验版仅支持 macOS arm64。' >&2; exit 2;;
esac
cd -P "$(dirname "$0")/.."
umask 077
version=0.0.30
asset="blood-$version-macos-arm64.tar.gz"
archive_sha=302e8fa1c7cdf15822870f8c4577eb7fd1f4796f06beedba6f545f2ac55007ed
compiler_sha=f2e9986967b3ada0822e812c0e2bb3642258170ad10f06b35ed996df7ad625c8
directory="$PWD/bin/toolchains"
destination="$directory/blood-$version"
mkdir -p "$directory"
verify_compiler() {
  test -f "$1/blood" && test ! -L "$1/blood" &&
    test "$(/usr/bin/shasum -a 256 <"$1/blood" | /usr/bin/awk '{print $1}')" = "$compiler_sha"
}
if [ -e "$destination" ] || [ -L "$destination" ]; then
  if [ ! -L "$destination" ] && verify_compiler "$destination"; then
    "$destination/blood" --version
    exit 0
  fi
  echo '目标已存在但未通过校验。原文件保持不变。' >&2
  exit 2
fi
stage="$(mktemp -d "$directory/.blood.XXXXXXXX")"
trap 'rm -rf "$stage"' EXIT
if [ "$#" -eq 1 ]; then
  cp "$1" "$stage/$asset"
elif [ "$#" -eq 0 ]; then
  /usr/bin/curl -q -fSL --proto '=https' --proto-redir '=https' --max-time 300 --max-filesize 130740091 \
    "https://github.com/anomalyco/blood/releases/download/v$version/$asset" -o "$stage/$asset"
else
  echo '用法 bootstrap.sh [已下载的官方压缩包]' >&2
  exit 2
fi
test "$(/usr/bin/shasum -a 256 <"$stage/$asset" | /usr/bin/awk '{print $1}')" = "$archive_sha"
mkdir "$stage/files"
/usr/bin/tar -xzf "$stage/$asset" -C "$stage/files"
verify_compiler "$stage/files"
"$stage/files/blood" --version
test ! -e "$destination" && test ! -L "$destination"
mv "$stage/files" "$destination"
