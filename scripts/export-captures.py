"""Export local CMU takes to playable FBX using Blender 4.5.
Pass the source directory (slb-*.bvh) and an output directory after --.
Source metadata and take IDs are documented in art/README.md.
"""
from pathlib import Path
import sys
import bpy

source, target = [Path(arg).resolve() for arg in sys.argv[sys.argv.index('--')+1:]]
target.mkdir(parents=True, exist_ok=True)
for label, first, last in (('walk',151,281), ('run',49,138), ('swing',266,384),
                           ('bunt',136,264), ('pitch',300,508)):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = 120
    bpy.ops.import_anim.bvh(filepath=str(source / f'slb-{label}.bvh'), global_scale=.01,
                            axis_forward='-Z', axis_up='Y', rotate_mode='QUATERNION')
    scene.frame_start, scene.frame_end = first+1, last+1
    scene.frame_set(first+1)
    actor = bpy.context.object
    actor.name = 'Capture'
    actor.animation_data.action.name = label
    bpy.ops.export_scene.fbx(filepath=str(target / f'{label}.fbx'),
        object_types={'ARMATURE'}, add_leaf_bones=False, axis_forward='-Z',axis_up='Y',
        bake_anim_use_all_actions=False, bake_anim_use_nla_strips=False,
        bake_anim_simplify_factor=0, bake_anim_step=2, apply_unit_scale=True)
