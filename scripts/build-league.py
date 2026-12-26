"""Blender 4.5. Supply the two fictional A-pose GLBs (man then woman) after --."""
import bpy,sys
from pathlib import Path

out=Path('src/data/athletes')
out.mkdir(exist_ok=True,parents=True)
inputs=sys.argv[sys.argv.index('--')+1:]
assert len(inputs)==2
for path,kind in zip(inputs,['man','woman']):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path,merge_vertices=True)
    o,=[i for i in bpy.context.scene.objects if i.type=='MESH']
    bpy.context.view_layer.objects.active=o
    o.select_set(True)
    height=o.dimensions.z
    o.name=kind
    o.data.name=kind
    mod=o.modifiers.new('Gameplay','DECIMATE')
    mod.ratio=38000/len(o.data.polygons)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    assert abs(o.dimensions.z-height)<.01
    for f in o.data.polygons:f.use_smooth=True
    print(kind,len(o.data.polygons))
    bpy.ops.export_scene.gltf(filepath=str((out/(kind+'.glb')).resolve()),export_format='GLB',
        export_image_format='JPEG',export_jpeg_quality=91,export_animations=False,export_yup=True,export_cameras=False)
