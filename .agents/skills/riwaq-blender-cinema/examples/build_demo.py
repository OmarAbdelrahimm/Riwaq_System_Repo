"""Original procedural technical demo, not a character or a premium episode.
Runs in Blender 4.2: one editable blend per shot + contact frames.
"""
import bpy, json, math, os, sys
from pathlib import Path
from mathutils import Vector
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent/'tools'))
from validate import validate
spec=validate(os.environ.get('SHOT_SPEC',str(here/'shots.json')))
out=Path(os.environ.get('OUT_DIR','/tmp/riwaq-blender-demo')).resolve(); out.mkdir(parents=True,exist_ok=True)
mode=os.environ.get('RENDER_MODE','stills')
if mode not in ('none','stills','all'): raise ValueError('RENDER_MODE must be none, stills, or all')

def mat(name,col,rough=.65,metallic=0):
    m=bpy.data.materials.new(name);m.diffuse_color=(*col,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*col,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metallic;return m

def cube(name,loc,scale,material):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=scale;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(material);mod=o.modifiers.new('Edge highlights','BEVEL');mod.width=.045;mod.segments=3;o.modifiers.new('Normals','WEIGHTED_NORMAL');return o

def light(name,loc,target,power,size,color):
    d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color;o=bpy.data.objects.new(name,d);bpy.context.scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()

def build(shot):
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=int(os.environ.get('SAMPLES','8'));s.cycles.use_denoising=True;s.render.resolution_x=spec['width'];s.render.resolution_y=spec['height'];s.render.resolution_percentage=100;s.render.fps=spec['fps'];s.frame_start=1;s.frame_end=shot['duration'];s.view_settings.view_transform='AgX';s.render.image_settings.file_format='PNG'
    s.world=bpy.data.worlds.new('World');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.19,.23,.31,1);s.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.28
    ground=mat('Stone',(.24,.20,.16));base=mat('Plinth',(.33,.24,.15));gold=mat('Hero brass',(.65,.32,.08),.27,.65);dark=mat('Backdrop',(.065,.1,.14))
    cube('Floor',(0,0,-.15),(14,14,.3),ground);cube('Backdrop',(0,3,2.2),(14,.25,5),dark);cube('Plinth',(0,0,.4),(1.8,1.8,.8),base)
    for x in [-3,3]:cube('Column',(x,2,1.5),(.55,.55,3),base)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=20,radius=.60,location=(0,0,1.5));orb=bpy.context.object;orb.name='Hero';orb.data.materials.append(gold);bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_torus_add(major_radius=.85,minor_radius=.055,location=(0,0,1.5),rotation=(math.pi/2,0,0));ring=bpy.context.object;ring.name='Ring';ring.data.materials.append(gold);bpy.ops.object.shade_smooth()
    for f,angle in [(1,-.18),(shot['duration'],.20)]:ring.rotation_euler=(math.pi/2,angle,0);ring.keyframe_insert(data_path='rotation_euler',frame=f)
    light('Key',(-3,-4,6),(0,0,1),650,4,(1,.74,.45));light('Fill',(4,-3,3),(0,0,1),300,3,(.55,.73,1));light('Rim',(0,2.5,4),(0,0,1.5),450,2,(1,.52,.2))
    cd=bpy.data.cameras.new('Camera');cam=bpy.data.objects.new('Camera',cd);s.collection.objects.link(cam);s.camera=cam;cd.lens=shot['lens_mm'];cd.dof.use_dof=True;cd.dof.focus_object=orb;cd.dof.aperture_fstop=5.6
    target=bpy.data.objects.new('Aim',None);s.collection.objects.link(target);target.location=shot['target'];track=cam.constraints.new('TRACK_TO');track.target=target;track.track_axis='TRACK_NEGATIVE_Z';track.up_axis='UP_Y'
    for f,pos in [(1,shot['camera_start']),(shot['duration'],shot['camera_end'])]:cam.location=pos;cam.keyframe_insert(data_path='location',frame=f)
    s.frame_set(1);bpy.ops.wm.save_as_mainfile(filepath=str(out/(shot['id']+'.blend')))
    frames=range(1,shot['duration']+1) if mode=='all' else sorted({1,(shot['duration']+1)//2,shot['duration']}) if mode=='stills' else []
    directory=out/shot['id'];directory.mkdir(exist_ok=True)
    for f in frames:
        s.frame_set(f);s.render.filepath=str(directory/f'{f:04d}.png');bpy.ops.render.render(write_still=True)
    print('DONE',shot['id'],'rendered',len(frames),'frames',flush=True)
for shot in spec['shots']:build(shot)
(out/'timeline.json').write_text(json.dumps(spec,ensure_ascii=False,indent=2),encoding='utf-8')
