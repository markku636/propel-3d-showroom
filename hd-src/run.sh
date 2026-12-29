#!/bin/bash
# the whole high-detail build after a change to build.mjs: mesh, texture coordinates, baked light, packing
cd /root/work/bike; cp geom.json /tmp/geom.keep; HD=1 CACHE=./cachehd node build.mjs raw-hd.glb 1 2>&1 | grep -E "Error|MB"; cp /tmp/geom.keep geom.json; python3 hd/unwrap.py | tail -1; cd hd; ./ao ${1:-4096} 28 > ao.log; cd ..; node hd/packmesh.mjs | tail -1; python3 hd/packtex.py | grep total; echo ALLDONE
