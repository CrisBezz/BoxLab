"""Check the public seven-part BoxLab File → NOMAD fixture with an independent reader."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import re
import struct
import urllib.request

COMMIT = "cdce6ec4d7439c0475902f4b0066351b5be1a660"
URL = (f"https://raw.githubusercontent.com/stephomi/nomad-link/{COMMIT}/"
       "blender/nomad_blender_link/nom_file.py")
SHA256 = "f881909a20becbf5e87574c3e61e229acdb926aaf4a3b04508ccf2bf598979aa"
INSERTS = Path(__file__).resolve().parents[1] / "tests/fixtures/nomad-mapped-inserts-1397.gltf"


def require(ok, message):
    if not ok:
        raise ValueError(message)


def reference(path):
    if path is None:
        with urllib.request.urlopen(URL, timeout=25) as response:
            source = response.read(64 * 1024)
    else:
        source = path.read_bytes()
    require(hashlib.sha256(source).hexdigest() == SHA256,
            "Nomad Link reader source does not match the reviewed revision")
    scope = {"__name__": "nomad_link_reference", "__file__": URL}
    exec(compile(source, URL, "exec"), scope)
    return scope


def check(ref, path):
    nom = ref["NomFile"](path)
    nodes = ref["scene"](nom)
    require(nom.version == 7 and len(nom.json["meshes"]) == 7 and len(nodes) == 8,
            "expected a v7 file with one group and seven meshes")
    require(nodes[0].mesh is None and {n.mesh for n in nodes[1:]} == set(range(7)),
            "seven distinct mesh nodes must share the assembly")
    parts = {}
    for node in nodes[1:]:
        require(node.parent == 0 and node.visible, f"{node.name}: missing visible assembly child")
        shape = ref["geometry"](nom, node.mesh)
        require(shape is not None and shape.vertices.shape == (8, 3) and shape.faces.shape == (6, 4),
                f"{node.name}: expected eight vertices and six quads")
        require((shape.faces >= 0).all() and (shape.faces < 8).all(),
                f"{node.name}: invalid quad indices")
        require(shape.faces_group is not None and shape.faces_group.shape == (6, 1),
                f"{node.name}: missing facegroups")
        parts[re.sub(r"[^a-z0-9]", "", node.name.lower())] = (
            shape, ref["material"](nom, shape.material))

    def part(suffix):
        matches = [pair for key, pair in parts.items() if key.endswith(suffix)]
        require(len(matches) == 1, f"expected one part ending in {suffix}")
        return matches[0]

    indices, tex_names = set(), set()

    def colour(suffix):
        shape, material = part(suffix)
        require(shape.uvs is not None and shape.faces_uv.shape == (6, 4) and
                (shape.faces_uv >= 0).all() and (shape.faces_uv < len(shape.uvs)).all(),
                f"{suffix}: invalid texture UV indices")
        tex = material["textures"]["color"]
        index = tex["index"]
        require(index not in indices and tex["name"] not in tex_names,
                f"{suffix}: colour resources were merged")
        indices.add(index)
        tex_names.add(tex["name"])
        return ref["blob"](nom, ref["entry"](nom, "images", index))

    housing = colour("equipmenthousing2")
    require(housing.startswith(bytes.fromhex("89504e470d0a1a0a")), "missing housing PNG")
    source = json.loads(INSERTS.read_text(encoding="utf-8"))
    amber = base64.b64decode(source["images"][0]["uri"].split(",", 1)[1], validate=True)
    view = source["bufferViews"][source["images"][1]["bufferView"]]
    data = base64.b64decode(source["buffers"][view["buffer"]]["uri"].split(",", 1)[1], validate=True)
    start = view.get("byteOffset", 0)
    purple = data[start:start + view["byteLength"]]
    require(colour("amberinsert") == amber and colour("purpleinsert") == purple,
            "embedded insert PNG bytes or ownership changed")
    for suffix, rgb, roughness, metalness in [
        ("greenbracket", [0.08, 0.65, 0.17], 0.62, 0.08),
        ("bluecap", [0.06, 0.18, 0.82], 0.28, 0.55),
    ]:
        _, material = part(suffix)
        require((material.get("color"), material.get("roughness"), material.get("metalness"))
                == (rgb, roughness, metalness), f"{suffix}: solid finish changed")
    for side in ["leftmount", "rightmount"]:
        require(not part(side)[1].get("textures"), f"{side}: plain mount gained a texture")
    print("Nomad Link PASS: seven quad meshes, facegroups, UVs, two solid finishes and three distinct colour images.")


def check_opacity(ref, path):
    nom = ref["NomFile"](path)
    require(nom.version == 7 and len(nom.json["meshes"]) == 1, "expected one painted v7 mesh")
    shape = ref["geometry"](nom, 0)
    require(shape is not None and shape.uvs is not None and shape.faces_uv is not None and
            (shape.faces_uv >= 0).all() and (shape.faces_uv < len(shape.uvs)).all(),
            "painted opacity requires complete face-corner UVs")
    material = ref["material"](nom, shape.material)
    require(material.get("material_type") == "blending" and material.get("opacity") == 1 and
            material.get("factorOpacity") == 1 and material.get("use_color_opacity") == 0,
            "separate opacity requires the native blending material")
    slots = material["textures"]
    require(slots["color"]["index"] != slots["opacity"]["index"],
            "colour and opacity must refer to distinct resources")
    image = ref["entry"](nom, "images", slots["opacity"]["index"])
    png = ref["blob"](nom, image)
    require(png[:8] == bytes.fromhex("89504e470d0a1a0a") and
            struct.unpack_from(">IIBB", png, 16) == (512, 512, 8, 0),
            "opacity image must be a native 512x512 grayscale PNG")
    print("Nomad Link PASS: painted mesh has separate colour and linear opacity resources.")


def check_glass(ref, path):
    nom = ref["NomFile"](path)
    nodes = [node for node in ref["scene"](nom) if node.mesh is not None]
    require(len(nodes) == 2, "expected two separate glass-study meshes")
    parts = {re.sub(r"[^a-z0-9]", "", node.name.lower()):
             ref["material"](nom, ref["geometry"](nom, node.mesh).material) for node in nodes}
    for suffix, mode, opacity, rgb in [
        ("aquapane", "blending", .42, [.08, .65, .88]),
        ("ambermarker", "opaque", 1, [.9, .42, .04]),
    ]:
        matches = [value for label, value in parts.items() if label.endswith(suffix)]
        require(len(matches) == 1, f"expected one {suffix}")
        m = matches[0]
        require((m.get("material_type"), m.get("opacity"), m.get("color")) ==
                (mode, opacity, rgb) and not m.get("textures"), f"{suffix}: finish changed")
        if mode == "blending":
            require(m.get("use_color_opacity") == 0 and m.get("two_sided") == 1,
                    "pane must use constant opacity and show both sides")
    print("Nomad Link PASS: the 42% aqua pane and opaque amber marker keep separate finishes.")


def check_pattern(ref, path):
    nom = ref["NomFile"](path)
    nodes = [node for node in ref["scene"](nom) if node.mesh is not None]
    require(len(nodes) == 2, "expected a pane and an opaque marker")
    node = next(node for node in nodes
                if re.sub(r"[^a-z0-9]", "", node.name.lower()).endswith("patternedpane"))
    shape = ref["geometry"](nom, node.mesh)
    require(shape.faces_uv is not None and shape.uvs is not None and
            (shape.faces_uv >= 0).all() and (shape.faces_uv < len(shape.uvs)).all(),
            "patterned pane lost its UVs")
    m = ref["material"](nom, shape.material)
    require((m.get("material_type"), m.get("opacity"), m.get("use_color_opacity"),
             m.get("factorColor"), m.get("two_sided"))
            == ("blending", .75, 1, [.82, .95, 1], 1), "patterned finish changed")
    fixture = INSERTS.with_name("patterned-pane-1404.gltf")
    source = json.loads(fixture.read_text(encoding="utf-8"))
    expected = base64.b64decode(source["images"][0]["uri"].split(",", 1)[1], validate=True)
    require(set(m["textures"]) == {"color"}, "unexpected extra texture binding")
    stored = ref["entry"](nom, "images", m["textures"]["color"]["index"])
    require(ref["blob"](nom, stored) == expected, "straight-alpha PNG bytes changed")
    print("Nomad Link PASS: patterned pane keeps exact RGBA, UVs and the native blending controls.")


def check_glass_return(ref, path):
    nom = ref["NomFile"](path)
    nodes = [n for n in ref["scene"](nom) if n.mesh is not None]
    require(nom.version == 7 and len(nodes) == 5 and len({n.mesh for n in nodes}) == 5,
            "expected five distinct glass workshop meshes")
    def part(suffix):
        matches = [n for n in nodes if re.sub(r"[^a-z0-9]", "", n.name.lower()).endswith(suffix)]
        require(len(matches) == 1, f"expected one {suffix}")
        shape = ref["geometry"](nom, matches[0].mesh)
        require(shape is not None and shape.uvs is not None and shape.faces_uv is not None and
                (shape.faces_uv >= 0).all() and (shape.faces_uv < len(shape.uvs)).all(), f"{suffix}: invalid UVs")
        return ref["material"](nom, shape.material)
    def image(m, slot):
        return ref["blob"](nom, ref["entry"](nom, "images", m["textures"][slot]["index"]))
    ids = set()
    for suffix, opacity, colour_alpha in [("01jpeguniformglass", .7, 0), ("02pnguniformglass", .7, 0),
                                         ("03aquastripedglass", .56, 1), ("04colouredstripedglass", .63, 1)]:
        m = part(suffix)
        require(m["material_type"] == "blending" and abs(m["opacity"] - opacity) < 1e-6 and
                m["use_color_opacity"] == colour_alpha, f"{suffix}: blending changed")
        index = m["textures"]["color"]["index"]
        require(index not in ids, f"{suffix}: colour resource merged")
        ids.add(index)
        data = image(m, "color")
        if suffix.startswith("01"):
            source = json.loads(INSERTS.with_name("studio-jpeg-finish-panels-1426.gltf").read_text())
            expected = base64.b64decode(source["images"][2]["uri"].split(",", 1)[1], validate=True)
            require(data == expected, "glass JPEG changed")
        else:
            require(data.startswith(bytes.fromhex("89504e470d0a1a0a")) and
                    struct.unpack_from(">IIBB", data, 16) == (32, 32, 8, 6 if colour_alpha else 2),
                    f"{suffix}: colour image type changed")
        if suffix.startswith("04"):
            require(set(m["textures"]) == {"color", "normal", "emissive", "roughness", "metalness"},
                    "striped glass auxiliary ownership changed")
            require(abs(m["factorNormal"]-.6)<1e-6 and m["factorEmissive"]==[.1,.2,.3] and
                    abs(m["factorRoughness"]-.65)<1e-6 and abs(m["factorMetalness"]-.35)<1e-6,
                    "striped glass factors changed")
            for slot in ("roughness", "metalness"):
                require(struct.unpack_from(">IIBB", image(m, slot), 16) == (32, 32, 8, 0),
                        f"{slot}: not original-size grayscale")
        else:
            require(set(m["textures"]) == {"color"}, f"{suffix}: unexpected auxiliary")
    require(part("05amberbacking")["material_type"]=="opaque" and not part("05amberbacking").get("textures"),
            "opaque backing changed")
    print("Nomad Link PASS: actual five-piece glass return has distinct uniform/alpha finishes and striped auxiliary ownership.")


def check_paint_return(ref, path, glb_path):
    nom = ref["NomFile"](path)
    require(nom.version == 7 and len(nom.json["meshes"]) == 1, "expected one painted return mesh")
    shape = ref["geometry"](nom, 0)
    require(shape.uvs is not None and shape.faces_uv is not None and
            (shape.faces_uv >= 0).all() and (shape.faces_uv < len(shape.uvs)).all(), "painted return UVs")
    m = ref["material"](nom, shape.material)
    require(m["material_type"] == "blending" and m["use_color_opacity"] == 1 and m["opacity"] == 1,
            "painted return blending changed")
    require(set(m["textures"]) == {"color"}, "painted return map ownership changed")
    data = ref["blob"](nom, ref["entry"](nom,"images",m["textures"]["color"]["index"]))
    require(struct.unpack_from(">IIBB", data,16)==(1024,1024,8,6), "painted return not RGBA1024")
    glb = glb_path.read_bytes()
    length = struct.unpack_from("<I",glb,12)[0]
    g = json.loads(glb[20:20+length])
    pbr = g["materials"][g["meshes"][0]["primitives"][0]["material"]]["pbrMetallicRoughness"]
    img = g["images"][g["textures"][pbr["baseColorTexture"]["index"]]["source"]]
    view = g["bufferViews"][img["bufferView"]]
    start = 28+length+view.get("byteOffset",0)
    require(data == glb[start:start+view["byteLength"]], "painted return differs from actual GLB colour/alpha")
    print("Nomad Link PASS: actual painted return has matching GLB RGBA1024, blending and face-corner UVs.")



def check_rect_return(ref, path):
    nom = ref["NomFile"](path)
    require(nom.version == 7 and len(nom.json["meshes"]) == 1, "expected one v7 rectangular practice mesh")
    shape = ref["geometry"](nom, 0)
    require(shape.vertices.shape == (4, 3) and shape.faces.shape == (1, 4)
            and shape.uvs is not None and shape.faces_uv.shape == (1, 4)
            and (shape.faces_uv >= 0).all() and (shape.faces_uv < len(shape.uvs)).all(),
            "rectangular return has invalid editable geometry or face-corner UVs")
    material = ref["material"](nom, shape.material)
    require(material.get("material_type") == "blending" and material.get("use_color_opacity") in (1, True),
            "rectangular return lost colour-alpha blending")
    textures = material["textures"]
    indices = set()
    for slot, dimensions, colour_type in [
        ("color", (96, 48), 6), ("roughness", (48, 24), 0), ("emissive", (64, 32), 2)
    ]:
        index = textures[slot]["index"]
        require(index not in indices, "rectangular map sources merged")
        indices.add(index)
        data = ref["blob"](nom, ref["entry"](nom, "images", index))
        require(data.startswith(bytes.fromhex("89504e470d0a1a0a"))
                and struct.unpack_from(">II", data, 16) == dimensions
                and data[24] == 8 and data[25] == colour_type,
                f"rectangular {slot} dimensions or encoding changed")
    print("Nomad Link PASS: rectangular return has separate RGBA96x48, grayscale48x24 and RGB64x32 maps, blending and quad UVs.")


def check_tile_return(ref, path):
    nom = ref["NomFile"](path)
    require(nom.version == 7 and len(nom.json["meshes"]) == 1,
            "expected one v7 tile workshop mesh")
    shape = ref["geometry"](nom, 0)
    require(shape.vertices.shape == (8, 3) and shape.faces.shape == (2, 4)
            and shape.uvs is not None and shape.faces_uv.shape == (2, 4)
            and (shape.faces_uv >= 0).all() and (shape.faces_uv < len(shape.uvs)).all()
            and (shape.uvs >= 0).all() and (shape.uvs <= 1).all(),
            "tiled return lost editable quads or complete 0–1 UVs")
    a, b = [shape.uvs[ids] for ids in shape.faces_uv]
    # Independent separating-axis check for the two convex rectangular charts.
    separate = False
    for poly in (a, b):
        for i, p in enumerate(poly):
            q = poly[(i + 1) % len(poly)]
            nx, ny = -(q[1] - p[1]), q[0] - p[0]
            pa, pb = a[:, 0] * nx + a[:, 1] * ny, b[:, 0] * nx + b[:, 1] * ny
            if max(pa) <= min(pb) or max(pb) <= min(pa):
                separate = True
    require(separate, "shared source UVs did not split into separate destination charts")
    material = ref["material"](nom, shape.material)
    seen = set()
    for slot, dimensions, colour_type in [("color", (192, 96), 2), ("roughness", (96, 48), 0)]:
        tex = material["textures"][slot]
        require(tex["index"] not in seen and tex.get("wrapS") == "repeat" and tex.get("wrapT") == "repeat",
                f"tiled {slot} binding or default sampler changed")
        seen.add(tex["index"])
        data = ref["blob"](nom, ref["entry"](nom, "images", tex["index"]))
        require(data.startswith(bytes.fromhex("89504e470d0a1a0a"))
                and struct.unpack_from(">II", data, 16) == dimensions
                and data[24] == 8 and data[25] == colour_type, f"tiled {slot} map dimensions changed")
    print("Nomad Link PASS: tile return has two editable quads, separate atlas charts, RGB192x96 and grayscale96x48.")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("fixture", type=Path)
    parser.add_argument("--reference", type=Path, help="Local copy of the same pinned reader")
    parser.add_argument("--opacity", type=Path, help="BoxLab File export containing authored opacity")
    parser.add_argument("--glass", type=Path, help="BoxLab File export of the two-part glass study")
    parser.add_argument("--pattern", type=Path, help="BoxLab File export of the patterned pane")
    parser.add_argument("--glass-return", type=Path)
    parser.add_argument("--paint-return", type=Path)
    parser.add_argument("--paint-glb", type=Path)
    parser.add_argument("--rect-return", type=Path)
    parser.add_argument("--tile-return", type=Path)
    args = parser.parse_args()
    reader = reference(args.reference)
    check(reader, args.fixture)
    if args.opacity:
        check_opacity(reader, args.opacity)
    if args.glass:
        check_glass(reader, args.glass)
    if args.pattern:
        check_pattern(reader, args.pattern)

    if args.glass_return:
        check_glass_return(reader, args.glass_return)
    if args.paint_return:
        require(args.paint_glb is not None, "painted return requires actual GLB")
        check_paint_return(reader, args.paint_return, args.paint_glb)
    if args.rect_return:
        check_rect_return(reader, args.rect_return)
    if args.tile_return:
        check_tile_return(reader, args.tile_return)
