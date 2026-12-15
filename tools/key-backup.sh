#!/bin/bash
# Password-protected copy of the update signing key.
#   ./build.sh backup-key [FILE]    asks for a password, writes FILE (default: Documents) and tests it
#   ./build.sh restore-key FILE     asks for the password and puts the key in this Mac's Keychain
# Without this key no Mac accepts an update, so keep FILE in two safe places, and the password somewhere else.
set -euo pipefail
cd "$(dirname "$0")/.."
PUB=$(tr -d ' \n' < keys/update-public-key.txt)
T=dist/.tools; mkdir -p "$T"; [ "$T/sign" -nt tools/sign.swift ] || swiftc -O tools/sign.swift -o "$T/sign"
ask() { local v; read -rsp "$1" v </dev/tty; echo >/dev/tty; printf '%s' "$v"; }
enc() { SC_PW="$1" /usr/bin/openssl enc -aes-256-cbc -pbkdf2 -iter 600000 -salt -a -pass env:SC_PW; }
dec() { SC_PW="$1" /usr/bin/openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -a -pass env:SC_PW -in "$2" 2>/dev/null; }
case "${1:-}" in
  backup)
    F=${2:-"$HOME/Documents/StoryCraft release key backup.txt"}
    D=$(cd "$(dirname "$F")" && pwd -P)
    case "$D/" in "$(pwd -P)"/*) echo "Choose a place outside the project folder: the project is public."; exit 1 ;; esac
    [ ! -e "$F" ] || { echo "$F already exists. Move it away first, or give another file name."; exit 1; }
    P=$(ask "New password for the backup (12 or more characters): "); [ ${#P} -ge 12 ] || { echo "Use 12 or more characters."; exit 1; }
    [ "$P" = "$(ask "The same password again: ")" ] || { echo "The passwords are not the same. Nothing was saved."; exit 1; }
    umask 077
    /usr/bin/security find-generic-password -s "StoryCraft Creatives release key" -a release -w | enc "$P" > "$F"
    dec "$P" "$F" | "$T/sign" import "$PUB" check >/dev/null || { rm -f "$F"; echo "The backup could not be read back, so it was removed."; exit 1; }
    echo "Saved and tested: $F"
    echo "Keep it in two safe places (for example Google Drive and a USB stick), and the password somewhere else."
    ;;
  restore)
    [ -f "${2:-}" ] || { echo "usage: ./build.sh restore-key FILE"; exit 1; }
    P=$(ask "Password of the backup: "); dec "$P" "$2" | "$T/sign" import "$PUB"
    ;;
  *) echo "usage: key-backup.sh backup|restore [FILE]"; exit 1 ;;
esac
