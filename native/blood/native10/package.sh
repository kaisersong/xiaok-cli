#!/bin/bash
# Package only built applications, notices and named sources. No user profile,
# benchmark receipts, compiler, VM, executables from test harnesses or caches.
set -euo pipefail
umask 077
export PATH=/usr/bin:/bin:/usr/sbin:/sbin COPYFILE_DISABLE=1 TZ=UTC
cd -P "$(dirname "$0")/.."
deps=${XK10_DEPS:-$PWD/bin/toolchains/win10}
base=xiaok-blood-2.1.0
compiler=bin/toolchains/blood-0.0.30
license=../../LICENSE
[[ ! -f LICENSE ]] || license=LICENSE
[[ $# == 0 && -f $license && -d $deps && ! -L $deps && $(stat -f %Lp "$deps") = 700 ]]
temp=$(mktemp -d "$PWD/bin/.pack10.XXXXXXXX")
trap 'rm -rf "$temp"' EXIT
mkdir -p "$temp/empty" "$temp/home" "$temp/project"
common(){
    mkdir -p "$1/licenses"
    cp native10/QUICKSTART.md "$1/README.md"
    cp "$license" "$1/licenses/Xiaok.txt"
    cp "$compiler/LICENSE" "$1/licenses/Blood.txt"
    cp "$compiler/THIRD-PARTY-NOTICES.md" "$compiler/UNICODE-LICENSE.txt" "$1/licenses/"
}
for arch in x64 arm64; do
    file=$base-windows-$arch.zip
    stage=$temp/win-$arch
    common "$stage"
    cp "bin/windows-$arch/xiaok.exe" "$stage/xiaok.exe"
    cp "$deps/llvm/LICENSE.TXT" "$stage/licenses/LLVM-MinGW.txt"
    cp "$deps/curl/COPYING" "$stage/licenses/libcurl.txt"
    cp "$deps/libgit2/COPYING" "$stage/licenses/libgit2.txt"
    cp "$deps/libgit2/AUTHORS" "$stage/licenses/libgit2-AUTHORS.txt"
    cp "$deps/libgit2/deps/llhttp/LICENSE-MIT" "$stage/licenses/llhttp.txt"
    cp "$deps/libgit2/deps/zlib/LICENSE" "$stage/licenses/zlib.txt"
    cp "$deps/libgit2/deps/reftable/LICENSE" "$stage/licenses/reftable.txt"
    cp "$deps/libgit2/deps/pcre2/LICENCE.md" "$stage/licenses/PCRE2.md"
    (
        cd "$stage"
        chmod 644 README.md licenses/*
        chmod 755 xiaok.exe
        touch -t 202612312359.00 xiaok.exe README.md licenses/*
        zip -X -q -9 "$temp/$file" xiaok.exe README.md licenses/*
        unzip -tq "$temp/$file"
        unzip -p "$temp/$file" xiaok.exe | cmp - xiaok.exe
    )
done
mac=$base-macos-arm64
common "$temp/$mac"
cp bin/macos-arm64/xiaok native9/toolchains.sh "$temp/$mac/"
chmod 755 "$temp/$mac/"{xiaok,toolchains.sh}
src=$base-source
folder=$temp/$src
mkdir -p "$folder"/{native9/src,native10/{common,windows,tests}}
cp "$license" "$folder/LICENSE"
cp native10/BUILD.md "$folder/README.md"
cp native9/src/*.{blood,ffi,h,c} native9/src/Vault9.swift "$folder/native9/src/"
cp native9/{bootstrap,toolchains}.sh "$folder/native9/"
cp native10/{build,deps,package}.sh native10/wasi-kit.py native10/{BUILD,QUICKSTART,WASI}.md "$folder/native10/"
cp -R native10/parts "$folder/native10/"
cp native10/common/*.{blood,c} "$folder/native10/common/"
cp native10/windows/*.{c,h} "$folder/native10/windows/"
cp native10/tests/{console.c,test_*.py,git_fixture.py,approval_display.py,check_approval_display.py} "$folder/native10/tests/"
for name in "$mac" "$src";do
    tar --uid 0 --gid 0 --uname root --gname wheel -czf "$temp/$name.tar.gz" -C "$temp" "$name"
    mkdir -p "$temp/verify"
    tar -xzf "$temp/$name.tar.gz" -C "$temp/verify"
done
entry="$temp/verify/$mac/xiaok"
cmp bin/macos-arm64/xiaok "$entry"
(
    cd "$temp/project"
    app(){ env -i HOME="$temp/home" PATH="$temp/empty" "$entry" "$@"; }
    [[ $(app --version) = "2.1.0" ]]
    [[ $(app plugin list) = '[]' ]]
    [[ $(app daemon status) = '{"running":false,"pid":0}' ]]
    app --help | grep -q '/compact'
    [[ -z $(ls -A "$temp/home") ]]
)
for item in "$temp"/"$base"-*.{zip,tar.gz};do
    name=${item##*/}
    [[ -f $item && ! -L bin/$name && ! -d bin/$name ]]
    mv "$item" "bin/$name"
    (cd bin && shasum -a 256 "$name" && stat -f '%z bytes %N' "$name")
done
