"""
Strict XXE-safe SVG sanitizer and normalizer for uploaded `data:image/svg+xml`
logos and built-in `backend/assets/preset_logos/*.svg` icons.
"""

from __future__ import annotations

import base64
import hashlib
import re
from dataclasses import dataclass
from typing import Dict, List, Optional, Tuple
from urllib.parse import unquote
from xml.sax.saxutils import escape

from defusedxml import ElementTree as DefusedET

MAX_SVG_BYTES = 256 * 1024  # 256 KB ceiling after decoding
MAX_SVG_NODES = 2000
MAX_USE_COUNT = 20

_CANONICAL_TAGS: Dict[str, str] = {
    "svg": "svg",
    "g": "g",
    "path": "path",
    "rect": "rect",
    "circle": "circle",
    "ellipse": "ellipse",
    "polygon": "polygon",
    "polyline": "polyline",
    "line": "line",
    "defs": "defs",
    "lineargradient": "linearGradient",
    "radialgradient": "radialGradient",
    "stop": "stop",
    "clippath": "clipPath",
    "use": "use",
}

_STRIPPED_SUBTREES = frozenset({
    "script",
    "foreignobject",
    "style",
    "iframe",
    "image",
    "a",
    "set",
    "animate",
    "animatetransform",
    "animatemotion",
    "animatecolor",
    "filter",
    "title",
    "desc",
    "metadata",
})

_SAFE_STYLE_PROPS = frozenset({
    "fill",
    "stroke",
    "opacity",
    "fill-opacity",
    "stroke-opacity",
    "stroke-width",
    "stroke-linecap",
    "stroke-linejoin",
    "stroke-miterlimit",
    "stroke-dasharray",
    "stroke-dashoffset",
    "fill-rule",
    "clip-rule",
    "stop-color",
    "stop-opacity",
})

_SAFE_ATTRS = frozenset({
    "id",
    "d",
    "x",
    "y",
    "x1",
    "y1",
    "x2",
    "y2",
    "cx",
    "cy",
    "r",
    "rx",
    "ry",
    "width",
    "height",
    "points",
    "transform",
    "offset",
    "gradientunits",
    "gradienttransform",
    "spreadmethod",
    "clippathunits",
    "clip-path",
    "href",
}) | _SAFE_STYLE_PROPS

_CANONICAL_ATTR_NAMES: Dict[str, str] = {
    "gradientunits": "gradientUnits",
    "gradienttransform": "gradientTransform",
    "spreadmethod": "spreadMethod",
    "clippathunits": "clipPathUnits",
}

_URL_REF_RE = re.compile(r"^url\(\s*#([A-Za-z_][A-Za-z0-9_.:-]*)\s*\)$")
_NUMERIC_OR_COLOR_RE = re.compile(r"^[#A-Za-z0-9_.,\s()/%+-]+$")
_NUM_TOKEN = r"[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?"
_TRANSFORM_RE = re.compile(
    rf"^(?:\s*(?:translate|scale|rotate|skewX|skewY|matrix)\s*\(\s*{_NUM_TOKEN}(?:[\s,]+{_NUM_TOKEN})*\s*\)\s*)+$"
)
_VIEWBOX_NUM_RE = re.compile(r"[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?")


class SvgSanitizationError(ValueError):
    """Raised when an untrusted SVG exceeds size/complexity/security limits."""


@dataclass(frozen=True)
class SanitizedSvgFragment:
    vb_x: float
    vb_y: float
    vb_w: float
    vb_h: float
    defs_markup: str
    inner_markup: str


def _local_name(tag: str) -> str:
    if not isinstance(tag, str):
        return ""
    if "}" in tag:
        return tag.split("}", 1)[1]
    if ":" in tag:
        return tag.split(":", 1)[1]
    return tag


def decode_svg_input(raw_svg: bytes | str) -> bytes:
    """Decodes raw SVG XML or a `data:image/svg+xml` data URI with size caps."""
    if isinstance(raw_svg, bytes):
        if len(raw_svg) > MAX_SVG_BYTES:
            raise SvgSanitizationError("SVG payload exceeds 256 KB limit")
        return raw_svg

    if not isinstance(raw_svg, str) or not raw_svg.strip():
        raise SvgSanitizationError("Empty SVG payload")

    text = raw_svg.strip()
    if text.lower().startswith("data:"):
        header, sep, body = text.partition(",")
        if not sep:
            raise SvgSanitizationError("Malformed SVG data URI")
        meta = header[5:].lower()
        mime = meta.split(";", 1)[0].strip()
        if mime != "image/svg+xml":
            raise SvgSanitizationError(f"Unsupported SVG data URI mime type: {mime}")
        if ";base64" in meta:
            if len(body) > int(MAX_SVG_BYTES * 1.45):
                raise SvgSanitizationError("Base64 SVG payload exceeds 256 KB limit")
            try:
                decoded = base64.b64decode(body, validate=True)
            except Exception as exc:
                raise SvgSanitizationError("Invalid base64 SVG payload") from exc
        else:
            decoded = unquote(body).encode("utf-8")
    else:
        decoded = text.encode("utf-8")

    if len(decoded) > MAX_SVG_BYTES:
        raise SvgSanitizationError("Decoded SVG payload exceeds 256 KB limit")
    return decoded


