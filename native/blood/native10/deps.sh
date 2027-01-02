#!/bin/bash
# Cross-build prerequisites only. All archives are verified before extraction.
# To build without a network, supply a directory of the three pinned archives.
set -euo pipefail
umask 077
cd -P "$(dirname "$0")/.."
[[ $(uname -s)-$(uname -m) = Darwin-arm64 && $# -le 1 ]]
dir=${XK10_DEPS:-$PWD/bin/toolchains/win10}
[[ $dir = /* && ! -e $dir && ! -L $dir ]] || { echo '构建目录已存在，请指定新的空路径。' >&2; exit 2; }
mkdir -p "$(dirname "$dir")"
mkdir "$dir"
offline=${1:-}
[[ -z $offline || ( $offline = /* && -d $offline ) ]]
export PATH=/usr/bin:/bin:/opt/homebrew/bin:/usr/local/bin
cd -P "$dir"
[[ $PWD = "$dir" ]]
receive(){
    local name=$1 ext=$2 digest=$3 url=$4 file=$1.tar.$2
    if [[ -n $offline ]];then cp "$offline/$file" "$file"
    else
        /usr/bin/curl -q -fsSL --max-time 400 --max-filesize 160000000 --proto '=https' --proto-redir '=https' "$url" -o "$file"
    fi
    [[ $(shasum -a 256 <"$file"|awk '{print $1}') = "$digest" ]] || { echo "校验失败 $file" >&2;exit 2; }
    mkdir "$name"
    /usr/bin/tar xf "$file" --no-same-owner --strip-components 1 -C "$name"
    shasum -a 256 "$file"
}
receive llvm xz b4351e7d29b9b0a706802a29e9006b0c617e06608d8d781d521d463c783bf46c \
  https://github.com/mstorsjo/llvm-mingw/releases/download/20261215/llvm-mingw-20261215-ucrt-macos-universal.tar.xz
receive curl xz fc2186817a3966cc99567da5d7284bcd5ed0538d654a634f666ebeeeebe4b174 \
  https://curl.se/download/curl-8.24.0.tar.xz
receive libgit2 gz 8abf4c52a1494031a50ba2e9627027dee21a0c8b146b83b4c913eec21d9782f5 \
  https://codeload.github.com/libgit2/libgit2/tar.gz/refs/tags/v2.0.0
export PATH="$dir/llvm/bin:$PATH"
cmake --version |head -1
ninja --version
llvm-readobj --version |head -2
disable=()
for item in DICT FILE FTP GOPHER IMAP LDAP LDAPS MQTT POP3 RTSP SMB SMTP TELNET TFTP WEBSOCKETS IPFS HSTS ALTSVC COOKIES DIGEST_AUTH NEGOTIATE_AUTH AWS NTLM; do
    disable+=("-DCURL_DISABLE_$item=ON")
done
for cpu in aarch64 x86_64;do
    base=$cpu-w64-mingw32
    args=(-G Ninja -DCMAKE_SYSTEM_NAME=Windows -DCMAKE_SYSTEM_PROCESSOR="$cpu" -DCMAKE_C_COMPILER="$base-clang"
          -DCMAKE_RC_COMPILER="$base-windres" -DCMAKE_AR="$dir/llvm/bin/llvm-ar" -DCMAKE_RANLIB="$dir/llvm/bin/llvm-ranlib"
          -DCMAKE_BUILD_TYPE=MinSizeRel "-DCMAKE_C_FLAGS=-ffunction-sections -fdata-sections" -DBUILD_SHARED_LIBS=OFF -DBUILD_EXAMPLES=OFF)
    cmake -S curl -B "static-$cpu" "${args[@]}" -DBUILD_STATIC_LIBS=ON -DBUILD_CURL_EXE=OFF -DBUILD_TESTING=OFF \
      -DBUILD_LIBCURL_DOCS=OFF -DBUILD_MISC_DOCS=OFF -DENABLE_MANUAL=OFF -DCURL_USE_SCHANNEL=ON -DCURL_USE_OPENSSL=OFF \
      -DCURL_USE_LIBPSL=OFF -DCURL_USE_LIBSSH2=OFF -DUSE_LIBIDN2=OFF -DUSE_NGHTTP2=OFF -DCURL_ZLIB=OFF \
      -DCURL_BROTLI=OFF -DCURL_ZSTD=OFF -DCURL_CA_BUNDLE=none -DCURL_CA_PATH=none "${disable[@]}" >"static-$cpu-config.log" 2>&1
    grep 'Protocols: http https$' "static-$cpu-config.log"
    cmake --build "static-$cpu" --parallel 6 >"static-$cpu-build.log" 2>&1
    cmake -S libgit2 -B "git-$cpu" "${args[@]}" -DBUILD_TESTS=OFF -DBUILD_CLI=OFF -DUSE_HTTP=OFF \
      -DUSE_HTTPS=OFF -DUSE_SSH=OFF -DUSE_AUTH_NTLM=OFF -DUSE_AUTH_NEGOTIATE=OFF -DUSE_SHA1=ON -DUSE_SHA256=ON \
      -DUSE_REGEX=builtin -DUSE_COMPRESSION=builtin >"git-$cpu-config.log" 2>&1
    cmake --build "git-$cpu" --parallel 6 >"git-$cpu-build.log" 2>&1
    shasum -a 256 "static-$cpu/lib/libcurl.a" "git-$cpu/libgit2.a"
done
