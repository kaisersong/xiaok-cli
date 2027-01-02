#!/bin/sh
# Optional, separate from the application package. No startup-time installation.
set -eu
case "$(uname -s):$(uname -m)" in
  Darwin:arm64) ;;
  *) echo '离线项目工具链仅适用于 macOS arm64。' >&2; exit 2;;
esac
PATH=/usr/bin:/bin:/usr/sbin:/sbin
export PATH
umask 077
usage() { echo '用法 toolchains.sh go|bun 绝对路径 [已下载的官方压缩包]' >&2; exit 2; }
test "$#" -eq 2 || test "$#" -eq 3 || usage
case "$1" in
  go)
    folder=go
    exe=go/bin/go
    uri=https://dl.google.com/go/go1.27.5.darwin-arm64.tar.gz
    max=68324942
    compressed=fc3e42ad253316ca380b8c79650e5949a2070035240bcba14020400eef19d2b0
    code=36596af896fb5cf4601a7a061e2df0df2a9367179692a0bf11a230908ffbf972
    ;;
  bun)
    folder=bun-darwin-aarch64
    exe=bun-darwin-aarch64/bun
    uri=https://github.com/oven-sh/bun/releases/download/bun-v1.5.0/bun-darwin-aarch64.zip
    max=67869248
    compressed=f194c2c97c18cf3b1e55b5be86bcc6f31d8fb614e196da266986df44027e6e67
    code=1a41a4c12c8d5ea97ae760da50fdd914a8c912214ac12581026530f75f3a3a00
    ;;
  *) usage;;
esac
case "$2" in /*) ;; *) usage;; esac
root=$2
test ! -L "$root"
if [ ! -e "$root" ]; then
  parent=$(dirname "$root")
  test "$(cd -P "$parent" && pwd -P)" = "$parent"
  mkdir -m 700 "$root"
fi
test "$(cd -P "$root" && pwd -P)" = "$root"
test "$(stat -f '%u:%Lp' "$root")" = "$(id -u):700"
target="$root/$folder"
if [ -e "$target" ] || [ -L "$target" ]; then
  echo '目标已存在，为避免改动原工具链，请使用新的专用目录。' >&2
  exit 2
fi
stage=$(mktemp -d "$root/.setup.XXXXXXXX")
trap 'rm -rf "$stage"' EXIT
if [ "$#" -eq 3 ]; then
  test -f "$3" && test ! -L "$3"
  cat < "$3" >"$stage/archive"
else
  curl -q -fSL --proto '=https' --proto-redir '=https' --max-time 300 --max-filesize "$max" "$uri" -o "$stage/archive"
fi
test "$(stat -f %z "$stage/archive")" = "$max"
test "$(shasum -a 256 < "$stage/archive" | awk '{print $1}')" = "$compressed"
tar -xf "$stage/archive" -C "$stage"
test ! -L "$stage/$folder" && test ! -L "$stage/$exe"
test -f "$stage/$exe" && test -x "$stage/$exe"
test "$(shasum -a 256 < "$stage/$exe" | awk '{print $1}')" = "$code"
test ! -e "$target" && test ! -L "$target"
mv -n "$stage/$folder" "$target"
test ! -e "$stage/$folder"
printf '已校验并安装 %s。运行 CLI 前将 XIAOK_BUILD_TOOLS 设为 %s\n' "$1" "$root"