def _parse_viewbox(root) -> Tuple[float, float, float, float]:
    vb = root.attrib.get("viewBox") or root.attrib.get("viewbox")
    if vb:
        nums = [float(n) for n in _VIEWBOX_NUM_RE.findall(vb)]
        if len(nums) == 4 and nums[2] > 0 and nums[3] > 0:
            return nums[0], nums[1], nums[2], nums[3]

    def _dim(key: str, default: float) -> float:
        raw = str(root.attrib.get(key, "") or "").strip()
        m = re.match(r"^([+-]?(?:\d+(?:\.\d+)?|\.\d+))(?:px)?$", raw)
        if m:
            val = float(m.group(1))
            if val > 0:
                return val
        return default

    return 0.0, 0.0, _dim("width", 64.0), _dim("height", 64.0)


def _rewrite_paint_or_ref(val: str, prefix: str, prop_name: str, current_color: Optional[str]) -> Optional[str]:
    v = val.strip()
    if not v:
        return None
    low = v.lower()
    if any(bad in low for bad in ("javascript:", "vbscript:", "expression(", "http:", "https:", "data:")):
        return None

    m_url = _URL_REF_RE.match(v)
    if m_url:
        return f"url(#{prefix}{m_url.group(1)})"
    if "url(" in low:
        return None

    if prop_name in ("fill", "stroke", "stop-color") and low == "currentcolor" and current_color:
        return current_color

    if not _NUMERIC_OR_COLOR_RE.match(v):
        return None
    return v


def _decompose_inline_style(style_val: str) -> Dict[str, str]:
    parsed: Dict[str, str] = {}
    for decl in style_val.split(";"):
        if ":" not in decl:
            continue
        k, v = decl.split(":", 1)
        prop = k.strip().lower()
        val = v.strip()
        if prop in _SAFE_STYLE_PROPS and val:
            parsed[prop] = val
    return parsed


def _subtree_has_use(elem, id_map: Dict[str, object], visiting: Optional[set] = None) -> bool:
    if visiting is None:
        visiting = set()
    tag = _local_name(elem.tag).lower()
    if tag == "use":
        return True
    for child in elem:
        if _subtree_has_use(child, id_map, visiting):
            return True
    return False


