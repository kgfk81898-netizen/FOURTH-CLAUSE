import bpy
import math
import os
from mathutils import Vector

# FOURTH CLAUSE — Cole Mercer first-pass proportion blockout.
# This is intentionally a greybox mannequin, not a finished character.
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

def material(name, color, roughness=0.72):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1.0)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    return mat

skin = material("Cole_Blockout_Skin", (0.34, 0.22, 0.16))
jacket = material("Cole_Dark_Field_Jacket", (0.075, 0.09, 0.105))
shirt = material("Cole_Shirt", (0.16, 0.17, 0.18))
pants = material("Cole_Trousers", (0.055, 0.065, 0.075))
boots = material("Cole_Boots", (0.025, 0.028, 0.03))
hair = material("Cole_Hair", (0.045, 0.035, 0.028))

def uv(name, loc, scale, mat, segments=20, rings=12):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, location=loc)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    return obj

def capsule(name, a, b, radius, mat, radius2=None):
    a, b = Vector(a), Vector(b)
    direction = b - a
    mid = (a + b) / 2
    bpy.ops.mesh.primitive_cone_add(
        vertices=16, radius1=radius, radius2=radius if radius2 is None else radius2,
        depth=direction.length, location=mid
    )
    obj = bpy.context.object
    obj.name = name
    obj.rotation_mode = 'QUATERNION'
    obj.rotation_quaternion = direction.to_track_quat('Z', 'Y')
    obj.data.materials.append(mat)
    bevel = obj.modifiers.new("Soft_Blockout_Edges", 'BEVEL')
    bevel.width = 0.045
    bevel.segments = 2
    obj.modifiers.new("Weighted_Normals", 'WEIGHTED_NORMAL')
    return obj

# Neutral A-pose, facing -Y, total height approximately 1.82 m.
# Head and neck
uv("Cole_Head_Blockout", (0, 0, 1.69), (0.115, 0.105, 0.145), skin)
uv("Cole_Hair_Blockout", (0, 0.005, 1.79), (0.12, 0.11, 0.075), hair)
capsule("Cole_Neck", (0, 0, 1.48), (0, 0, 1.56), 0.055, skin)

# Torso and pelvis
uv("Cole_Torso_Shirt", (0, 0, 1.25), (0.205, 0.115, 0.27), shirt)
uv("Cole_Field_Jacket", (0, 0, 1.29), (0.225, 0.132, 0.245), jacket)
uv("Cole_Pelvis", (0, 0, 0.98), (0.17, 0.11, 0.13), pants)

# Arms: relaxed A-pose, slight bend at elbows.
for side, s in (("L", -1), ("R", 1)):
    shoulder = (s * 0.205, 0, 1.43)
    elbow = (s * 0.39, 0, 1.22)
    wrist = (s * 0.48, -0.005, 1.04)
    capsule(f"Cole_{side}_UpperArm", shoulder, elbow, 0.075, jacket, 0.06)
    uv(f"Cole_{side}_Elbow", elbow, (0.06, 0.06, 0.06), jacket)
    capsule(f"Cole_{side}_Forearm", elbow, wrist, 0.055, jacket, 0.04)
    uv(f"Cole_{side}_Hand", (s * 0.49, -0.005, 0.99), (0.052, 0.035, 0.075), skin)

# Legs and boots.
for side, s in (("L", -1), ("R", 1)):
    hip = (s * 0.095, 0, 0.91)
    knee = (s * 0.105, 0, 0.51)
    ankle = (s * 0.105, 0, 0.12)
    capsule(f"Cole_{side}_Thigh", hip, knee, 0.095, pants, 0.075)
    uv(f"Cole_{side}_Knee", knee, (0.078, 0.08, 0.075), pants)
    capsule(f"Cole_{side}_Shin", knee, ankle, 0.065, pants, 0.045)
    uv(f"Cole_{side}_Boot", (s * 0.105, -0.065, 0.065), (0.075, 0.14, 0.065), boots)

# Simple jacket details: front placket and shoulders.
capsule("Cole_Jacket_Zip", (0, -0.132, 1.08), (0, -0.132, 1.48), 0.012, shirt)
uv("Cole_Left_Chest_Pocket", (-0.105, -0.128, 1.34), (0.055, 0.012, 0.055), jacket)
uv("Cole_Right_Chest_Pocket", (0.105, -0.128, 1.34), (0.055, 0.012, 0.055), jacket)

# Origin at ground, neutral pose, no rig/animation yet.
bpy.ops.object.select_all(action='SELECT')
bpy.context.view_layer.objects.active = bpy.context.selected_objects[0]
for obj in bpy.context.selected_objects:
    obj.select_set(True)
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

out = os.environ.get("OUTPUT_GLB", "ColeMercer_Blockout.glb")
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=True)
print(f"EXPORTED {out}")
