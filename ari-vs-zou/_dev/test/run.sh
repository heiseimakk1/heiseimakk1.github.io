#!/bin/bash
# usage: run.sh script.js args...   (starts the local server, runs the script, stops the server)
cd /home/claude/work74/test/srv && (python3 -m http.server 8766 >/dev/null 2>&1 &) ; sleep 1; cd .. ; "$@"; pkill -f "http.server 8766"
