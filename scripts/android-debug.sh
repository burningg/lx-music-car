#!/usr/bin/env bash
# Fixed Android emulator debug workflow for lx-music-car.
#
# Usage: scripts/android-debug.sh [command]
#   up (default)  start emulator -> Metro -> build+install debug APK -> adb reverse -> launch
#   emulator      start the emulator and wait for boot
#   metro         start Metro in the background (no-op if already running)
#   install       build and install the debug APK (gradle installDebug)
#   reverse       forward device port 8081 to the host Metro
#   launch        (re)start the app
#   reload        reload the JS bundle (RR key events)
#   menu          open the React Native dev menu
#   logs          follow logcat for the app process (plus ReactNativeJS)
#   logs-all      follow only ReactNativeJS / crash logs
#   clear         clear app data (resets playlists and settings)
#   stop          stop Metro (emulator is left running)
#   kill-emu      shut down the emulator
#   status        show emulator, Metro and app state
#
# Overrides (env): AVD, PORT, ANDROID_HOME, JAVA_HOME

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
AVD="${AVD:-Small_Desktop}"
PORT="${PORT:-8081}"
PKG="cn.toside.music.car"
ACTIVITY="$PKG/.MainActivity"

export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
if [[ -z "${JAVA_HOME:-}" && -d /opt/homebrew/opt/openjdk@17 ]]; then
  export JAVA_HOME=/opt/homebrew/opt/openjdk@17
  export PATH="$JAVA_HOME/bin:$PATH"
fi

STATE_DIR="${TMPDIR:-/tmp}/lx-music-car-debug"
mkdir -p "$STATE_DIR"
METRO_PID="$STATE_DIR/metro.pid"
METRO_LOG="$STATE_DIR/metro.log"
EMU_LOG="$STATE_DIR/emulator.log"

log() { printf '\033[1;34m[debug]\033[0m %s\n' "$*"; }
die() { printf '\033[1;31m[debug] %s\033[0m\n' "$*" >&2; exit 1; }

need() { command -v "$1" >/dev/null 2>&1 || die "missing command: $1"; }

# First running emulator serial, e.g. emulator-5554
emu_serial() { adb devices | awk '/^emulator-[0-9]+[[:space:]]+device/ {print $1; exit}'; }

adb_e() {
  local s; s="$(emu_serial)"
  [[ -n "$s" ]] || die "no running emulator; run: $0 emulator"
  adb -s "$s" "$@"
}

metro_up() { lsof -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; }

cmd_emulator() {
  need emulator; need adb
  if [[ -n "$(emu_serial)" ]]; then
    log "emulator already running: $(emu_serial)"
  else
    emulator -list-avds | grep -qx "$AVD" || die "AVD '$AVD' not found. Available: $(emulator -list-avds | tr '\n' ' ')"
    log "starting emulator: $AVD (log: $EMU_LOG)"
    nohup emulator -avd "$AVD" -netdelay none -netspeed full >"$EMU_LOG" 2>&1 &
    disown || true
    log "waiting for device..."
    local i=0
    until [[ -n "$(emu_serial)" ]]; do
      sleep 2; i=$((i + 1)); [[ $i -lt 90 ]] || die "emulator did not appear; see $EMU_LOG"
    done
  fi
  log "waiting for boot to complete..."
  local n=0
  until [[ "$(adb_e shell getprop sys.boot_completed 2>/dev/null | tr -d '\r' || true)" == "1" ]]; do
    [[ -n "$(emu_serial)" ]] || die "emulator went away during boot; see $EMU_LOG"
    sleep 2; n=$((n + 1)); [[ $n -lt 120 ]] || die "boot timeout; see $EMU_LOG"
  done
  # Snapshot restore can leave the screen asleep (black window); wake it and keep it on while USB/emulator is attached.
  adb_e shell 'input keyevent KEYCODE_WAKEUP; wm dismiss-keyguard; svc power stayon true' >/dev/null 2>&1 || true
  log "emulator ready: $(emu_serial)"
}

