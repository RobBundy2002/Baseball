# State League player assets

Open the two Blender files in Blender 4.5. State-League-Athletes contains the two base meshes, armatures and deform weights. State-League-Jersey contains the outer garment, sleeve pattern and UV seams. The game assembles the face, cap, articulated hands, shoes and equipment at runtime. The editable files contain no player identity data.

## Rebuild

Run the following from the repository root in Python with Blender 4.5's bpy module. The scripts regenerate the Blender projects and the runtime geometry. Save manual Blender edits separately before running them.

```sh
python scripts/build-athlete.py -- /path/to/inputs art/State-League-Athletes.blend
python scripts/build-kit.py -- art/State-League-Jersey.blend
```

Use the [MakeHuman data revision](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482) documented in `scripts/athlete-rig.py`. Place the CC0 base mesh, default skeleton, weights and four target files together by basename in the inputs directory.

## Motion

The motion data used in this project was obtained from [the CMU Graphics Lab Motion Capture Database](http://mocap.cs.cmu.edu/). The database was created with funding from NSF EIA-0196217. The [BVH conversion](https://github.com/adventuring/mocap/tree/master/CMU) supplies the source poses used by `scripts/battery-reference.py` and `scripts/running_reference.py`. The game uses normalized movement curves with independent contact, recovery, joint and foot placement controls.

## Inspection

Start the dev server with `npm run dev`. Open `/Baseball/dev/pitcher.html?team=OR&slot=0&view=finish` on the local server. Drag to rotate, scroll to zoom and double click to reset the zoom. Switch between the stance, swing, windup and movement views. The Contact and Finish buttons stop the swing at the two key poses. Run `npm test` to check the skeleton, contact, grip, clearance, replay and roster behavior.

## Motion lab

In the local studio, choose Motion lab or open `/Baseball/dev/pitcher.html?team=OR&slot=0&view=lab`. The three fit views share a neutral pose. The FBX controls play in-place captures without equipment and blend over 240 ms. The Field controls preview the game throw solvers. Use Swing and Windup in the lower bar to inspect equipment, aiming and contact in the game poses.

To rebuild the directions, place CMU 07_01, 09_01, 124_01, 124_07 and 124_08 in a local directory as slb-walk.bvh, slb-run.bvh, slb-pitch.bvh, slb-swing.bvh and slb-bunt.bvh respectively. With Blender 4.5 bpy and dependencies installed, run

```sh
python scripts/export-captures.py -- /path/to/bvh /path/to/local-fbx
node scripts/fit-fbx.mjs /path/to/local-fbx
```

Only normalized direction curves go into the game. The offline importer expects the CMU joint names and take timing used by these scripts. Keep original captures, private likenesses and fitting data outside the project. Add `&fit=original` to the local studio URL to bypass optional garment measurements.