def sanitize_svg_fragment(
    raw_svg: bytes | str,
    *,
    prefix: Optional[str] = None,
    current_color: Optional[str] = None,
    secondary_replace_from: Optional[str] = None,
    secondary_replace_to: Optional[str] = None,
) -> SanitizedSvgFragment:
    """
    Parses, security-sanitizes, namespaces, and extracts SVG content into
    `<defs>` markup and inner geometry markup.
    """
    decoded = decode_svg_input(raw_svg)
    try:
        root = DefusedET.fromstring(decoded)
    except Exception as exc:
        raise SvgSanitizationError("Invalid or unsafe XML/SVG payload") from exc

    if _local_name(root.tag).lower() != "svg":
        raise SvgSanitizationError("Root XML tag must be <svg>")

    if prefix is None:
        digest = hashlib.sha256(decoded).hexdigest()[:8]
        prefix = f"u_{digest}_"

    # First pass: node count, <use> count, id map, and nested-<use> validation
    total_nodes = 0
    use_elements: List[object] = []
    id_map: Dict[str, object] = {}

    for elem in root.iter():
        total_nodes += 1
        if total_nodes > MAX_SVG_NODES:
            raise SvgSanitizationError(f"SVG exceeds max node limit ({MAX_SVG_NODES})")
        lname = _local_name(elem.tag).lower()
        if lname in _STRIPPED_SUBTREES:
            continue
        elem_id = elem.attrib.get("id")
        if elem_id and re.match(r"^[A-Za-z_][A-Za-z0-9_.:-]*$", elem_id):
            id_map[elem_id] = elem
        if lname == "use":
            use_elements.append(elem)
            if len(use_elements) > MAX_USE_COUNT:
                raise SvgSanitizationError(f"SVG exceeds max <use> count ({MAX_USE_COUNT})")

    for u_elem in use_elements:
        raw_href = ""
        for k, v in u_elem.attrib.items():
            if _local_name(k).lower() == "href":
                raw_href = v.strip()
                break
        if not raw_href.startswith("#"):
            raise SvgSanitizationError("External or malformed <use> href rejected")
        target_id = raw_href[1:]
        target_node = id_map.get(target_id)
        if target_node is not None and _subtree_has_use(target_node, id_map):
            raise SvgSanitizationError("Nested <use> expansion chain rejected")

    vx, vy, vw, vh = _parse_viewbox(root)
    defs_parts: List[str] = []
    inner_parts: List[str] = []

    def _emit_element(elem) -> str:
        raw_local = _local_name(elem.tag).lower()
        if raw_local in _STRIPPED_SUBTREES:
            return ""
        canonical = _CANONICAL_TAGS.get(raw_local)
        if not canonical:
            return ""

        attrs_out: Dict[str, str] = {}

        # First process inline style declarations, then explicit XML attributes (explicit wins or merges cleanly)
        style_raw = None
        for ak, av in elem.attrib.items():
            if _local_name(ak).lower() == "style":
                style_raw = av
                break
        if style_raw:
            for sprop, sval in _decompose_inline_style(style_raw).items():
                rewritten = _rewrite_paint_or_ref(sval, prefix, sprop, current_color)
                if rewritten is not None:
                    attrs_out[sprop] = rewritten

        for ak, av in elem.attrib.items():
            aname = _local_name(ak).lower()
            if aname == "style" or aname.startswith("on"):
                continue
            if aname not in _SAFE_ATTRS:
                continue
            val = str(av).strip()
            low = val.lower()

            if aname == "id":
                if re.match(r"^[A-Za-z_][A-Za-z0-9_.:-]*$", val):
                    attrs_out["id"] = f"{prefix}{val}"
            elif aname == "href":
                if val.startswith("#") and re.match(r"^#[A-Za-z_][A-Za-z0-9_.:-]*$", val):
                    attrs_out["href"] = f"#{prefix}{val[1:]}"
            elif aname == "clip-path":
                rewritten = _rewrite_paint_or_ref(val, prefix, aname, current_color)
                if rewritten:
                    attrs_out["clip-path"] = rewritten
            elif aname in _SAFE_STYLE_PROPS:
                if secondary_replace_from and secondary_replace_to and low == secondary_replace_from.lower():
                    val = secondary_replace_to
                rewritten = _rewrite_paint_or_ref(val, prefix, aname, current_color)
                if rewritten is not None:
                    attrs_out[aname] = rewritten
            elif aname == "transform":
                if _TRANSFORM_RE.match(val):
                    attrs_out["transform"] = val
            elif aname == "gradienttransform":
                if _TRANSFORM_RE.match(val):
                    attrs_out["gradientTransform"] = val
            else:
                if any(bad in low for bad in ("javascript:", "vbscript:", "http:", "https:", "data:")):
                    continue
                if _NUMERIC_OR_COLOR_RE.match(val):
                    out_key = _CANONICAL_ATTR_NAMES.get(aname, aname)
                    attrs_out[out_key] = val

        attr_str = "".join(f' {k}="{escape(v)}"' for k, v in attrs_out.items())
        children_markup = "".join(_emit_element(child) for child in elem)
        if children_markup:
            return f"<{canonical}{attr_str}>{children_markup}</{canonical}>"
        return f"<{canonical}{attr_str}/>"

    for child in root:
        child_local = _local_name(child.tag).lower()
        if child_local in _STRIPPED_SUBTREES:
            continue
        if child_local == "defs":
            for def_child in child:
                emitted = _emit_element(def_child)
                if emitted:
                    defs_parts.append(emitted)
        else:
            emitted = _emit_element(child)
            if emitted:
                inner_parts.append(emitted)

    return SanitizedSvgFragment(
        vb_x=vx,
        vb_y=vy,
        vb_w=vw,
        vb_h=vh,
        defs_markup="".join(defs_parts),
        inner_markup="".join(inner_parts),
    )


def build_clean_standalone_svg(fragment: SanitizedSvgFragment) -> bytes:
    """Serializes a sanitized fragment as an isolated standalone SVG document."""
    defs_block = f"<defs>{fragment.defs_markup}</defs>" if fragment.defs_markup else ""
    svg_str = (
        f'<svg xmlns="http://www.w3.org/2000/svg" '
        f'viewBox="{fragment.vb_x:g} {fragment.vb_y:g} {fragment.vb_w:g} {fragment.vb_h:g}">'
        f"{defs_block}{fragment.inner_markup}</svg>"
    )
    return svg_str.encode("utf-8")
