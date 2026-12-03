"""Inspect a trusted GLB with bpy, leaving its original bytes untouched.
ASSET_GLB=/path/model.glb python3 inspect_glb.py
Not a license, security, topology, or animation quality validator.
"""
import bpy, json, os
from pathlib import Path
p=Path(os.environ['ASSET_GLB']).resolve(strict=True)
if p.suffix.lower() != '.glb': raise ValueError('Expected a GLB')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(p))
bpy.context.view_layer.update()
objects=[]
for o in bpy.context.scene.objects:
    item={'name':o.name,'type':o.type,'parent':o.parent.name if o.parent else None,'rotation_mode':o.rotation_mode,
          'world_location':[round(v,5) for v in o.matrix_world.translation]}
    if o.type=='MESH':
        item.update(vertices=len(o.data.vertices),polygons=len(o.data.polygons),
                    materials=[x.name for x in o.data.materials if x],vertex_groups=len(o.vertex_groups),
                    armature_modifiers=[m.object.name for m in o.modifiers if m.type=='ARMATURE' and m.object])
    if o.type=='ARMATURE':item['bones']=[b.name for b in o.data.bones]
    objects.append(item)
result={'file':str(p),'objects':objects,'actions':[{'name':a.name,'frames':list(a.frame_range)} for a in bpy.data.actions]}
print('REPORT_JSON='+json.dumps(result,ensure_ascii=False))
