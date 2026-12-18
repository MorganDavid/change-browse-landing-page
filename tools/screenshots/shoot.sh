#!/bin/sh
# Usage: shoot.sh <setup-name> [wait-seconds] — launches, sizes 1440x900, fronts, captures, quits.
S=${SHOTS_DIR:?set SHOTS_DIR to the work folder (see README)}
B=${CHANGE_BROWSE_REPO:?set CHANGE_BROWSE_REPO}/target/debug/change-browse.app/Contents/MacOS/change-browse
n=$1; w=${2:-12}
$B --config $S/setup-$n > $S/$n.log 2>&1 &
pid=$!
sleep 4
osascript -e "tell application \"System Events\" to tell (first process whose unix id is $pid)
  set frontmost to true
  set position of window 1 to {36, 50}
  set size of window 1 to {1200, 750}
end tell" 2>&1
sleep $w
osascript -e "tell application \"System Events\" to set frontmost of (first process whose unix id is $pid) to true" >/dev/null 2>&1
sleep 1
id=$($S/winid $pid | awk '{print $1}' | head -1)
$S/winid $pid
screencapture -x -o -l$id $S/$n.png
kill $pid
