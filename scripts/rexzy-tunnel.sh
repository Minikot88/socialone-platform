#!/usr/bin/env bash
set -euo pipefail

readonly rexzy_target='socialone-egress@139.162.26.11'
readonly rexzy_socket="$HOME/.ssh/socialone-rexzy.sock"
readonly rexzy_key="$HOME/.ssh/socialone_linode"
readonly rexzy_proxy='socks5h://127.0.0.1:1080'
readonly rexzy_expected_ip='139.162.26.11'

usage() {
  printf 'Usage (Mac Terminal): %s {start|stop|status|reconnect|verify}\n' "$0" >&2
}

is_master_running() {
  ssh -S "$rexzy_socket" -O check "$rexzy_target" >/dev/null 2>&1
}

port_listeners() {
  lsof -nP -iTCP:1080 -sTCP:LISTEN 2>/dev/null | awk 'NR > 1 { print $9 }'
}

verify_proxy() {
  if ! is_master_running; then
    printf 'Tunnel control socket is not running.\n' >&2
    return 1
  fi
  local listeners
  listeners="$(port_listeners)"
  if [[ -z "$listeners" ]] || ! awk 'BEGIN { ok = 1 } !/^127\.0\.0\.1:1080$/ { ok = 0 } END { exit !ok }' <<<"$listeners"; then
    printf 'SOCKS listener is missing or not bound only to 127.0.0.1:1080.\n' >&2
    return 1
  fi
  local ipify_ip rexzy_ip
  ipify_ip="$(curl --noproxy '' --proxy "$rexzy_proxy" -fsS --max-time 30 https://api.ipify.org)" || {
    printf 'SOCKS proxy health check failed.\n' >&2
    return 1
  }
  rexzy_ip="$(curl --noproxy '' --proxy "$rexzy_proxy" -fsS --max-time 90 https://rexzy.app/cdn-cgi/trace | awk -F= '$1 == "ip" { print $2; exit }')" || {
    printf 'Rexzy egress verification failed.\n' >&2
    return 1
  }
  if [[ "$ipify_ip" != "$rexzy_expected_ip" || "$rexzy_ip" != "$rexzy_expected_ip" ]]; then
    printf 'Unexpected egress IP; expected %s.\n' "$rexzy_expected_ip" >&2
    return 1
  fi
  printf 'Tunnel: running; listener: 127.0.0.1:1080; Rexzy egress: verified (%s).\n' "$rexzy_ip"
}

start_tunnel() {
  if is_master_running; then
    verify_proxy
    return
  fi
  local listeners
  listeners="$(port_listeners)"
  if [[ -n "$listeners" ]]; then
    printf 'Port 1080 is already in use; refusing to start another listener.\n' >&2
    return 1
  fi
  ssh -f -N -M -S "$rexzy_socket" -D 127.0.0.1:1080 \
    -i "$rexzy_key" -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes \
    -o ExitOnForwardFailure=yes -o ServerAliveInterval=30 -o ServerAliveCountMax=3 \
    -o UseKeychain=yes -o AddKeysToAgent=yes \
    -o PreferredAuthentications=publickey -o PasswordAuthentication=no \
    -o KbdInteractiveAuthentication=no -o BatchMode=no "$rexzy_target"
  verify_proxy
}

stop_tunnel() {
  if ! is_master_running; then
    printf 'Tunnel: already stopped.\n'
    return 0
  fi
  ssh -S "$rexzy_socket" -O exit "$rexzy_target" >/dev/null
  printf 'Tunnel: stopped.\n'
}

case "${1:-}" in
  start) start_tunnel ;;
  stop) stop_tunnel ;;
  status|verify) verify_proxy ;;
  reconnect) stop_tunnel; start_tunnel ;;
  *) usage; exit 2 ;;
esac
