"""Blender authoring pass. See assets/crew/README.md for the CC0 input manifest."""
import base64
import gzip
import json
from pathlib import Path
import sys
import zlib

import bpy
import numpy as np


source = Path(sys.argv[sys.argv.index("--") + 1])
output = Path(__file__).resolve().parents[1] / "assets/crew/face.json"
points, texels, faces = [], [], []
for line in (source / "base.obj").read_text().splitlines():
    if line.startswith("v "):
        points.append([float(n) for n in line.split()[1:]])
    if line.startswith("vt "):
        texels.append([float(n) for n in line.split()[1:]])
    if line.startswith("g ") and line != "g body":
        break
    if line.startswith("f "):
        # The hm08 head island excludes the inside of the mouth and eye sockets.
        f = [tuple(int(n) - 1 for n in pair.split("/")) for pair in line.split()[1:]]
        if all(texels[t][0] > .64 and texels[t][1] > .145 and points[i][1] > 6 for i, t in f):
            faces.append(f)


def target(name):
    result = np.zeros_like(points)
    with gzip.open(source / (name + ".target.gz")) as file:
        for line in file:
            i, x, y, z = line.split()
            result[int(i)] = float(x), float(y), float(z)
    return result


def pack(array):
    return base64.b64encode(zlib.compress(array.tobytes(), level=9, wbits=-15)).decode()


def shape(position):
    # Align to the helmet's eye line. The exported rest pose is in millimetres.
    x, y, z = position.T
    return np.column_stack((44 - 100 * z, -12 + 92 * (y - 8.195), x * 105))


base = shape(points + target("caucasian-male-young"))
variant = shape(points + target("african-male-young"))
variant[:, 1] -= np.mean(variant[[0, 1, 7773, 7774], 1] - base[[0, 1, 7773, 7774], 1])
brow = target("eyebrows-left-down") + target("eyebrows-right-down")
slit = target("eye-left-slit") + target("eye-right-slit")
closed = target("eye-left-closure") + target("eye-right-closure")
mouth = target("mouth-compression")
# Leave a narrow eye opening even at maximum intensity.
focused = .65 * brow + .24 * slit + .27 * mouth
squint = .42 * brow + .72 * slit + .17 * closed + .41 * mouth

# Evaluate each displacement on the same Catmull-Clark cage. Blender does
# the subdivision once per authored shape, never in the browser.
refs = sorted(set(pair for face in faces for pair in face))
index = {pair: n for n, pair in enumerate(refs)}
ids = [i for i, t in refs]
mesh = bpy.data.meshes.new("Crew head")
mesh.from_pydata(base[ids].tolist(), [], [[index[pair] for pair in f] for f in faces])
mesh.update()
uvs = mesh.uv_layers.new()
for loop in mesh.loops:
    uvs.data[loop.index].uv = texels[refs[loop.vertex_index][1]]
obj = bpy.data.objects.new(mesh.name, mesh)
bpy.context.collection.objects.link(obj)
subd = obj.modifiers.new("Portrait", "SUBSURF")
subd.levels = 1
subd.uv_smooth = "NONE"
bpy.context.view_layer.update()
graph = bpy.context.evaluated_depsgraph_get()
evaluated = obj.evaluated_get(graph).data
uv = np.zeros((len(evaluated.vertices), 2))
for loop in evaluated.loops:
    uv[loop.vertex_index] = evaluated.uv_layers.active.data[loop.index].uv
triangles = np.array([t.vertices[:] for t in evaluated.loop_triangles], dtype="<u2")


def subdivide(p):
    mesh.vertices.foreach_set("co", np.ascontiguousarray(p[ids], dtype=np.float32).reshape(-1))
    mesh.update()
    graph.update()
    return np.array([v.co[:] for v in obj.evaluated_get(graph).data.vertices])


rest = subdivide(base)


def delta(p):
    return pack(np.rint((subdivide(p) - rest) * 100).astype("<i2"))


def expression(offset):
    x, y, z = offset.T
    return delta(base + np.column_stack((-100 * z, 92 * y, 105*x)))


# Package just the face area of the two colour atlases for synchronous
# loading in both the offline page and the Node GLB exporter.
width, height = 544, 672
origin = (1504, 724)


def skin(name):
    image = bpy.data.images.load(str(source / name))
    assert tuple(image.size) == (2048, 2048)
    image.colorspace_settings.name = "Non-Color"
    pixels = np.empty(2048 * 2048 * 4, np.float32)
    image.pixels.foreach_get(pixels)
    rgb = pixels.reshape(2048, 2048, 4)[::-1, :, :3]
    x, y = origin
    rgb = np.rint(255 * rgb[y:y + height, x:x + width]).astype(np.uint8)
    return pack(np.diff(rgb, axis=1, prepend=np.zeros_like(rgb[:, :1])))


uv[:, 1] = 1 - uv[:, 1]
uv = np.clip((2048 * uv - origin) / (width, height), .001, .999)


# Pin lashes and tear menisci to the subdivided lid rims. Record the
# matching right and left vertices so no runtime proximity search is needed.
def lids(indices):
    return [
        [int(np.linalg.norm(rest - base[i] * [1, 1, side], axis=1).argmin()) for i in indices]
        for side in (1, -1)
    ]


data = dict(
    upper=lids([4867, 4866, 4865, 4847, 4848, 4849, 4850, 4851, 4852]),
    lower=lids([4864, 4863, 4862, 4861, 4860, 4859, 4858, 4857]),
    position=pack(np.rint(rest * 100).astype("<i2")),
    variant=delta(variant),
    focused=expression(focused),
    squint=expression(squint),
    uv=pack(np.rint(65535 * uv).astype("<u2")),
    index=pack(triangles),
    width=width,
    height=height,
    freckles=skin("young_lightskinned_male_diffuse_Freckles.png"),
    umber=skin("skin_male_african_middleage.png"),
)
output.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
print("Head vertices", len(rest), "triangles", len(triangles))
