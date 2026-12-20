#!/bin/sh
# Usage: shoot.sh <setup-name> [wait-seconds] [zoom-outs] — launches, sizes 1200x750, fronts,
# zooms the page out (cmd-minus, default three times, so sites show their wide layout), captures, quits.
S=${SHOTS_DIR:?set SHOTS_DIR to the work folder (see README)}
B=${CHANGE_BROWSE_REPO:?set CHANGE_BROWSE_REPO}/target/debug/Describe.app/Contents/MacOS/describe-browser
n=$1; w=${2:-12}; z=${3:-3}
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
i=0; while [ $i -lt $z ]; do
  osascript -e "tell application \"System Events\"
    set frontmost of (first process whose unix id is $pid) to true
    delay 0.3
    if unix id of (first process whose frontmost is true) is $pid then keystroke \"-\" using command down
  end tell" >/dev/null 2>&1
  i=$((i + 1)); sleep 0.5
done
sleep 2
osascript -e "tell application \"System Events\" to set frontmost of (first process whose unix id is $pid) to true" >/dev/null 2>&1
sleep 1
id=$($S/winid $pid | awk '{print $1}' | head -1)
$S/winid $pid
screencapture -x -o -l$id $S/$n.png
kill $pid
