#!/bin/bash
# Build on Apple Silicon. Each invocation compiles the entire selected target
# into a fresh private tree so stale objects cannot enter a package.
set -euo pipefail
umask 077
cd -P "$(dirname "$0")"
base=$PWD
repo=$base/..
old=$repo/native9/src
compiler="$repo/bin/toolchains/blood-0.0.30/blood"
deps=${XK10_DEPS:-$repo/bin/toolchains/win10}
case "$(uname -s)-$(uname -m)" in Darwin-arm64);;*) echo '构建主机需要 macOS arm64。' >&2; exit 2;;esac
export PATH=/usr/bin:/bin:/usr/sbin:/sbin
case ${1:-} in
    --check|--test|macos-arm64) target=macos-arm64; exe=xiaok;;
    windows-x64) target=$1; arch=x86_64; exe=xiaok.exe;;
    windows-arm64) target=$1; arch=aarch64; exe=xiaok.exe;;
    *) echo '用法 build.sh macos-arm64|windows-x64|windows-arm64|--check|--test' >&2; exit 2;;
esac
[[ $# = 1 && -x "$compiler" && ! -L "$compiler" && $(stat -f %u "$compiler") = $(id -u) &&
 $(stat -f %Lp "$compiler") =~ ^(700|755)$ &&
 $(shasum -a 256 < "$compiler"|awk '{print $1}') = f2e9986967b3ada0822e812c0e2bb3642258170ad10f06b35ed996df7ad625c8 ]] ||
 { echo '请先用 native9/bootstrap.sh 安装 Blood 0.0.30。' >&2;exit 2; }
tmp=$(mktemp -d "${TMPDIR:-/tmp}/xiaok-build10.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/src"
cd "$tmp/src"
cp "$old"/*.blood "$old"/*.h .
cp "$base/common"/*.blood .
mv catalog.generated.blood catalog.blood
# Reassemble private compilation units in their original order for byte-identical release builds.
cat "$base/parts/resource6-blood-1-tools.inc" "$base/parts/resource6-blood-2-ui.inc" "$base/parts/resource6-blood-3-messages.inc" "$base/parts/resource6-blood-4-builtin-docs.inc" "$base/parts/resource6-blood-5-assistant-docs.inc" >resource6.blood
cat "$base/parts/state6-blood-1-storage.inc" "$base/parts/state6-blood-2-goals.inc" >state6.blood
cat "$base/parts/agent-blood-1-setup.inc" "$base/parts/agent-blood-2-chat.inc" "$base/parts/agent-blood-3-commands.inc" >agent.blood
cat "$base/parts/tools-blood-1-contract.inc" "$base/parts/tools-blood-2-search.inc" >tools.blood
if [[ $target = macos-arm64 ]];then
    cp "$old"/*.c .
    cat "$base/parts/tools-c-1-paths.inc" "$base/parts/tools-c-2-execution.inc" >tools.c
    cp "$base/common/net.c" .
    mkdir -p vendor/lib
    if [[ $1 != --check ]];then
      xcrun swiftc -target arm64-apple-macosx15.0 -Osize -module-name XKVault -parse-as-library -c "$old/Vault9.swift" -o vault.o
      ar rcs vendor/lib/libxkvault.a vault.o
    fi
fi
{
    sed '/^        ]/,$d' package.blood
    echo '            ,'
    awk '/^xk_[a-z0-9_]+$/ {printf "            \"%s\",\n",$0}' "$old"/*.ffi
    echo '        ]'
    if [[ $target = macos-arm64 ]];then
        printf '        common: Link { c_sources: ['
        for f in *.c; do printf '"%s",' "$f"; done
        echo '], lib_dirs: ["vendor/lib"], libs: ["curl","archive","xkvault"], frameworks: ["Foundation","CryptoKit","LocalAuthentication","Security"] }'
    fi
    printf '    }\n}\n'
} >manifest
mv manifest package.blood
"$compiler" --frozen check --offline
"$compiler" --frozen lint
case "$1" in
    --check) exit 0;;
    --test) BLOOD_NO_VERDICT_CACHE=1 "$compiler" --frozen test --offline --release; exit 0;;
esac
if [[ $target = macos-arm64 ]];then
    "$compiler" --frozen build fastcli.agent.main --offline --release -o "$tmp/$exe"
    "$tmp/$exe" --version
else
    [[ $deps = /* && -d $deps && ! -L $deps && $(stat -f %u "$deps") = $(id -u) && $(stat -f %Lp "$deps") = 700 ]] ||
      { echo '请先用 native10/deps.sh 准备交叉编译工具。' >&2;exit 2; }
    sdk="$deps/llvm/bin"
    cc="$sdk/$arch-w64-mingw32-clang"
    [[ -x $cc && -f "$deps/static-$arch/lib/libcurl.a" && -f "$deps/git-$arch/libgit2.a" ]]
    BLOOD_CPU=generic "$compiler" --frozen build fastcli.agent.main --emit ir --target "$target" --offline --release -o "$tmp/ir"
    mkdir "$tmp/objects";cd "$tmp/objects"
    flags=(-Oz -ffunction-sections -fdata-sections)
    printf '%s\0' "$tmp"/ir/*.ll | xargs -0 -n 1 -P 6 "$cc" "${flags[@]}" -Wno-override-module -c
    for file in "$base"/windows/*.c "$base/common/net.c"; do
        "$cc" "${flags[@]}" -std=c17 -Werror -Wall -Wextra -Wno-unused-parameter -I"$old" -I"$base/windows" \
          -I"$deps/curl/include" -I"$deps/git-$arch/include" -DGIT_STATIC -DCURL_STATICLIB \
          -c "$file" -o "host-$(basename "$file" .c).o"
    done
    "$cc" -static -o "$tmp/$exe" ./*.o "$tmp/ir/blood0.res" "$deps/static-$arch/lib/libcurl.a" "$deps/git-$arch/libgit2.a" \
       -Wl,--stack,16777216 -Wl,--gc-sections -Wl,--no-insert-timestamp -s \
       -lbcrypt -lsynchronization -lcrypt32 -lsecur32 -lws2_32 -liphlpapi -luserenv -ladvapi32 -lrpcrt4 -lole32
    "$sdk/llvm-readobj" --coff-imports "$tmp/$exe" | grep -E 'Machine: |Name: '
fi
out="$repo/bin/$target"
[[ ! -L $out && ! -L $out/$exe && ! -d $out/$exe ]]
mkdir -p "$out"
mv -f "$tmp/$exe" "$out/$exe"
file "$out/$exe"
shasum -a 256 "$out/$exe"
