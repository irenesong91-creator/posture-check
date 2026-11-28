import bpy, bmesh, re, sys
from mathutils import Matrix, Vector
bpy.ops.wm.open_mainfile(filepath="/home/claude/za/src/Z-Anatomy/Startup.blend")
dg = bpy.context.evaluated_depsgraph_get()

SKIP = ["bursa", "sheath", "septum", "retinaculum", "ligament", "iliopectineal arch", "iliotibial tract", "aponeurosis",
        "diaphragm", "innermost", "internal intercostal", "pharyn", "laryn", "aryten", "cricothyroid", "gloss", "palat",
        "levator palpebrae", "tarsus", "auditory", "stapedius", "tympani", "anal", "anus", "coccyge", "levator ani", "pubo-",
        "perine", "tendinous ring", "linea alba", "uvula", "vocalis", "bulbospongiosus", "ischiocavernosus", "urethr"]
EYE = {"lateral rectus muscle", "medial rectus muscle", "superior rectus muscle", "inferior rectus muscle",
       "inferior oblique muscle", "superior oblique muscle"}
RULES = [
 ("glute", ["gluteus"]),
 ("quad", ["rectus femoris", "vastus", "quadriceps"]),
 ("ham", ["biceps femoris", "semitendinosus", "semimembranosus"]),
 ("adductor", ["adductor brevis", "adductor longus", "adductor magnus", "adductor minimus", "pectineus", "gracilis"]),
 ("calf", ["gastrocnemius"]),
 ("legs_etc", ["tensor fasciae", "tensor of fascia", "sartorius", "soleus", "plantaris", "popliteus", "tibialis", "fibularis",
           "extensor digitorum longus", "extensor hallucis longus", "flexor digitorum longus", "flexor hallucis longus",
           "calcaneal tendon", "iliacus", "psoas", "piriformis muscle", "obturator", "gemellus", "quadratus femoris"]),
 ("pec", ["pectoralis"]),
 ("delt_f", ["clavicular part of deltoid"]),
 ("delt_m", ["acromial part of deltoid"]),
 ("delt_r", ["spinal part of deltoid"]),
 ("cuff", ["deltoid", "supraspinatus", "infraspinatus", "teres minor", "subscapularis"]),
 ("trap", ["trapezius"]),
 ("lat", ["latissimus"]),
 ("erector", ["iliocostalis", "longissimus thoracis", "spinalis thoracis", "multifidus lumborum", "multifidus thoracis"]),
 ("back_etc", ["rhomboid", "teres major", "levator scapulae", "serratus posterior"]),
 ("abs", ["rectus abdominis", "pyramidalis"]),
 ("oblique", ["abdominal oblique", "transversus abdominis", "quadratus lumborum"]),
 ("biceps", ["biceps brachii", "brachialis", "coracobrachialis"]),
 ("triceps", ["triceps brachii", "anconeus"]),
 ("forearm", ["brachioradialis", "carpi", "extensor digitorum", "extensor digiti minimi", "extensor indicis", "pollicis longus",
           "extensor pollicis", "flexor digitorum superficialis", "flexor digitorum profundus", "pronator", "supinator", "palmaris longus"]),
]
RATIO = {"glute": .15, "quad": .13, "ham": .13, "adductor": .12, "calf": .15, "legs_etc": .11, "pec": .46, "delt_f": .26, "delt_m": .26,
         "delt_r": .26, "cuff": .2, "trap": .16, "lat": .16, "erector": .11, "back_etc": .14, "abs": .09, "oblique": .065,
         "biceps": .2, "triceps": .2, "forearm": .17, "other": .078, "bone": .096}
def classify(name):
    n = re.sub(r"\.(l|r)$", "", name).strip("()").lower()
    if n in EYE: return None
    if "tensor fasciae" not in n and "fascia" in n: return None
    if any(s in n for s in SKIP): return None
    if "extensor digitorum brevis" in n: return "other"
    for g, keys in RULES:
        if any(k in n for k in keys): return g
    return "other"

groups = {}
log = []
for o in bpy.data.collections["4: Muscular system"].all_objects:
    if o.type != "MESH" or len(o.data.vertices) < 8 or re.search(r"\.[a-z]$", o.name) and not re.search(r"\.(l|r)$", o.name): continue
    g = classify(o.name)
    log.append("%s|%s" % (g, o.name))
    if g: groups.setdefault(g, []).append(o)
bones = []
for o in bpy.data.collections["1: Skeletal system"].all_objects:
    if o.type != "MESH" or len(o.data.vertices) < 30: continue
    if re.search(r"\.[a-z]$", o.name) and not re.search(r"\.(l|r)$", o.name): continue
    n = o.name.lower()
    if any(s in n for s in ["cartilage", "ligament", "membrane", "disc", "capsule", "labrum", "meniscus", "tooth", "incisor", "molar", "canine"]): continue
    bones.append(o)
groups["bone"] = bones
open("/home/claude/za/classified.txt", "w").write("\n".join(sorted(log)))

TARGET = {"legs": 46000, "back": 30000, "arms": 34000, "core": 16000, "chest": 9000, "shoulder": 9000, "other": 34000, "bone": 52000}
made = []
for g, objs in groups.items():
    bm = bmesh.new()
    for o in objs:
        ev = o.evaluated_get(dg)
        try: me = ev.to_mesh()
        except Exception: continue
        if me is None or not len(me.polygons): ev.to_mesh_clear(); continue
        me.transform(o.matrix_world); bm.from_mesh(me); ev.to_mesh_clear()
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    nf = len(bm.faces)
    mesh = bpy.data.meshes.new(g); bm.to_mesh(mesh); bm.free()
    ob = bpy.data.objects.new(g, mesh); bpy.context.scene.collection.objects.link(ob)
    ratio = RATIO[g]
    m = ob.modifiers.new("d", "DECIMATE"); m.ratio = ratio
    for p in mesh.polygons: p.use_smooth = True
    made.append(ob); print("GROUP", g, len(objs), "faces", nf, "ratio %.3f" % ratio)

# 크기 정규화: 발바닥 z=0, 키 1.75, 좌우·앞뒤 중앙
mn = Vector((1e9,)*3); mx = Vector((-1e9,)*3)
for ob in made:
    for v in ob.data.vertices:
        for i in range(3): mn[i] = min(mn[i], v.co[i]); mx[i] = max(mx[i], v.co[i])
print("BBOX", tuple(mn), tuple(mx))
s = 1.75 / (mx.z - mn.z)
T = Matrix.Scale(s, 4) @ Matrix.Translation(Vector((-(mn.x+mx.x)/2, -(mn.y+mx.y)/2, -mn.z)))
for ob in made: ob.data.transform(T)

for o in bpy.context.scene.objects: o.select_set(False)
bpy.context.view_layer.update()
for ob in made: ob.hide_set(False); ob.select_set(True)
bpy.context.view_layer.objects.active = made[0]
bpy.ops.export_scene.gltf(filepath="/home/claude/za/body_raw.glb", export_format="GLB", use_selection=True, export_apply=True,
                          export_normals=True, export_texcoords=False, export_materials="NONE", export_yup=True)
print("EXPORTED")
