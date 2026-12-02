"""Build a reusable, game-ready Daehan Hospital clock-tower landmark in Blender.
Run: blender --background --python tools/blender/yeongeon_landmarks.py
The exported model is centered on the footprint origin, faces +Y, and is 12m high.
"""
import bpy
import math
from pathlib import Path
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/"models"/"yeongeon"
OUT.mkdir(parents=True,exist_ok=True)
def clear():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for data in (bpy.data.meshes,bpy.data.curves,bpy.data.materials):
        for item in list(data):
            if item.users==0:data.remove(item)

def mat(name,color,rough=.82,metal=0):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    bs=m.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value=(*color,1)
    bs.inputs["Roughness"].default_value=rough
    bs.inputs["Metallic"].default_value=metal
    return m

def finish(name,material,bevel=0):
    o=bpy.context.object;o.name=name;o.data.materials.append(material)
    if bevel:
        mod=o.modifiers.new("Soft stone arris","BEVEL");mod.width=bevel;mod.segments=2
        o.modifiers.new("Weighted corner normals","WEIGHTED_NORMAL")
    return o

def cube(name,loc,scale,material,bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
    o=finish(name,material,bevel);o.dimensions=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return o

def cylinder(name,loc,radius,depth,material,vertices=32,rotation=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=radius,depth=depth,location=loc)
    o=finish(name,material,.012)
    if rotation:o.rotation_euler=rotation
    return o

def beam(name,a,b,radius,material,vertices=8):
    v=Vector(b)-Vector(a)
    bpy.ops.mesh.primitive_cone_add(vertices=vertices,radius1=radius,radius2=radius*.78,depth=v.length,location=(Vector(a)+Vector(b))*.5)
    o=finish(name,material,.008);o.rotation_euler=v.to_track_quat("Z","Y").to_euler();return o

def arch_frame(name,x,y,z,width,height,depth,material):
    pts=[(-width/2,0),(width/2,0),(width/2,height*.66),(width*.42,height*.82),(width*.24,height*.94),(0,height),(-width*.24,height*.94),(-width*.42,height*.82),(-width/2,height*.66)]
    n=len(pts);verts=[(x+px,yy,z+pz) for yy in (-depth/2,depth/2) for px,pz in pts]
    faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]
    faces += [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.materials.append(material);mesh.update()
    ob=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(ob);return ob

def clock_face(y,z,stone,ink,gold):
    # Front face points toward -Y. A dark inset rim, ivory dial, gold ticks and two hands.
    cylinder("Clock bezel",(0,y-.11,z),1.27,.22,stone,48,(math.pi/2,0,0))
    cylinder("Clock dial",(0,y-.245,z),1.08,.08,ink,48,(math.pi/2,0,0))
    cylinder("Ivory clock face",(0,y-.295,z),.98,.035,gold,48,(math.pi/2,0,0))
    for i in range(12):
        a=2*math.pi*i/12
        x=math.sin(a)*.82;zz=z+math.cos(a)*.82
        tick=cube("Clock hour marker",(x,y-.326,zz),(.065,.025,.16),ink,.008)
        tick.rotation_euler[1]=a
    beam("Clock minute hand",(0,y-.35,z),(0,y-.35,z+.64),.035,ink,8)
    beam("Clock hour hand",(0,y-.36,z),( -.42,y-.36,z+.10),.05,ink,8)
    cylinder("Clock pin",(0,y-.38,z),.09,.05,stone,16,(math.pi/2,0,0))

def export():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(filepath=str(OUT/"daehan-clocktower.glb"),export_format="GLB",use_selection=True,export_apply=True,export_yup=True)
    print("Exported:",OUT/"daehan-clocktower.glb")

def build():
    clear()
    brick=mat("Historic warm red brick",(.38,.19,.14))
    stone=mat("Cream limestone",(.73,.65,.52))
    pale=mat("Clock dial ivory",(.91,.86,.72))
    ink=mat("Clock hands dark bronze",(.12,.15,.16),.45,.55)
    roof=mat("Dark slate roof",(.17,.20,.22),.75)
    glass=mat("Old blue glass",(.16,.28,.32),.3,.12)
    # Tower shaft: 4.8m square, 6.4m masonry with dressed quoins.
    cube("Clock tower brick shaft",(0,0,3.15),(4.8,4.8,6.3),brick,.06)
    for side in (-1,1):
        y=side*2.43
        cube("Tower lower string course",(0,y,1.05),(5.05,.24,.22),stone,.025)
        cube("Tower upper string course",(0,y,5.85),(5.05,.26,.24),stone,.025)
        # Paired arched louver openings.
        for x in (-1.05,1.05):
            arch_frame("Limestone arched opening",x,y+side*.03,2.1,.94,2.65,.18,stone)
            arch_frame("Blue-gray louver inset",x,y+side*.15,2.22,.67,2.34,.10,glass)
            for dx in (-.22,0,.22):
                cube("Louver bar",(x+dx,y+side*.23,3.22),(.045,.035,1.9),stone)
        # Corner quoins, two vertical bands on each visible elevation.
        for x in (-2.18,2.18):
            cube("Tower corner quoin",(x,y+side*.06,3.15),(.30,.32,5.9),stone,.025)
    # Clock chamber and cornice.
    cube("Clock chamber",(0,0,7.05),(5.25,5.25,1.05),stone,.055)
    for side in (-1,1):
        y=side*2.67
        clock_face(y,7.1,stone,pale,ink)
        cube("Clock chamber cornice",(0,y,7.72),(5.7,.42,.28),stone,.035)
    # Four-sided hipped slate cap and finial.
    bpy.ops.mesh.primitive_cone_add(vertices=4,radius1=3.05,radius2=.18,depth=3.05,location=(0,0,9.7),rotation=(0,0,math.pi/4))
    finish("Four-sided slate clock roof",roof,.02)
    cube("Roof eave",(0,0,8.38),(5.85,5.85,.24),stone,.04)
    beam("Clock tower finial",(0,0,11.15),(0,0,12.0),.12,ink,8)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=.20,location=(0,0,11.2))
    finish("Finial sphere",stone)
    # Entrance arch and small stone stair on the front (-Y).
    arch_frame("Tower entry surround",0,-2.48,.08,2.0,3.0,.22,stone)
    cube("Tower oak door",(0,-2.64,1.38),(1.48,.12,2.55),brick,.025)
    for x in (-.62,.62):
        cylinder("Door stud",(x,-2.72,1.45),.055,.04,ink,12,(math.pi/2,0,0))
    for i in range(4):
        cube("Entry stair",(0,-2.95-i*.36,.08-i*.08),(2.6+i*.55,.48,.16),stone,.025)
    export()

if __name__=="__main__":build()