cmd_metro() {
  if metro_up; then
    log "Metro already listening on :$PORT"
    return
  fi
  log "starting Metro on :$PORT (log: $METRO_LOG)"
  (cd "$ROOT" && nohup npx react-native start --port "$PORT" </dev/null >"$METRO_LOG" 2>&1 & echo $! >"$METRO_PID")
  local i=0
  until metro_up; do
    sleep 1; i=$((i + 1)); [[ $i -lt 60 ]] || die "Metro did not start; see $METRO_LOG"
  done
  log "Metro ready"
}

cmd_install() {
  log "building and installing debug APK (arm64 only)"
  (cd "$ROOT/android" && ./gradlew installDebug -PreactNativeArchitectures=arm64-v8a </dev/null)
}

cmd_reverse() { adb_e reverse "tcp:$PORT" "tcp:$PORT" >/dev/null; log "adb reverse tcp:$PORT ok"; }

cmd_launch() {
  adb_e shell am force-stop "$PKG" || true
  adb_e shell am start -n "$ACTIVITY" >/dev/null
  log "launched $ACTIVITY"
}

cmd_reload() { adb_e shell input text "RR"; log "sent reload (RR)"; }
cmd_menu() { adb_e shell input keyevent 82; }

cmd_logs() {
  local pid
  pid="$(adb_e shell pidof -s "$PKG" 2>/dev/null | tr -d '\r' || true)"
  if [[ -n "$pid" ]]; then
    log "following logcat for pid $pid (Ctrl-C to stop)"
    adb_e logcat --pid="$pid" -v time
  else
    log "app not running; showing ReactNativeJS + crashes"
    cmd_logs_all
  fi
}

cmd_logs_all() {
  adb_e logcat -v time ReactNativeJS:V ReactNative:V AndroidRuntime:E DEBUG:F '*:S'
}

cmd_clear() { adb_e shell pm clear "$PKG"; }

cmd_stop() {
  if [[ -f "$METRO_PID" ]] && kill -0 "$(cat "$METRO_PID")" 2>/dev/null; then
    kill "$(cat "$METRO_PID")" || true
    rm -f "$METRO_PID"
  fi
  # Metro is spawned through npx; make sure nothing is left on the port.
  local p; p="$(lsof -tiTCP:"$PORT" -sTCP:LISTEN 2>/dev/null || true)"
  [[ -z "$p" ]] || kill $p || true
  log "Metro stopped"
}

cmd_kill_emu() { adb_e emu kill || true; }

cmd_status() {
  echo "AVD:      $AVD"
  echo "Emulator: $(emu_serial || true)"
  if metro_up; then echo "Metro:    listening on :$PORT"; else echo "Metro:    not running"; fi
  if [[ -n "$(emu_serial)" ]]; then
    echo "App pid:  $(adb_e shell pidof -s "$PKG" 2>/dev/null | tr -d '\r' || true)"
  fi
  echo "Logs:     $STATE_DIR"
}

cmd_up() {
  need node; need npx
  [[ -d "$ROOT/node_modules" ]] || die "node_modules missing; run: npm install"
  cmd_emulator
  cmd_metro
  cmd_reverse
  cmd_install
  cmd_launch
  log "done. Next: '$0 logs' | '$0 reload' | '$0 menu'"
}

case "${1:-up}" in
  up) cmd_up ;;
  emulator) cmd_emulator ;;
  metro) cmd_metro ;;
  install) cmd_install ;;
  reverse) cmd_reverse ;;
  launch) cmd_launch ;;
  reload) cmd_reload ;;
  menu) cmd_menu ;;
  logs) cmd_logs ;;
  logs-all) cmd_logs_all ;;
  clear) cmd_clear ;;
  stop) cmd_stop ;;
  kill-emu) cmd_kill_emu ;;
  status) cmd_status ;;
  -h|--help|help) sed -n '2,21p' "${BASH_SOURCE[0]}" ;;
  *) die "unknown command: $1 (try: $0 help)" ;;
esac
