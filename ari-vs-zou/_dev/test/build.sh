#!/bin/bash
# build a local test copy with offline three.js and an eval hook
cd /home/claude/work74/test && rm -rf srv && cp -r ../game srv && cp -r node_modules srv/nm && python3 - <<'PY'
p='srv/index.html';s=open(p).read()
s=s.replace('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','nm/three/build/three.min.js').replace('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js','nm/three/examples/js/loaders/GLTFLoader.js').replace('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/utils/SkeletonUtils.js','nm/three/examples/js/utils/SkeletonUtils.js')
a="resetGame();laySb();applyGrade();"
assert s.count(a)==1
s=s.replace(a,"window.__d={ev:x=>eval(x)};"+a)
open(p,'w').write(s)
PY
cp /home/claude/work74/test/inst.js /home/claude/work74/test/srv/inst.js
