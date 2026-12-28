#!/bin/sh
# Tests real containers: installs the old image, adds entries, pulls the plug, and updates to the new image.
# Usage: container.sh NEW_IMAGE [OLD_IMAGE]
set -eu
new=$1
old=${2:-$1}
name=eddy-test-$$
dir=$(mktemp -d)
chmod 755 "$dir"
trap 'docker rm -f $name >/dev/null 2>&1 || true; docker run --rm -v "$dir:/data" --entrypoint sh "$new" -c "rm -rf /data/*" || true; rm -rf "$dir"' EXIT

run() {
  docker run -d --name "$name" -p 127.0.0.1::8080 -v "$dir:/data" --read-only --security-opt no-new-privileges:true \
    --cap-drop ALL --cap-add CHOWN --cap-add DAC_OVERRIDE --cap-add SETUID --cap-add SETGID --memory 256m "$1" >/dev/null
  url=http://$(docker port "$name" 8080/tcp | head -n 1)/api
  i=0
  until curl -fsS "$url/status" 2>/dev/null; do
    i=$((i + 1))
    [ $i -lt 60 ] || { docker logs "$name"; exit 1; }
    sleep 0.5
  done
  echo
}
post() { curl -fsS -H "authorization: Bearer ${token:-}" -d "$2" "$url/$1"; }
fetch_all() { post sync '{"cursor":0,"entries":[]}' | sed 's/.*"entries"://; s/,"waiting".*//'; }

echo "Installing $old"
run "$old"
code=$(sed -n 's/.*: //p' "$dir/setup-code.txt")
token=$(post join "{\"name\":\"Test\",\"code\":\"$code\"}" | sed 's/.*"token":"\([^"]*\)".*/\1/')
for n in 1 2 3 4 5; do
  post sync "{\"entries\":[{\"id\":\"entry-00$n\",\"type\":\"seizure\",\"at\":$n,\"updatedAt\":$n,\"values\":{\"note\":\"Nr. $n\"}}]}" >/dev/null
done
before=$(fetch_all)
echo "$before" | grep -q 'Nr. 5'

echo "Pulling the plug and starting $new"
docker kill "$name" >/dev/null
docker rm "$name" >/dev/null
run "$new"
[ "$(fetch_all)" = "$before" ] || { echo "Entries differ after the update"; exit 1; }

echo "Stopping cleanly and starting again"
docker stop -t 10 "$name" >/dev/null
[ "$(docker inspect -f '{{.State.ExitCode}}' "$name")" = 0 ] || { echo "Did not stop cleanly"; exit 1; }
docker rm "$name" >/dev/null
run "$new"
[ "$(fetch_all)" = "$before" ] || { echo "Entries differ after a restart"; exit 1; }
post backup '{}' | grep -q manual
echo "All entries are still there"
