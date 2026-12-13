import math
from PIL import Image, ImageDraw
from qrcode.image.styles.moduledrawers.pil import StyledPilQRModuleDrawer, ANTIALIASING_FACTOR
from qrcode.main import ActiveWithNeighbors

class DiamondModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.diamond = Image.new(
            self.img.mode,
            (fake_size, fake_size),
            self.img.color_mask.back_color,
        )
        draw = ImageDraw.Draw(self.diamond)
        p1 = (fake_size // 2, 0)
        p2 = (fake_size - 1, fake_size // 2)
        p3 = (fake_size // 2, fake_size - 1)
        p4 = (0, fake_size // 2)
        draw.polygon([p1, p2, p3, p4], fill=self.img.paint_color)
        self.diamond = self.diamond.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.diamond, (box[0][0], box[0][1]))

class RingModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.ring = Image.new(
            self.img.mode,
            (fake_size, fake_size),
            self.img.color_mask.back_color,
        )
        draw = ImageDraw.Draw(self.ring)
        draw.ellipse((0, 0, fake_size - 1, fake_size - 1), fill=self.img.paint_color)
        draw.ellipse((fake_size // 4, fake_size // 4, 3 * fake_size // 4 - 1, 3 * fake_size // 4 - 1), fill=self.img.color_mask.back_color)
        self.ring = self.ring.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.ring, (box[0][0], box[0][1]))

class StarModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.star = Image.new(
            self.img.mode,
            (fake_size, fake_size),
            self.img.color_mask.back_color,
        )
        draw = ImageDraw.Draw(self.star)
        cx = fake_size // 2
        cy = fake_size // 2
        r = fake_size // 2
        r_inner = fake_size // 5
        pts = [
            (cx, cy - r),
            (cx + r_inner, cy - r_inner),
            (cx + r, cy),
            (cx + r_inner, cy + r_inner),
            (cx, cy + r),
            (cx - r_inner, cy + r_inner),
            (cx - r, cy),
            (cx - r_inner, cy - r_inner),
        ]
        draw.polygon(pts, fill=self.img.paint_color)
        self.star = self.star.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.star, (box[0][0], box[0][1]))

class FlowerCutModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.img_module = Image.new(
            self.img.mode,
            (fake_size, fake_size),
            self.img.color_mask.back_color,
        )
        draw = ImageDraw.Draw(self.img_module)
        draw.rectangle([0, 0, fake_size - 1, fake_size - 1], fill=self.img.paint_color)
        cut_r = fake_size // 6
        mid = fake_size // 2
        draw.ellipse([mid - cut_r, -cut_r, mid + cut_r, cut_r], fill=self.img.color_mask.back_color)
        draw.ellipse([mid - cut_r, fake_size - cut_r, mid + cut_r, fake_size + cut_r], fill=self.img.color_mask.back_color)
        draw.ellipse([-cut_r, mid - cut_r, cut_r, mid + cut_r], fill=self.img.color_mask.back_color)
        draw.ellipse([fake_size - cut_r, mid - cut_r, fake_size + cut_r, mid + cut_r], fill=self.img.color_mask.back_color)
        self.img_module = self.img_module.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.img_module, (box[0][0], box[0][1]))

class CloverModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.img_module = Image.new(
            self.img.mode,
            (fake_size, fake_size),
            self.img.color_mask.back_color,
        )
        draw = ImageDraw.Draw(self.img_module)
        cx = fake_size // 2
        cy = fake_size // 2
        cr = fake_size // 6
        draw.ellipse([cx - cr, cy - 0.4*fake_size, cx + cr, cy - 0.05*fake_size], fill=self.img.paint_color)
        draw.ellipse([cx - cr, cy + 0.05*fake_size, cx + cr, cy + 0.4*fake_size], fill=self.img.paint_color)
        draw.ellipse([cx - 0.4*fake_size, cy - cr, cx - 0.05*fake_size, cy + cr], fill=self.img.paint_color)
        draw.ellipse([cx + 0.05*fake_size, cy - cr, cx + 0.4*fake_size, cy + cr], fill=self.img.paint_color)
        draw.rectangle([cx - 0.15*fake_size, cy - 0.15*fake_size, cx + 0.15*fake_size, cy + 0.15*fake_size], fill=self.img.paint_color)
        self.img_module = self.img_module.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.img_module, (box[0][0], box[0][1]))

class PlusModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.img_module = Image.new(
            self.img.mode,
            (fake_size, fake_size),
            self.img.color_mask.back_color,
        )
        draw = ImageDraw.Draw(self.img_module)
        w = fake_size // 3
        draw.rectangle([0, w, fake_size - 1, fake_size - w - 1], fill=self.img.paint_color)
        draw.rectangle([w, 0, fake_size - w - 1, fake_size - 1], fill=self.img.paint_color)
        self.img_module = self.img_module.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.img_module, (box[0][0], box[0][1]))

class RoundedPlusModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.img_module = Image.new(
            self.img.mode,
            (fake_size, fake_size),
            self.img.color_mask.back_color,
        )
        draw = ImageDraw.Draw(self.img_module)
        w = fake_size // 3
        r = w // 2
        draw.rounded_rectangle([0, w, fake_size - 1, fake_size - w - 1], radius=r, fill=self.img.paint_color)
        draw.rounded_rectangle([w, 0, fake_size - w - 1, fake_size - 1], radius=r, fill=self.img.paint_color)
        self.img_module = self.img_module.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.img_module, (box[0][0], box[0][1]))

class HeartModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.img_module = Image.new(
            self.img.mode,
            (fake_size, fake_size),
            self.img.color_mask.back_color,
        )
        draw = ImageDraw.Draw(self.img_module)
        cx = fake_size // 2
        cy = fake_size // 2
        hr = fake_size // 4
        draw.ellipse([fake_size//2 - 2*hr, fake_size//8, fake_size//2, fake_size//8 + 2*hr], fill=self.img.paint_color)
        draw.ellipse([fake_size//2, fake_size//8, fake_size//2 + 2*hr, fake_size//8 + 2*hr], fill=self.img.paint_color)
        draw.polygon([(0, fake_size//8 + hr), (fake_size - 1, fake_size//8 + hr), (fake_size//2, fake_size - fake_size//8)], fill=self.img.paint_color)
        self.img_module = self.img_module.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.img_module, (box[0][0], box[0][1]))

class ShearedModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.img_module = Image.new(
            self.img.mode,
            (fake_size, fake_size),
            self.img.color_mask.back_color,
        )
        draw = ImageDraw.Draw(self.img_module)
        offset = fake_size // 5
        p1 = (offset, 0)
        p2 = (fake_size - 1, 0)
        p3 = (fake_size - 1 - offset, fake_size - 1)
        p4 = (0, fake_size - 1)
        draw.polygon([p1, p2, p3, p4], fill=self.img.paint_color)
        self.img_module = self.img_module.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.img_module, (box[0][0], box[0][1]))

class BevelModuleDrawer(StyledPilQRModuleDrawer):
    needs_neighbors = True
    
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        self.corner_width = max(1, (self.img.box_size + 1) // 2)
        self.setup_corners()
        
    def setup_corners(self):
        mode = self.img.mode
        back_color = self.img.color_mask.back_color
        front_color = self.img.paint_color
        self.SQUARE = Image.new(mode, (self.corner_width, self.corner_width), front_color)
        
        fake_width = self.corner_width * ANTIALIASING_FACTOR
        base = Image.new(mode, (fake_width, fake_width), back_color)
        base_draw = ImageDraw.Draw(base)
        p1 = (fake_width - 1, 0)
        p2 = (fake_width - 1, fake_width - 1)
        p3 = (0, fake_width - 1)
        base_draw.polygon([p1, p2, p3], fill=front_color)
        
        self.NW_BEVEL = base.resize((self.corner_width, self.corner_width), Image.Resampling.LANCZOS)
        self.SW_BEVEL = self.NW_BEVEL.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        self.SE_BEVEL = self.NW_BEVEL.transpose(Image.Transpose.ROTATE_180)
        self.NE_BEVEL = self.NW_BEVEL.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        
    def drawrect(self, box, is_active: "ActiveWithNeighbors"):
        if not is_active:
            return
        nw_beveled = not is_active.W and not is_active.N
        ne_beveled = not is_active.N and not is_active.E
        se_beveled = not is_active.E and not is_active.S
        sw_beveled = not is_active.S and not is_active.W
        
        nw = self.NW_BEVEL if nw_beveled else self.SQUARE
        ne = self.NE_BEVEL if ne_beveled else self.SQUARE
        se = self.SE_BEVEL if se_beveled else self.SQUARE
        sw = self.SW_BEVEL if sw_beveled else self.SQUARE
        
        x, y = box[0]
        off = self.img.box_size - self.corner_width
        self.img._img.paste(nw, (x, y))
        self.img._img.paste(ne, (x + off, y))
        self.img._img.paste(se, (x + off, y + off))
        self.img._img.paste(sw, (x, y + off))

class SteppedModuleDrawer(StyledPilQRModuleDrawer):
    needs_neighbors = True
    
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        self.corner_width = max(1, (self.img.box_size + 1) // 2)
        self.setup_corners()
        
    def setup_corners(self):
        mode = self.img.mode
        back_color = self.img.color_mask.back_color
        front_color = self.img.paint_color
        self.SQUARE = Image.new(mode, (self.corner_width, self.corner_width), front_color)
        
        fake_width = self.corner_width * ANTIALIASING_FACTOR
        base = Image.new(mode, (fake_width, fake_width), front_color)
        base_draw = ImageDraw.Draw(base)
        
        # Cutout a small square at the top-left (0,0) corner
        step_size = int(fake_width * 0.5)
        base_draw.rectangle([0, 0, step_size, step_size], fill=back_color)
        
        self.NW_CORNER = base.resize((self.corner_width, self.corner_width), Image.Resampling.LANCZOS)
        self.SW_CORNER = self.NW_CORNER.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        self.SE_CORNER = self.NW_CORNER.transpose(Image.Transpose.ROTATE_180)
        self.NE_CORNER = self.NW_CORNER.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        
    def drawrect(self, box, is_active: "ActiveWithNeighbors"):
        if not is_active:
            return
        nw_exposed = not is_active.W and not is_active.N
        ne_exposed = not is_active.N and not is_active.E
        se_exposed = not is_active.E and not is_active.S
        sw_exposed = not is_active.S and not is_active.W
        
        nw = self.NW_CORNER if nw_exposed else self.SQUARE
        ne = self.NE_CORNER if ne_exposed else self.SQUARE
        se = self.SE_CORNER if se_exposed else self.SQUARE
        sw = self.SW_CORNER if sw_exposed else self.SQUARE
        
        x, y = box[0]
        off = self.img.box_size - self.corner_width
        self.img._img.paste(nw, (x, y))
        self.img._img.paste(ne, (x + off, y))
        self.img._img.paste(se, (x + off, y + off))
        self.img._img.paste(sw, (x, y + off))

class FishtailModuleDrawer(StyledPilQRModuleDrawer):
    needs_neighbors = True
    
    def drawrect(self, box, is_active: "ActiveWithNeighbors"):
        if not is_active:
            return
            
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        
        cell = Image.new(
            self.img.mode,
            (fake_size, fake_size),
            self.img.paint_color,
        )
        draw = ImageDraw.Draw(cell)
        back_color = self.img.color_mask.back_color
        
        if not is_active.N:
            p1 = (0, 0)
            p2 = (fake_size // 2, fake_size // 4)
            p3 = (fake_size - 1, 0)
            draw.polygon([p1, p2, p3], fill=back_color)
            
        if not is_active.S:
            p1 = (0, fake_size - 1)
            p2 = (fake_size // 2, 3 * fake_size // 4)
            p3 = (fake_size - 1, fake_size - 1)
            draw.polygon([p1, p2, p3], fill=back_color)
            
        if not is_active.W:
            p1 = (0, 0)
            p2 = (fake_size // 4, fake_size // 2)
            p3 = (0, fake_size - 1)
            draw.polygon([p1, p2, p3], fill=back_color)
            
        if not is_active.E:
            p1 = (fake_size - 1, 0)
            p2 = (3 * fake_size // 4, fake_size // 2)
            p3 = (fake_size - 1, fake_size - 1)
            draw.polygon([p1, p2, p3], fill=back_color)
            
        cell_resized = cell.resize((box_size, box_size), Image.Resampling.LANCZOS)
        self.img._img.paste(cell_resized, (box[0][0], box[0][1]))

class SquircleModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.img_module = Image.new(
            self.img.mode,
            (fake_size, fake_size),
            self.img.color_mask.back_color,
        )
        draw = ImageDraw.Draw(self.img_module)
        
        cx = fake_size / 2
        cy = fake_size / 2
        rx = (fake_size - 2) / 2
        ry = (fake_size - 2) / 2
        n = 3.0
        pts = []
        for i in range(120):
            theta = i * 2 * math.pi / 120
            cos_t = math.cos(theta)
            sin_t = math.sin(theta)
            x = cx + rx * (abs(cos_t) ** (2/n)) * (1 if cos_t >= 0 else -1)
            y = cy + ry * (abs(sin_t) ** (2/n)) * (1 if sin_t >= 0 else -1)
            pts.append((x, y))
        draw.polygon(pts, fill=self.img.paint_color)
        self.img_module = self.img_module.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.img_module, (box[0][0], box[0][1]))

class HexagonModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.img_module = Image.new(
            self.img.mode,
            (fake_size, fake_size),
            self.img.color_mask.back_color,
        )
        draw = ImageDraw.Draw(self.img_module)
        
        cx = fake_size // 2
        r = fake_size // 2
        h = int(r * math.sqrt(3) / 2)
        
        p1 = (cx - r // 2, cx - h)
        p2 = (cx + r // 2, cx - h)
        p3 = (fake_size - 1, cx)
        p4 = (cx + r // 2, cx + h)
        p5 = (cx - r // 2, cx + h)
        p6 = (0, cx)
        
        draw.polygon([p1, p2, p3, p4, p5, p6], fill=self.img.paint_color)
        self.img_module = self.img_module.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.img_module, (box[0][0], box[0][1]))

class OctagonModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.img_module = Image.new(
            self.img.mode,
            (fake_size, fake_size),
            self.img.color_mask.back_color,
        )
        draw = ImageDraw.Draw(self.img_module)
        d = fake_size // 4
        pts = [
            (d, 0), (fake_size - 1 - d, 0),
            (fake_size - 1, d), (fake_size - 1, fake_size - 1 - d),
            (fake_size - 1 - d, fake_size - 1), (d, fake_size - 1),
            (0, fake_size - 1 - d), (0, d)
        ]
        draw.polygon(pts, fill=self.img.paint_color)
        self.img_module = self.img_module.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.img_module, (box[0][0], box[0][1]))

class GearDotModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.img_module = Image.new(
            self.img.mode,
            (fake_size, fake_size),
            self.img.color_mask.back_color,
        )
        draw = ImageDraw.Draw(self.img_module)
        s = float(fake_size)
        cx = s * 0.5
        cy = s * 0.5
        r_base = s * 0.41
        r_outer = s * 0.49
        pts = []
        for i in range(8):
            ang = i * (math.pi / 4.0)
            for dr, da in ((r_base, -0.21), (r_outer, -0.14), (r_outer, 0.14), (r_base, 0.21)):
                pts.append((cx + dr * math.cos(ang + da), cy + dr * math.sin(ang + da)))
        draw.polygon(pts, fill=self.img.paint_color)
        self.img_module = self.img_module.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.img_module, (box[0][0], box[0][1]))

class HourglassModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.img_module = Image.new(
            self.img.mode,
            (fake_size, fake_size),
            self.img.color_mask.back_color,
        )
        draw = ImageDraw.Draw(self.img_module)
        s = float(fake_size)
        pts = [
            (s * 0.06, s * 0.04),
            (s * 0.94, s * 0.04),
            (s * 0.64, s * 0.50),
            (s * 0.94, s * 0.96),
            (s * 0.06, s * 0.96),
            (s * 0.36, s * 0.50),
        ]
        draw.polygon(pts, fill=self.img.paint_color)
        self.img_module = self.img_module.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.img_module, (box[0][0], box[0][1]))

class PinwheelModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.img_module = Image.new(
            self.img.mode,
            (fake_size, fake_size),
            self.img.color_mask.back_color,
        )
        draw = ImageDraw.Draw(self.img_module)
        cx = fake_size // 2
        cy = fake_size // 2
        draw.polygon([(cx, cy), (cx, 0), (cx // 2, 0)], fill=self.img.paint_color)
        draw.polygon([(cx, cy), (fake_size - 1, cy), (fake_size - 1, cy // 2)], fill=self.img.paint_color)
        draw.polygon([(cx, cy), (cx, fake_size - 1), (cx + cx // 2, fake_size - 1)], fill=self.img.paint_color)
        draw.polygon([(cx, cy), (0, cy), (0, cy + cy // 2)], fill=self.img.paint_color)
        self.img_module = self.img_module.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.img_module, (box[0][0], box[0][1]))

class LeafDropletModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.img_module = Image.new(
            self.img.mode,
            (fake_size, fake_size),
            self.img.color_mask.back_color,
        )
        draw = ImageDraw.Draw(self.img_module)
        s = float(fake_size)
        cx, cy, r = 0.54 * s, 0.54 * s, 0.44 * s
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=self.img.paint_color)
        # Mathematically tangent leaf tip from (0.04, 0.04) to the circle
        tx, ty = 0.04 * s, 0.04 * s
        dx, dy = tx - cx, ty - cy
        dist = math.hypot(dx, dy)
        base_ang = math.atan2(dy, dx)
        alpha = math.acos(r / dist)
        p1 = (cx + r * math.cos(base_ang + alpha), cy + r * math.sin(base_ang + alpha))
        p2 = (cx + r * math.cos(base_ang - alpha), cy + r * math.sin(base_ang - alpha))
        draw.polygon([(tx, ty), p1, (cx, cy), p2], fill=self.img.paint_color)
        self.img_module = self.img_module.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.img_module, (box[0][0], box[0][1]))

class PillowModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.img_module = Image.new(
            self.img.mode,
            (fake_size, fake_size),
            self.img.color_mask.back_color,
        )
        draw = ImageDraw.Draw(self.img_module)
        s = float(fake_size)
        edges = [
            ((0.11 * s, 0.11 * s), (0.50 * s, -0.09 * s), (0.89 * s, 0.11 * s)),
            ((0.89 * s, 0.11 * s), (1.09 * s, 0.50 * s), (0.89 * s, 0.89 * s)),
            ((0.89 * s, 0.89 * s), (0.50 * s, 1.09 * s), (0.11 * s, 0.89 * s)),
            ((0.11 * s, 0.89 * s), (-0.09 * s, 0.50 * s), (0.11 * s, 0.11 * s)),
        ]
        pts = []
        steps = 16
        for p0, p1, p2 in edges:
            for i in range(steps):
                t = i / steps
                omt = 1.0 - t
                px = omt * omt * p0[0] + 2.0 * omt * t * p1[0] + t * t * p2[0]
                py = omt * omt * p0[1] + 2.0 * omt * t * p1[1] + t * t * p2[1]
                pts.append((px, py))
        draw.polygon(pts, fill=self.img.paint_color)
        self.img_module = self.img_module.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.img_module, (box[0][0], box[0][1]))

class QuadDotsModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.img_module = Image.new(
            self.img.mode,
            (fake_size, fake_size),
            self.img.color_mask.back_color,
        )
        draw = ImageDraw.Draw(self.img_module)
        s = float(fake_size)
        r = 0.23 * s
        for cx in (0.28 * s, 0.72 * s):
            for cy in (0.28 * s, 0.72 * s):
                draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=self.img.paint_color)
        core_r = 0.14 * s
        draw.ellipse([0.5 * s - core_r, 0.5 * s - core_r, 0.5 * s + core_r, 0.5 * s + core_r], fill=self.img.paint_color)
        self.img_module = self.img_module.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.img_module, (box[0][0], box[0][1]))

class TechChevronModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.img_module = Image.new(
            self.img.mode,
            (fake_size, fake_size),
            self.img.color_mask.back_color,
        )
        draw = ImageDraw.Draw(self.img_module)
        w = fake_size // 3
        draw.polygon([(0, 0), (fake_size - 1, 0), (fake_size - 1, w), (w, w), (w, fake_size - 1), (0, fake_size - 1)], fill=self.img.paint_color)
        self.img_module = self.img_module.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.img_module, (box[0][0], box[0][1]))

class SparkleModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.img_module = Image.new(
            self.img.mode,
            (fake_size, fake_size),
            self.img.color_mask.back_color,
        )
        draw = ImageDraw.Draw(self.img_module)
        draw.rectangle([0, 0, fake_size, fake_size], fill=self.img.paint_color)
        r = int(fake_size * 0.47)
        draw.ellipse([-r, -r, r, r], fill=self.img.color_mask.back_color)
        draw.ellipse([fake_size - r, -r, fake_size + r, r], fill=self.img.color_mask.back_color)
        draw.ellipse([-r, fake_size - r, r, fake_size + r], fill=self.img.color_mask.back_color)
        draw.ellipse([fake_size - r, fake_size - r, fake_size + r, fake_size + r], fill=self.img.color_mask.back_color)
        self.img_module = self.img_module.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.img_module, (box[0][0], box[0][1]))

class MedicalCrossModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.img_module = Image.new(self.img.mode, (fake_size, fake_size), self.img.color_mask.back_color)
        draw = ImageDraw.Draw(self.img_module)
        thickness = int(fake_size * 0.4)
        margin = int(fake_size * 0.15)
        mid = fake_size // 2
        draw.rectangle([margin, mid - thickness//2, fake_size - margin, mid + thickness//2], fill=self.img.paint_color)
        draw.rectangle([mid - thickness//2, margin, mid + thickness//2, fake_size - margin], fill=self.img.paint_color)
        self.img_module = self.img_module.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.img_module, (box[0][0], box[0][1]))

class NetworkNodesModuleDrawer(StyledPilQRModuleDrawer):
    needs_neighbors = True

    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        self.box_size = self.img.box_size
        self.fake_size = self.box_size * ANTIALIASING_FACTOR
        self.images = {}
        for n in (False, True):
            for e in (False, True):
                for s in (False, True):
                    for w in (False, True):
                        self.images[(n, e, s, w)] = self._create_module(n, e, s, w)

    def _create_module(self, n, e, s, w):
        sz = float(self.fake_size)
        base = Image.new(self.img.mode, (self.fake_size, self.fake_size), self.img.color_mask.back_color)
        draw = ImageDraw.Draw(base)
        fg = self.img.paint_color
        mid = sz * 0.5
        arm_half = sz * 0.14
        if n:
            draw.rectangle([mid - arm_half, 0, mid + arm_half, mid], fill=fg)
        if s:
            draw.rectangle([mid - arm_half, mid, mid + arm_half, sz], fill=fg)
        if e:
            draw.rectangle([mid, mid - arm_half, sz, mid + arm_half], fill=fg)
        if w:
            draw.rectangle([0, mid - arm_half, mid, mid + arm_half], fill=fg)
        node_r = sz * 0.39
        draw.ellipse([mid - node_r, mid - node_r, mid + node_r, mid + node_r], fill=fg)
        return base.resize((self.box_size, self.box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: "ActiveWithNeighbors"):
        if not is_active:
            return
        img = self.images[(bool(is_active.N), bool(is_active.E), bool(is_active.S), bool(is_active.W))]
        self.img._img.paste(img, (box[0][0], box[0][1]))

class SleekDashModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.img_module = Image.new(
            self.img.mode,
            (fake_size, fake_size),
            self.img.color_mask.back_color,
        )
        draw = ImageDraw.Draw(self.img_module)
        h = fake_size // 4
        draw.rounded_rectangle([0, fake_size // 2 - h // 2, fake_size - 1, fake_size // 2 + h // 2], radius=max(1, h//2), fill=self.img.paint_color)
        self.img_module = self.img_module.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.img_module, (box[0][0], box[0][1]))

class MinimalDotsModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.shape = Image.new(self.img.mode, (fake_size, fake_size), self.img.color_mask.back_color)
        draw = ImageDraw.Draw(self.shape)
        padding = fake_size // 4
        draw.ellipse((padding, padding, fake_size - padding - 1, fake_size - padding - 1), fill=self.img.paint_color)
        self.shape = self.shape.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.shape, (box[0][0], box[0][1]))

class HollowDotsModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.shape = Image.new(self.img.mode, (fake_size, fake_size), self.img.color_mask.back_color)
        draw = ImageDraw.Draw(self.shape)
        w = max(1, fake_size // 10)
        padding = fake_size // 8
        draw.ellipse((padding, padding, fake_size - padding - 1, fake_size - padding - 1), outline=self.img.paint_color, width=w)
        self.shape = self.shape.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.shape, (box[0][0], box[0][1]))

class CrossstitchModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.shape = Image.new(self.img.mode, (fake_size, fake_size), self.img.color_mask.back_color)
        draw = ImageDraw.Draw(self.shape)
        w = max(2, int(fake_size * 0.28))
        p = int(fake_size * 0.08)
        draw.line((p, p, fake_size - p, fake_size - p), fill=self.img.paint_color, width=w)
        draw.line((fake_size - p, p, p, fake_size - p), fill=self.img.paint_color, width=w)
        self.shape = self.shape.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.shape, (box[0][0], box[0][1]))

class PixelArtModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.shape = Image.new(self.img.mode, (fake_size, fake_size), self.img.color_mask.back_color)
        draw = ImageDraw.Draw(self.shape)
        m = int(fake_size * 0.06)
        draw.rectangle((m, m, fake_size - m - 1, fake_size - m - 1), fill=self.img.paint_color)
        g1 = int(fake_size * 0.20)
        g2 = int(fake_size * 0.38)
        draw.rectangle((g1, g1, g2, g2), fill=self.img.color_mask.back_color)
        self.shape = self.shape.resize((box_size, box_size), Image.Resampling.NEAREST)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.shape, (box[0][0], box[0][1]))

class DiagonalStripeModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.shape = Image.new(self.img.mode, (fake_size, fake_size), self.img.color_mask.back_color)
        draw = ImageDraw.Draw(self.shape)
        t = int(fake_size * 0.30)
        pts = [
            (0, fake_size - t),
            (fake_size - t, 0),
            (fake_size - 1, 0),
            (fake_size - 1, t),
            (t, fake_size - 1),
            (0, fake_size - 1),
        ]
        draw.polygon(pts, fill=self.img.paint_color)
        self.shape = self.shape.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.shape, (box[0][0], box[0][1]))

class HorizontalSlashModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.shape = Image.new(self.img.mode, (fake_size, fake_size), self.img.color_mask.back_color)
        draw = ImageDraw.Draw(self.shape)
        h = fake_size // 3
        cy = fake_size // 2
        draw.rectangle((0, cy - h//2, fake_size - 1, cy + h//2), fill=self.img.paint_color)
        self.shape = self.shape.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.shape, (box[0][0], box[0][1]))

class VerticalSlashModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.shape = Image.new(self.img.mode, (fake_size, fake_size), self.img.color_mask.back_color)
        draw = ImageDraw.Draw(self.shape)
        w = fake_size // 3
        cx = fake_size // 2
        draw.rectangle((cx - w//2, 0, cx + w//2, fake_size - 1), fill=self.img.paint_color)
        self.shape = self.shape.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.shape, (box[0][0], box[0][1]))

class TriangleMosaicModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        self.box_size = self.img.box_size
        fake_size = self.box_size * ANTIALIASING_FACTOR
        p = int(fake_size * 0.04)

        up_img = Image.new(self.img.mode, (fake_size, fake_size), self.img.color_mask.back_color)
        ImageDraw.Draw(up_img).polygon(
            [(fake_size // 2, p), (fake_size - p, fake_size - p), (p, fake_size - p)],
            fill=self.img.paint_color,
        )
        self.tri_up = up_img.resize((self.box_size, self.box_size), Image.Resampling.LANCZOS)

        down_img = Image.new(self.img.mode, (fake_size, fake_size), self.img.color_mask.back_color)
        ImageDraw.Draw(down_img).polygon(
            [(p, p), (fake_size - p, p), (fake_size // 2, fake_size - p)],
            fill=self.img.paint_color,
        )
        self.tri_down = down_img.resize((self.box_size, self.box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            col = box[0][0] // self.box_size
            row = box[0][1] // self.box_size
            shape = self.tri_up if (row + col) % 2 == 0 else self.tri_down
            self.img._img.paste(shape, (box[0][0], box[0][1]))

class MoonCrescentModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.shape = Image.new(self.img.mode, (fake_size, fake_size), self.img.color_mask.back_color)
        draw = ImageDraw.Draw(self.shape)
        p = fake_size // 6
        draw.ellipse((p, p, fake_size - p, fake_size - p), fill=self.img.paint_color)
        offset = fake_size // 4
        draw.ellipse((p + offset, p - offset//2, fake_size - p + offset, fake_size - p - offset//2), fill=self.img.color_mask.back_color)
        self.shape = self.shape.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.shape, (box[0][0], box[0][1]))

class LiquidDropModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        box_size = self.img.box_size
        fake_size = box_size * ANTIALIASING_FACTOR
        self.shape = Image.new(self.img.mode, (fake_size, fake_size), self.img.color_mask.back_color)
        draw = ImageDraw.Draw(self.shape)
        cx = fake_size // 2
        cy_circle = fake_size - fake_size // 3
        r = fake_size // 3
        draw.ellipse((cx - r, cy_circle - r, cx + r, cy_circle + r), fill=self.img.paint_color)
        pts = [(cx, fake_size // 6), (cx - r, cy_circle), (cx + r, cy_circle)]
        draw.polygon(pts, fill=self.img.paint_color)
        self.shape = self.shape.resize((box_size, box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if is_active:
            self.img._img.paste(self.shape, (box[0][0], box[0][1]))

class SwallowtailModuleDrawer(StyledPilQRModuleDrawer):
    needs_neighbors = True
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        self.corner_width = max(1, (self.img.box_size + 1) // 2)
        self.setup_corners()
        
    def setup_corners(self):
        mode = self.img.mode
        back_color = self.img.color_mask.back_color
        front_color = self.img.paint_color
        self.SQUARE = Image.new(mode, (self.corner_width, self.corner_width), front_color)
        
        fake_width = self.corner_width * ANTIALIASING_FACTOR
        base = Image.new(mode, (fake_width, fake_width), front_color)
        base_draw = ImageDraw.Draw(base)
        
        fw2 = int(fake_width * 0.7)
        fw4 = int(fake_width * 0.5)
        # Subtract an inward V-shape at the top-left corner
        base_draw.polygon([(0, 0), (fw2, 0), (fw4, fw4), (0, fw2)], fill=back_color)
        
        self.NW_CORNER = base.resize((self.corner_width, self.corner_width), Image.Resampling.LANCZOS)
        self.SW_CORNER = self.NW_CORNER.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        self.SE_CORNER = self.NW_CORNER.transpose(Image.Transpose.ROTATE_180)
        self.NE_CORNER = self.NW_CORNER.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        
    def drawrect(self, box, is_active: "ActiveWithNeighbors"):
        if not is_active: return
        nw_exposed = not is_active.W and not is_active.N
        ne_exposed = not is_active.N and not is_active.E
        se_exposed = not is_active.E and not is_active.S
        sw_exposed = not is_active.S and not is_active.W
        
        nw = self.NW_CORNER if nw_exposed else self.SQUARE
        ne = self.NE_CORNER if ne_exposed else self.SQUARE
        se = self.SE_CORNER if se_exposed else self.SQUARE
        sw = self.SW_CORNER if sw_exposed else self.SQUARE
        
        x, y = box[0]
        off = self.img.box_size - self.corner_width
        self.img._img.paste(nw, (x, y))
        self.img._img.paste(ne, (x + off, y))
        self.img._img.paste(se, (x + off, y + off))
        self.img._img.paste(sw, (x, y + off))

class ShieldConnectModuleDrawer(StyledPilQRModuleDrawer):
    needs_neighbors = True
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        self.corner_width = max(1, (self.img.box_size + 1) // 2)
        self.setup_corners()
        
    def setup_corners(self):
        mode = self.img.mode
        back_color = self.img.color_mask.back_color
        front_color = self.img.paint_color
        self.SQUARE = Image.new(mode, (self.corner_width, self.corner_width), front_color)
        
        fake_width = self.corner_width * ANTIALIASING_FACTOR
        
        # Rounded Corner Base (Top)
        rnd_base = Image.new(mode, (fake_width, fake_width), back_color)
        rnd_draw = ImageDraw.Draw(rnd_base)
        rnd_draw.pieslice([0, 0, fake_width*2, fake_width*2], 180, 270, fill=front_color)
        rnd_corner = rnd_base.resize((self.corner_width, self.corner_width), Image.Resampling.LANCZOS)
        
        # Bevel Corner Base (Bottom)
        bvl_base = Image.new(mode, (fake_width, fake_width), back_color)
        bvl_draw = ImageDraw.Draw(bvl_base)
        bvl_draw.polygon([(fake_width-1, 0), (fake_width-1, fake_width-1), (0, fake_width-1)], fill=front_color)
        bvl_corner = bvl_base.resize((self.corner_width, self.corner_width), Image.Resampling.LANCZOS)
        
        self.NW_CORNER = rnd_corner
        self.NE_CORNER = rnd_corner.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        self.SW_CORNER = bvl_corner.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        self.SE_CORNER = bvl_corner.transpose(Image.Transpose.ROTATE_180)
        
    def drawrect(self, box, is_active: "ActiveWithNeighbors"):
        if not is_active: return
        nw_exposed = not is_active.W and not is_active.N
        ne_exposed = not is_active.N and not is_active.E
        se_exposed = not is_active.E and not is_active.S
        sw_exposed = not is_active.S and not is_active.W
        
        nw = self.NW_CORNER if nw_exposed else self.SQUARE
        ne = self.NE_CORNER if ne_exposed else self.SQUARE
        se = self.SE_CORNER if se_exposed else self.SQUARE
        sw = self.SW_CORNER if sw_exposed else self.SQUARE
        
        x, y = box[0]
        off = self.img.box_size - self.corner_width
        self.img._img.paste(nw, (x, y))
        self.img._img.paste(ne, (x + off, y))
        self.img._img.paste(se, (x + off, y + off))
        self.img._img.paste(sw, (x, y + off))

class LeafConnectModuleDrawer(StyledPilQRModuleDrawer):
    needs_neighbors = True
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        self.corner_width = max(1, (self.img.box_size + 1) // 2)
        self.setup_corners()
        
    def setup_corners(self):
        mode = self.img.mode
        back_color = self.img.color_mask.back_color
        front_color = self.img.paint_color
        self.SQUARE = Image.new(mode, (self.corner_width, self.corner_width), front_color)
        
        fake_width = self.corner_width * ANTIALIASING_FACTOR
        
        # Rounded Corner Base
        rnd_base = Image.new(mode, (fake_width, fake_width), back_color)
        rnd_draw = ImageDraw.Draw(rnd_base)
        rnd_draw.pieslice([0, 0, fake_width*2, fake_width*2], 180, 270, fill=front_color)
        rnd_corner = rnd_base.resize((self.corner_width, self.corner_width), Image.Resampling.LANCZOS)
        
        # Scalloped Corner Base
        scl_base = Image.new(mode, (fake_width, fake_width), front_color)
        scl_draw = ImageDraw.Draw(scl_base)
        
        # We need to subtract a circle exactly like Scalloped does
        radius = int(fake_width * 0.9)
        scl_draw.pieslice([-radius, -radius, radius, radius], 0, 360, fill=back_color)
        scl_corner = scl_base.resize((self.corner_width, self.corner_width), Image.Resampling.LANCZOS)
        
        # TL/BR = Rounded, TR/BL = Scalloped
        self.NW_CORNER = rnd_corner
        self.SE_CORNER = rnd_corner.transpose(Image.Transpose.ROTATE_180)
        self.NE_CORNER = scl_corner.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        self.SW_CORNER = scl_corner.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        
    def drawrect(self, box, is_active: "ActiveWithNeighbors"):
        if not is_active: return
        nw_exposed = not is_active.W and not is_active.N
        ne_exposed = not is_active.N and not is_active.E
        se_exposed = not is_active.E and not is_active.S
        sw_exposed = not is_active.S and not is_active.W
        
        nw = self.NW_CORNER if nw_exposed else self.SQUARE
        ne = self.NE_CORNER if ne_exposed else self.SQUARE
        se = self.SE_CORNER if se_exposed else self.SQUARE
        sw = self.SW_CORNER if sw_exposed else self.SQUARE
        
        x, y = box[0]
        off = self.img.box_size - self.corner_width
        self.img._img.paste(nw, (x, y))
        self.img._img.paste(ne, (x + off, y))
        self.img._img.paste(se, (x + off, y + off))
        self.img._img.paste(sw, (x, y + off))

class CircuitBridgeModuleDrawer(StyledPilQRModuleDrawer):
    needs_neighbors = True
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        self.box_size = self.img.box_size
        self.fake_size = self.box_size * ANTIALIASING_FACTOR
        self.images = {}
        for n in [False, True]:
            for e in [False, True]:
                for s in [False, True]:
                    for w in [False, True]:
                        self.images[(n, e, s, w)] = self._create_module(n, e, s, w)

    def _create_module(self, n, e, s, w):
        base = Image.new(self.img.mode, (self.fake_size, self.fake_size), self.img.color_mask.back_color)
        draw = ImageDraw.Draw(base)
        
        # Center square (60% size)
        c_min = self.fake_size * 0.2
        c_max = self.fake_size * 0.8
        draw.rectangle([c_min, c_min, c_max, c_max], fill=self.img.paint_color)
        
        # Bridges (40% width)
        b_min = self.fake_size * 0.3
        b_max = self.fake_size * 0.7
        
        if n: draw.rectangle([b_min, 0, b_max, c_min], fill=self.img.paint_color)
        if s: draw.rectangle([b_min, c_max, b_max, self.fake_size], fill=self.img.paint_color)
        if e: draw.rectangle([c_max, b_min, self.fake_size, b_max], fill=self.img.paint_color)
        if w: draw.rectangle([0, b_min, c_min, b_max], fill=self.img.paint_color)
        
        return base.resize((self.box_size, self.box_size), Image.Resampling.LANCZOS)
        
    def drawrect(self, box, is_active: "ActiveWithNeighbors"):
        if not is_active: return
        img = self.images[(bool(is_active.N), bool(is_active.E), bool(is_active.S), bool(is_active.W))]
        self.img._img.paste(img, (box[0][0], box[0][1]))

class BlockBridgeModuleDrawer(StyledPilQRModuleDrawer):
    needs_neighbors = True
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        self.box_size = self.img.box_size
        self.fake_size = self.box_size * ANTIALIASING_FACTOR
        self.images = {}
        for n in [False, True]:
            for e in [False, True]:
                for s in [False, True]:
                    for w in [False, True]:
                        self.images[(n, e, s, w)] = self._create_module(n, e, s, w)

    def _create_module(self, n, e, s, w):
        base = Image.new(self.img.mode, (self.fake_size, self.fake_size), self.img.color_mask.back_color)
        draw = ImageDraw.Draw(base)
        
        # Center square (80% size)
        c_min = self.fake_size * 0.1
        c_max = self.fake_size * 0.9
        draw.rectangle([c_min, c_min, c_max, c_max], fill=self.img.paint_color)
        
        # Bridges (60% width)
        b_min = self.fake_size * 0.2
        b_max = self.fake_size * 0.8
        
        if n: draw.rectangle([b_min, 0, b_max, c_min], fill=self.img.paint_color)
        if s: draw.rectangle([b_min, c_max, b_max, self.fake_size], fill=self.img.paint_color)
        if e: draw.rectangle([c_max, b_min, self.fake_size, b_max], fill=self.img.paint_color)
        if w: draw.rectangle([0, b_min, c_min, b_max], fill=self.img.paint_color)
        
        return base.resize((self.box_size, self.box_size), Image.Resampling.LANCZOS)
        
    def drawrect(self, box, is_active: "ActiveWithNeighbors"):
        if not is_active: return
        img = self.images[(bool(is_active.N), bool(is_active.E), bool(is_active.S), bool(is_active.W))]
        self.img._img.paste(img, (box[0][0], box[0][1]))

class TiltedSquaresModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        self.box_size = self.img.box_size
        fake_size = self.box_size * ANTIALIASING_FACTOR
        half = (fake_size * 0.80) / 2.0
        cx = fake_size / 2.0
        cy = fake_size / 2.0
        self.rotated_squares = {}
        for deg in range(-15, 16):
            rad = math.radians(deg)
            cos_a = math.cos(rad)
            sin_a = math.sin(rad)
            corners = [(-half, -half), (half, -half), (half, half), (-half, half)]
            pts = [
                (cx + px * cos_a - py * sin_a, cy + px * sin_a + py * cos_a)
                for px, py in corners
            ]
            base = Image.new(self.img.mode, (fake_size, fake_size), self.img.color_mask.back_color)
            draw = ImageDraw.Draw(base)
            draw.polygon(pts, fill=self.img.paint_color)
            self.rotated_squares[deg] = base.resize((self.box_size, self.box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: bool):
        if not is_active:
            return
        col = box[0][0] // self.box_size
        row = box[0][1] // self.box_size
        h = math.sin(col * 12.9898 + row * 78.233) * 43758.5453
        frac = h - math.floor(h)
        deg = round((frac * 2.0 - 1.0) * 15)
        self.img._img.paste(self.rotated_squares[deg], (box[0][0], box[0][1]))

class RibbonConnectModuleDrawer(StyledPilQRModuleDrawer):
    needs_neighbors = True

    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        self.box_size = self.img.box_size
        self.fake_size = self.box_size * ANTIALIASING_FACTOR
        self.images = {}
        for n in [False, True]:
            for e in [False, True]:
                for s in [False, True]:
                    for w in [False, True]:
                        self.images[(n, e, s, w)] = self._create_module(n, e, s, w)

    def _create_module(self, n, e, s, w):
        fs = self.fake_size
        cell = Image.new(self.img.mode, (fs, fs), self.img.paint_color)
        count = int(n) + int(e) + int(s) + int(w)
        if count != 1:
            return cell.resize((self.box_size, self.box_size), Image.Resampling.LANCZOS)

        draw = ImageDraw.Draw(cell)
        back_color = self.img.color_mask.back_color
        d = int(fs * 0.42)
        if s:  # Top end-cap
            draw.polygon([(0, 0), (fs // 2, d), (fs - 1, 0)], fill=back_color)
        elif n:  # Bottom end-cap
            draw.polygon([(0, fs - 1), (fs // 2, fs - d), (fs - 1, fs - 1)], fill=back_color)
        elif e:  # Left end-cap
            draw.polygon([(0, 0), (d, fs // 2), (0, fs - 1)], fill=back_color)
        elif w:  # Right end-cap
            draw.polygon([(fs - 1, 0), (fs - d, fs // 2), (fs - 1, fs - 1)], fill=back_color)
        return cell.resize((self.box_size, self.box_size), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: "ActiveWithNeighbors"):
        if not is_active:
            return
        img = self.images[(bool(is_active.N), bool(is_active.E), bool(is_active.S), bool(is_active.W))]
        self.img._img.paste(img, (box[0][0], box[0][1]))

class CalligraphicWaveModuleDrawer(StyledPilQRModuleDrawer):
    needs_neighbors = True

    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        self.bs = self.img.box_size
        self.fs = self.bs * ANTIALIASING_FACTOR
        bc, fc = self.img.color_mask.back_color, self.img.paint_color
        mode = self.img.mode

        iso = Image.new(mode, (self.fs, self.fs), bc)
        p = int(self.fs * 0.12)
        ImageDraw.Draw(iso).ellipse([p, p, self.fs - p, self.fs - p], fill=fc)
        self.ISO_CIRCLE = iso.resize((self.bs, self.bs), Image.Resampling.LANCZOS)

        self.SQ = Image.new(mode, (self.bs, self.bs), fc)

        q_se = Image.new(mode, (self.fs, self.fs), bc)
        ImageDraw.Draw(q_se).pieslice([0, 0, self.fs * 2, self.fs * 2], 180, 270, fill=fc)
        self.Q_SE = q_se.resize((self.bs, self.bs), Image.Resampling.LANCZOS)
        self.Q_SW = self.Q_SE.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        self.Q_NE = self.Q_SE.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        self.Q_NW = self.Q_SE.transpose(Image.Transpose.ROTATE_180)

        claw_e = Image.new(mode, (self.fs, self.fs), bc)
        d = ImageDraw.Draw(claw_e)
        d.pieslice([0, 0, self.fs * 2, self.fs * 2], 180, 270, fill=fc)
        pts = [(0.0, float(self.fs))]
        p0 = (0.0, self.fs * 0.94)
        p1 = (self.fs * 0.35, self.fs * 0.85)
        p2 = (self.fs * 0.72, float(self.fs))
        pts.append(p0)
        for i in range(1, 21):
            t = i / 20.0
            mt = 1.0 - t
            pts.append((
                mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0],
                mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1],
            ))
        pts.append((float(self.fs), float(self.fs)))
        d.polygon(pts, fill=bc)
        self.CLAW_E = claw_e.resize((self.bs, self.bs), Image.Resampling.LANCZOS)
        self.CLAW_W = self.CLAW_E.transpose(Image.Transpose.ROTATE_180)
        self.CLAW_S = self.CLAW_E.transpose(Image.Transpose.ROTATE_270)
        self.CLAW_N = self.CLAW_E.transpose(Image.Transpose.ROTATE_90)

    def drawrect(self, box, is_active: "ActiveWithNeighbors"):
        if not is_active:
            return
        x, y = box[0]
        n, e, s, w = bool(is_active.N), bool(is_active.E), bool(is_active.S), bool(is_active.W)
        cnt = n + e + s + w

        if cnt == 0:
            self.img._img.paste(self.ISO_CIRCLE, (x, y))
        elif cnt == 1:
            if e: self.img._img.paste(self.CLAW_E, (x, y))
            elif w: self.img._img.paste(self.CLAW_W, (x, y))
            elif s: self.img._img.paste(self.CLAW_S, (x, y))
            elif n: self.img._img.paste(self.CLAW_N, (x, y))
        elif cnt == 2:
            if e and s: self.img._img.paste(self.Q_SE, (x, y))
            elif w and s: self.img._img.paste(self.Q_SW, (x, y))
            elif w and n: self.img._img.paste(self.Q_NW, (x, y))
            elif e and n: self.img._img.paste(self.Q_NE, (x, y))
            else: self.img._img.paste(self.SQ, (x, y))
        else:
            self.img._img.paste(self.SQ, (x, y))

class InkNibModuleDrawer(StyledPilQRModuleDrawer):
    needs_neighbors = True

    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        self.bs = self.img.box_size
        self.fs = self.bs * ANTIALIASING_FACTOR
        bc, fc = self.img.color_mask.back_color, self.img.paint_color
        mode = self.img.mode

        def quad(a, b, c):
            res = []
            for i in range(11):
                t = i / 10.0
                mt = 1.0 - t
                res.append((mt*mt*a[0] + 2*mt*t*b[0] + t*t*c[0], mt*mt*a[1] + 2*mt*t*b[1] + t*t*c[1]))
            return res

        cx, cy = self.fs / 2.0, self.fs / 2.0
        v_w = self.fs * 0.84
        h_h = self.fs * 0.50
        self.images = {}

        for n in (False, True):
            for e in (False, True):
                for s in (False, True):
                    for w in (False, True):
                        im = Image.new(mode, (self.fs, self.fs), bc)
                        d = ImageDraw.Draw(im)
                        cnt = n + e + s + w
                        if cnt == 0:
                            pts = (quad((self.fs * 0.24, self.fs * 0.12), (self.fs * 0.84, self.fs * 0.08), (self.fs * 0.88, self.fs * 0.46))
                                   + quad((self.fs * 0.88, self.fs * 0.46), (self.fs * 0.88, self.fs * 0.88), (self.fs * 0.44, self.fs * 0.88))
                                   + quad((self.fs * 0.44, self.fs * 0.88), (self.fs * 0.12, self.fs * 0.86), (self.fs * 0.14, self.fs * 0.42)))
                            d.polygon(pts, fill=fc)
                        elif cnt == 1:
                            if n:
                                pts = [(cx - v_w / 2, 0), (cx + v_w / 2, 0), (cx + v_w / 2, self.fs * 0.64), (cx - v_w / 2, self.fs * 0.94)]
                            elif s:
                                pts = [(cx - v_w / 2, self.fs * 0.36), (cx + v_w / 2, self.fs * 0.06), (cx + v_w / 2, self.fs), (cx - v_w / 2, self.fs)]
                            elif w:
                                pts = [(0, cy - h_h / 2), (self.fs * 0.94, cy - h_h / 2), (self.fs * 0.66, cy + h_h / 2), (0, cy + h_h / 2)]
                            else:
                                pts = [(self.fs * 0.34, cy - h_h / 2), (self.fs, cy - h_h / 2), (self.fs, cy + h_h / 2), (self.fs * 0.06, cy + h_h / 2)]
                            d.polygon(pts, fill=fc)
                        else:
                            d.rounded_rectangle([cx - v_w / 2, cy - h_h / 2, cx + v_w / 2, cy + h_h / 2], radius=self.fs * 0.08, fill=fc)
                            if n: d.rectangle([cx - v_w / 2, 0, cx + v_w / 2, self.fs * 0.55], fill=fc)
                            if s: d.rectangle([cx - v_w / 2, cy - self.fs * 0.05, cx + v_w / 2, self.fs], fill=fc)
                            if w: d.rectangle([0, cy - h_h / 2, self.fs * 0.55, cy + h_h / 2], fill=fc)
                            if e: d.rectangle([cx - self.fs * 0.05, cy - h_h / 2, self.fs, cy + h_h / 2], fill=fc)
                        self.images[(n, e, s, w)] = im.resize((self.bs, self.bs), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: "ActiveWithNeighbors"):
        if not is_active:
            return
        img = self.images[(bool(is_active.N), bool(is_active.E), bool(is_active.S), bool(is_active.W))]
        self.img._img.paste(img, (box[0][0], box[0][1]))


class PetalSwirlModuleDrawer(StyledPilQRModuleDrawer):
    needs_neighbors = True

    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        self.bs = self.img.box_size
        self.fs = self.bs * ANTIALIASING_FACTOR
        bc, fc = self.img.color_mask.back_color, self.img.paint_color
        mode = self.img.mode

        iso = Image.new(mode, (self.fs, self.fs), bc)
        p = int(self.fs * 0.12)
        ImageDraw.Draw(iso).ellipse([p, p, self.fs - p, self.fs - p], fill=fc)
        self.ISO = iso.resize((self.bs, self.bs), Image.Resampling.LANCZOS)
        self.SQ = Image.new(mode, (self.bs, self.bs), fc)

        q_se = Image.new(mode, (self.fs, self.fs), bc)
        ImageDraw.Draw(q_se).pieslice([0, 0, self.fs * 2, self.fs * 2], 180, 270, fill=fc)
        self.Q_SE = q_se.resize((self.bs, self.bs), Image.Resampling.LANCZOS)
        self.Q_SW = self.Q_SE.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        self.Q_NE = self.Q_SE.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        self.Q_NW = self.Q_SE.transpose(Image.Transpose.ROTATE_180)

        leaf_e = Image.new(mode, (self.fs, self.fs), bc)
        pts = [(float(self.fs), 0.0)]
        for i in range(1, 21):
            t = i / 20.0
            mt = 1.0 - t
            pts.append((mt * mt * self.fs + 2 * mt * t * (self.fs * 0.40), t * t * (self.fs * 0.5)))
        for i in range(1, 21):
            t = i / 20.0
            mt = 1.0 - t
            pts.append((2 * mt * t * (self.fs * 0.40) + t * t * self.fs, mt * mt * (self.fs * 0.5) + 2 * mt * t * self.fs + t * t * self.fs))
        ImageDraw.Draw(leaf_e).polygon(pts, fill=fc)
        self.LEAF_E = leaf_e.resize((self.bs, self.bs), Image.Resampling.LANCZOS)
        self.LEAF_W = self.LEAF_E.transpose(Image.Transpose.ROTATE_180)
        self.LEAF_S = self.LEAF_E.transpose(Image.Transpose.ROTATE_270)
        self.LEAF_N = self.LEAF_E.transpose(Image.Transpose.ROTATE_90)

    def drawrect(self, box, is_active: "ActiveWithNeighbors"):
        if not is_active:
            return
        x, y = box[0]
        n, e, s, w = bool(is_active.N), bool(is_active.E), bool(is_active.S), bool(is_active.W)
        cnt = n + e + s + w
        if cnt == 0:
            self.img._img.paste(self.ISO, (x, y))
        elif cnt == 1:
            if e: self.img._img.paste(self.LEAF_E, (x, y))
            elif w: self.img._img.paste(self.LEAF_W, (x, y))
            elif s: self.img._img.paste(self.LEAF_S, (x, y))
            elif n: self.img._img.paste(self.LEAF_N, (x, y))
        elif cnt == 2:
            if e and s: self.img._img.paste(self.Q_SE, (x, y))
            elif w and s: self.img._img.paste(self.Q_SW, (x, y))
            elif w and n: self.img._img.paste(self.Q_NW, (x, y))
            elif e and n: self.img._img.paste(self.Q_NE, (x, y))
            else: self.img._img.paste(self.SQ, (x, y))
        else:
            self.img._img.paste(self.SQ, (x, y))


class WaveCrestModuleDrawer(StyledPilQRModuleDrawer):
    needs_neighbors = True

    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        self.bs = self.img.box_size
        self.fs = self.bs * ANTIALIASING_FACTOR
        bc, fc = self.img.color_mask.back_color, self.img.paint_color
        mode = self.img.mode

        iso = Image.new(mode, (self.fs, self.fs), bc)
        p = int(self.fs * 0.12)
        ImageDraw.Draw(iso).ellipse([p, p, self.fs - p, self.fs - p], fill=fc)
        self.ISO = iso.resize((self.bs, self.bs), Image.Resampling.LANCZOS)
        self.SQ = Image.new(mode, (self.bs, self.bs), fc)

        q_se = Image.new(mode, (self.fs, self.fs), bc)
        ImageDraw.Draw(q_se).pieslice([0, 0, self.fs * 2, self.fs * 2], 180, 270, fill=fc)
        self.Q_SE = q_se.resize((self.bs, self.bs), Image.Resampling.LANCZOS)
        self.Q_NW = self.Q_SE.transpose(Image.Transpose.ROTATE_180)

        c_sw = Image.new(mode, (self.fs, self.fs), fc)
        r_c = int(self.fs * 0.72)
        ImageDraw.Draw(c_sw).pieslice([self.fs - r_c, -r_c, self.fs + r_c, r_c], 90, 180, fill=bc)
        self.C_SW = c_sw.resize((self.bs, self.bs), Image.Resampling.LANCZOS)
        self.C_NE = self.C_SW.transpose(Image.Transpose.ROTATE_180)

        crest_e = Image.new(mode, (self.fs, self.fs), bc)
        d = ImageDraw.Draw(crest_e)
        d.pieslice([0, 0, self.fs * 2, self.fs * 2], 180, 270, fill=fc)
        pts = [(0.0, float(self.fs)), (0.0, self.fs * 0.85)]
        p0, p1, p2 = (0.0, self.fs * 0.85), (self.fs * 0.40, self.fs * 0.62), (self.fs * 0.85, float(self.fs))
        for i in range(1, 21):
            t = i / 20.0
            mt = 1.0 - t
            pts.append((mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0], mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1]))
        pts.append((float(self.fs), float(self.fs)))
        d.polygon(pts, fill=bc)
        self.CREST_E = crest_e.resize((self.bs, self.bs), Image.Resampling.LANCZOS)
        self.CREST_W = self.CREST_E.transpose(Image.Transpose.ROTATE_180)
        self.CREST_S = self.CREST_E.transpose(Image.Transpose.ROTATE_270)
        self.CREST_N = self.CREST_E.transpose(Image.Transpose.ROTATE_90)

    def drawrect(self, box, is_active: "ActiveWithNeighbors"):
        if not is_active:
            return
        x, y = box[0]
        n, e, s, w = bool(is_active.N), bool(is_active.E), bool(is_active.S), bool(is_active.W)
        cnt = n + e + s + w
        if cnt == 0:
            self.img._img.paste(self.ISO, (x, y))
        elif cnt == 1:
            if e: self.img._img.paste(self.CREST_E, (x, y))
            elif w: self.img._img.paste(self.CREST_W, (x, y))
            elif s: self.img._img.paste(self.CREST_S, (x, y))
            elif n: self.img._img.paste(self.CREST_N, (x, y))
        elif cnt == 2:
            if e and s: self.img._img.paste(self.Q_SE, (x, y))
            elif w and n: self.img._img.paste(self.Q_NW, (x, y))
            elif w and s: self.img._img.paste(self.C_SW, (x, y))
            elif e and n: self.img._img.paste(self.C_NE, (x, y))
            else: self.img._img.paste(self.SQ, (x, y))
        else:
            self.img._img.paste(self.SQ, (x, y))


class GothicArchModuleDrawer(StyledPilQRModuleDrawer):
    needs_neighbors = True

    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        self.bs = self.img.box_size
        self.fs = self.bs * ANTIALIASING_FACTOR
        bc, fc = self.img.color_mask.back_color, self.img.paint_color
        mode = self.img.mode

        iso = Image.new(mode, (self.fs, self.fs), bc)
        p = int(self.fs * 0.04)
        ImageDraw.Draw(iso).polygon([(self.fs // 2, p), (self.fs - p, self.fs // 2), (self.fs // 2, self.fs - p), (p, self.fs // 2)], fill=fc)
        self.ISO = iso.resize((self.bs, self.bs), Image.Resampling.LANCZOS)
        self.SQ = Image.new(mode, (self.bs, self.bs), fc)

        q_se = Image.new(mode, (self.fs, self.fs), bc)
        ImageDraw.Draw(q_se).pieslice([0, 0, self.fs * 2, self.fs * 2], 180, 270, fill=fc)
        self.Q_SE = q_se.resize((self.bs, self.bs), Image.Resampling.LANCZOS)
        self.Q_SW = self.Q_SE.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        self.Q_NE = self.Q_SE.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        self.Q_NW = self.Q_SE.transpose(Image.Transpose.ROTATE_180)

        arch_e = Image.new(mode, (self.fs, self.fs), bc)
        pts = [(float(self.fs), 0.0)]
        for i in range(1, 21):
            t = i / 20.0
            mt = 1.0 - t
            pts.append((mt * mt * self.fs + 2 * mt * t * (self.fs * 0.18), t * t * (self.fs * 0.5)))
        for i in range(1, 21):
            t = i / 20.0
            mt = 1.0 - t
            pts.append((2 * mt * t * (self.fs * 0.18) + t * t * self.fs, mt * mt * (self.fs * 0.5) + 2 * mt * t * self.fs + t * t * self.fs))
        ImageDraw.Draw(arch_e).polygon(pts, fill=fc)
        self.ARCH_E = arch_e.resize((self.bs, self.bs), Image.Resampling.LANCZOS)
        self.ARCH_W = self.ARCH_E.transpose(Image.Transpose.ROTATE_180)
        self.ARCH_S = self.ARCH_E.transpose(Image.Transpose.ROTATE_270)
        self.ARCH_N = self.ARCH_E.transpose(Image.Transpose.ROTATE_90)

    def drawrect(self, box, is_active: "ActiveWithNeighbors"):
        if not is_active:
            return
        x, y = box[0]
        n, e, s, w = bool(is_active.N), bool(is_active.E), bool(is_active.S), bool(is_active.W)
        cnt = n + e + s + w
        if cnt == 0:
            self.img._img.paste(self.ISO, (x, y))
        elif cnt == 1:
            if e: self.img._img.paste(self.ARCH_E, (x, y))
            elif w: self.img._img.paste(self.ARCH_W, (x, y))
            elif s: self.img._img.paste(self.ARCH_S, (x, y))
            elif n: self.img._img.paste(self.ARCH_N, (x, y))
        elif cnt == 2:
            if e and s: self.img._img.paste(self.Q_SE, (x, y))
            elif w and s: self.img._img.paste(self.Q_SW, (x, y))
            elif w and n: self.img._img.paste(self.Q_NW, (x, y))
            elif e and n: self.img._img.paste(self.Q_NE, (x, y))
            else: self.img._img.paste(self.SQ, (x, y))
        else:
            self.img._img.paste(self.SQ, (x, y))

class SpearConnectModuleDrawer(StyledPilQRModuleDrawer):
    needs_neighbors = True

    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        self.bs = self.img.box_size
        self.fs = self.bs * ANTIALIASING_FACTOR
        bc, fc = self.img.color_mask.back_color, self.img.paint_color
        mode = self.img.mode

        # 1. Singleton: rounded square (squircle)
        iso = Image.new(mode, (self.fs, self.fs), bc)
        m = int(self.fs * 0.08)
        r_iso = int(self.fs * 0.24)
        ImageDraw.Draw(iso).rounded_rectangle([m, m, self.fs - m, self.fs - m], radius=r_iso, fill=fc)
        self.ISO = iso.resize((self.bs, self.bs), Image.Resampling.LANCZOS)
        self.SQ = Image.new(mode, (self.bs, self.bs), fc)

        # 2. 45-deg spear-tip end-caps (cnt == 1)
        spear_e = Image.new(mode, (self.fs, self.fs), bc)
        half = self.fs // 2
        ImageDraw.Draw(spear_e).polygon(
            [(0, half), (half, 0), (self.fs, 0), (self.fs, self.fs), (half, self.fs)],
            fill=fc,
        )
        self.SPEAR_E = spear_e.resize((self.bs, self.bs), Image.Resampling.LANCZOS)
        self.SPEAR_W = self.SPEAR_E.transpose(Image.Transpose.ROTATE_180)
        self.SPEAR_S = self.SPEAR_E.transpose(Image.Transpose.ROTATE_270)
        self.SPEAR_N = self.SPEAR_E.transpose(Image.Transpose.ROTATE_90)

        # 3. Subtle rounded outer corners (r = 0.42 * fs) for cnt == 2 at 90 deg
        r_c = int(self.fs * 0.42)
        c_se = Image.new(mode, (self.fs, self.fs), bc)
        ImageDraw.Draw(c_se).rounded_rectangle([0, 0, self.fs * 2, self.fs * 2], radius=r_c, fill=fc)
        self.C_SE = c_se.resize((self.bs, self.bs), Image.Resampling.LANCZOS)
        self.C_SW = self.C_SE.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        self.C_NE = self.C_SE.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        self.C_NW = self.C_SE.transpose(Image.Transpose.ROTATE_180)

    def drawrect(self, box, is_active: "ActiveWithNeighbors"):
        if not is_active:
            return
        x, y = box[0]
        n, e, s, w = bool(is_active.N), bool(is_active.E), bool(is_active.S), bool(is_active.W)
        cnt = n + e + s + w
        if cnt == 0:
            self.img._img.paste(self.ISO, (x, y))
        elif cnt == 1:
            if e: self.img._img.paste(self.SPEAR_E, (x, y))
            elif w: self.img._img.paste(self.SPEAR_W, (x, y))
            elif s: self.img._img.paste(self.SPEAR_S, (x, y))
            elif n: self.img._img.paste(self.SPEAR_N, (x, y))
        elif cnt == 2:
            if e and s: self.img._img.paste(self.C_SE, (x, y))
            elif w and s: self.img._img.paste(self.C_SW, (x, y))
            elif w and n: self.img._img.paste(self.C_NW, (x, y))
            elif e and n: self.img._img.paste(self.C_NE, (x, y))
            else: self.img._img.paste(self.SQ, (x, y))
        else:
            self.img._img.paste(self.SQ, (x, y))


class PcbTraceModuleDrawer(StyledPilQRModuleDrawer):
    needs_neighbors = True

    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        self.bs = self.img.box_size
        self.fs = self.bs * ANTIALIASING_FACTOR
        bc, fc = self.img.color_mask.back_color, self.img.paint_color
        mode = self.img.mode
        self.images = {}

        cx = self.fs / 2.0
        cy = self.fs / 2.0
        hw = self.fs * 0.24
        pad_r = self.fs * 0.43
        ch = self.fs * 0.14

        for n in (False, True):
            for e in (False, True):
                for s in (False, True):
                    for w in (False, True):
                        im = Image.new(mode, (self.fs, self.fs), bc)
                        d = ImageDraw.Draw(im)
                        cnt = n + e + s + w
                        if cnt <= 1:
                            d.ellipse([cx - pad_r, cy - pad_r, cx + pad_r, cy + pad_r], fill=fc)
                            if n: d.rectangle([cx - hw, 0, cx + hw, cy], fill=fc)
                            if s: d.rectangle([cx - hw, cy, cx + hw, self.fs], fill=fc)
                            if w: d.rectangle([0, cy - hw, cx, cy + hw], fill=fc)
                            if e: d.rectangle([cx, cy - hw, self.fs, cy + hw], fill=fc)
                        elif cnt == 2 and not (n and s) and not (e and w):
                            if n and e:
                                pts = [(cx - hw, 0), (cx + hw, 0), (cx + hw, cy - hw), (self.fs, cy - hw), (self.fs, cy + hw), (cx - hw + ch, cy + hw), (cx - hw, cy + hw - ch)]
                            elif e and s:
                                pts = [(self.fs, cy - hw), (self.fs, cy + hw), (cx + hw, cy + hw), (cx + hw, self.fs), (cx - hw, self.fs), (cx - hw, cy - hw + ch), (cx - hw + ch, cy - hw)]
                            elif s and w:
                                pts = [(cx + hw, self.fs), (cx - hw, self.fs), (cx - hw, cy + hw), (0, cy + hw), (0, cy - hw), (cx + hw - ch, cy - hw), (cx + hw, cy - hw + ch)]
                            else:  # w and n
                                pts = [(0, cy + hw), (0, cy - hw), (cx - hw, cy - hw), (cx - hw, 0), (cx + hw, 0), (cx + hw, cy + hw - ch), (cx + hw - ch, cy + hw)]
                            d.polygon(pts, fill=fc)
                        else:
                            if n: d.rectangle([cx - hw, 0, cx + hw, cy + hw * 0.1], fill=fc)
                            if s: d.rectangle([cx - hw, cy - hw * 0.1, cx + hw, self.fs], fill=fc)
                            if w: d.rectangle([0, cy - hw, cx + hw * 0.1, cy + hw], fill=fc)
                            if e: d.rectangle([cx - hw * 0.1, cy - hw, self.fs, cy + hw], fill=fc)
                            if cnt >= 3:
                                oct_pts = [
                                    (cx - hw, cy - hw - ch * 0.5), (cx + hw, cy - hw - ch * 0.5),
                                    (cx + hw + ch * 0.5, cy - hw), (cx + hw + ch * 0.5, cy + hw),
                                    (cx + hw, cy + hw + ch * 0.5), (cx - hw, cy + hw + ch * 0.5),
                                    (cx - hw - ch * 0.5, cy + hw), (cx - hw - ch * 0.5, cy - hw),
                                ]
                                d.polygon(oct_pts, fill=fc)
                        self.images[(n, e, s, w)] = im.resize((self.bs, self.bs), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: "ActiveWithNeighbors"):
        if not is_active:
            return
        img = self.images[(bool(is_active.N), bool(is_active.E), bool(is_active.S), bool(is_active.W))]
        self.img._img.paste(img, (box[0][0], box[0][1]))


class AztecStepModuleDrawer(StyledPilQRModuleDrawer):
    needs_neighbors = True

    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        self.bs = self.img.box_size
        self.fs = self.bs * ANTIALIASING_FACTOR
        bc, fc = self.img.color_mask.back_color, self.img.paint_color
        mode = self.img.mode
        self.images = {}

        for n in (False, True):
            for e in (False, True):
                for s in (False, True):
                    for w in (False, True):
                        im = Image.new(mode, (self.fs, self.fs), bc)
                        d = ImageDraw.Draw(im)
                        cnt = n + e + s + w
                        if cnt == 0:
                            d.rectangle([self.fs * 0.04, self.fs * 0.32, self.fs * 0.96, self.fs * 0.68], fill=fc)
                            d.rectangle([self.fs * 0.32, self.fs * 0.04, self.fs * 0.68, self.fs * 0.96], fill=fc)
                            d.rectangle([self.fs * 0.18, self.fs * 0.18, self.fs * 0.82, self.fs * 0.82], fill=fc)
                        elif cnt == 1:
                            pts = [
                                (0.03, 0.0), (0.97, 0.0),
                                (0.97, 0.42), (0.82, 0.42),
                                (0.82, 0.72), (0.68, 0.72),
                                (0.68, 0.95), (0.32, 0.95),
                                (0.32, 0.72), (0.18, 0.72),
                                (0.18, 0.42), (0.03, 0.42),
                            ]
                            d.polygon([(px * self.fs, py * self.fs) for px, py in pts], fill=fc)
                            if e: im = im.transpose(Image.Transpose.ROTATE_270)
                            elif s: im = im.transpose(Image.Transpose.ROTATE_180)
                            elif w: im = im.transpose(Image.Transpose.ROTATE_90)
                        elif cnt == 2 and not (n and s) and not (e and w):
                            pts = [
                                (0.03, 0.0), (1.0, 0.0), (1.0, 0.97),
                                (0.42, 0.97), (0.42, 0.82),
                                (0.20, 0.82), (0.20, 0.60),
                                (0.03, 0.60),
                            ]
                            d.polygon([(px * self.fs, py * self.fs) for px, py in pts], fill=fc)
                            if e and s: im = im.transpose(Image.Transpose.ROTATE_270)
                            elif s and w: im = im.transpose(Image.Transpose.ROTATE_180)
                            elif w and n: im = im.transpose(Image.Transpose.ROTATE_90)
                        else:
                            lx = 0.0 if w else 0.03
                            rx = 1.0 if e else 0.97
                            ty = 0.0 if n else 0.03
                            by = 1.0 if s else 0.97
                            d.rectangle([lx * self.fs, ty * self.fs, rx * self.fs, by * self.fs], fill=fc)
                        self.images[(n, e, s, w)] = im.resize((self.bs, self.bs), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: "ActiveWithNeighbors"):
        if not is_active:
            return
        img = self.images[(bool(is_active.N), bool(is_active.E), bool(is_active.S), bool(is_active.W))]
        self.img._img.paste(img, (box[0][0], box[0][1]))


class BambooCaneModuleDrawer(StyledPilQRModuleDrawer):
    needs_neighbors = True

    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        self.bs = self.img.box_size
        self.fs = self.bs * ANTIALIASING_FACTOR
        bc, fc = self.img.color_mask.back_color, self.img.paint_color
        mode = self.img.mode

        # Singleton seeds (alternating +/-16 deg)
        seed = Image.new(mode, (self.fs, self.fs), bc)
        ds = ImageDraw.Draw(seed)
        cx, cy = self.fs / 2.0, self.fs / 2.0
        pts = []
        p0, p1, p2, p3 = (cx, self.fs * 0.07), (self.fs * 0.86, self.fs * 0.16), (self.fs * 0.88, self.fs * 0.84), (cx, self.fs * 0.93)
        for i in range(17):
            t = i / 16.0
            mt = 1.0 - t
            pts.append((mt**3*p0[0] + 3*mt**2*t*p1[0] + 3*mt*t**2*p2[0] + t**3*p3[0],
                        mt**3*p0[1] + 3*mt**2*t*p1[1] + 3*mt*t**2*p2[1] + t**3*p3[1]))
        q0, q1, q2, q3 = (cx, self.fs * 0.93), (self.fs * 0.12, self.fs * 0.84), (self.fs * 0.14, self.fs * 0.16), (cx, self.fs * 0.07)
        for i in range(1, 17):
            t = i / 16.0
            mt = 1.0 - t
            pts.append((mt**3*q0[0] + 3*mt**2*t*q1[0] + 3*mt*t**2*q2[0] + t**3*q3[0],
                        mt**3*q0[1] + 3*mt**2*t*q1[1] + 3*mt*t**2*q2[1] + t**3*q3[1]))
        ds.polygon(pts, fill=fc)
        self.SEED_EVEN = seed.rotate(16, resample=Image.Resampling.BICUBIC, fillcolor=bc).resize((self.bs, self.bs), Image.Resampling.LANCZOS)
        self.SEED_ODD = seed.rotate(-16, resample=Image.Resampling.BICUBIC, fillcolor=bc).resize((self.bs, self.bs), Image.Resampling.LANCZOS)

        self.images = {}
        body_r = self.fs * 0.42
        node_h = self.fs * 0.29

        def quad_curve(a, b, c):
            res = []
            for i in range(11):
                t = i / 10.0
                mt = 1.0 - t
                res.append((mt*mt*a[0] + 2*mt*t*b[0] + t*t*c[0], mt*mt*a[1] + 2*mt*t*b[1] + t*t*c[1]))
            return res

        for n in (False, True):
            for e in (False, True):
                for s in (False, True):
                    for w in (False, True):
                        if not (n or e or s or w):
                            continue
                        im = Image.new(mode, (self.fs, self.fs), bc)
                        d = ImageDraw.Draw(im)
                        d.ellipse([cx - body_r, cy - body_r, cx + body_r, cy + body_r], fill=fc)
                        if n:
                            poly = [(cx - node_h, 0), (cx + node_h, 0)] + quad_curve((cx + node_h, 0), (cx + node_h * 1.15, self.fs * 0.28), (cx + body_r * 0.94, cy)) + [(cx - body_r * 0.94, cy)] + quad_curve((cx - body_r * 0.94, cy), (cx - node_h * 1.15, self.fs * 0.28), (cx - node_h, 0))
                            d.polygon(poly, fill=fc)
                        if s:
                            poly = [(cx - body_r * 0.94, cy), (cx + body_r * 0.94, cy)] + quad_curve((cx + body_r * 0.94, cy), (cx + node_h * 1.15, self.fs * 0.72), (cx + node_h, self.fs)) + [(cx - node_h, self.fs)] + quad_curve((cx - node_h, self.fs), (cx - node_h * 1.15, self.fs * 0.72), (cx - body_r * 0.94, cy))
                            d.polygon(poly, fill=fc)
                        if w:
                            poly = quad_curve((0, cy - node_h), (self.fs * 0.28, cy - node_h * 1.15), (cx, cy - body_r * 0.94)) + [(cx, cy + body_r * 0.94)] + quad_curve((cx, cy + body_r * 0.94), (self.fs * 0.28, cy + node_h * 1.15), (0, cy + node_h))
                            d.polygon(poly, fill=fc)
                        if e:
                            poly = quad_curve((cx, cy - body_r * 0.94), (self.fs * 0.72, cy - node_h * 1.15), (self.fs, cy - node_h)) + [(self.fs, cy + node_h)] + quad_curve((self.fs, cy + node_h), (self.fs * 0.72, cy + node_h * 1.15), (cx, cy + body_r * 0.94))
                            d.polygon(poly, fill=fc)
                        self.images[(n, e, s, w)] = im.resize((self.bs, self.bs), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: "ActiveWithNeighbors"):
        if not is_active:
            return
        x, y = box[0]
        n, e, s, w = bool(is_active.N), bool(is_active.E), bool(is_active.S), bool(is_active.W)
        if not (n or e or s or w):
            col = x // self.bs
            row = y // self.bs
            self.img._img.paste(self.SEED_EVEN if (row + col) % 2 == 0 else self.SEED_ODD, (x, y))
        else:
            self.img._img.paste(self.images[(n, e, s, w)], (x, y))


class HexLockModuleDrawer(StyledPilQRModuleDrawer):
    needs_neighbors = True

    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        self.bs = self.img.box_size
        self.fs = self.bs * ANTIALIASING_FACTOR
        bc, fc = self.img.color_mask.back_color, self.img.paint_color
        mode = self.img.mode
        self.images = {}

        g = self.fs * 0.055
        bev = self.fs * 0.21
        cx = self.fs / 2.0
        cy = self.fs / 2.0
        tab = self.fs * 0.14
        hex_pts = [(bev, g), (self.fs - bev, g), (self.fs - g, cy), (self.fs - bev, self.fs - g), (bev, self.fs - g), (g, cy)]

        for n in (False, True):
            for e in (False, True):
                for s in (False, True):
                    for w in (False, True):
                        im = Image.new(mode, (self.fs, self.fs), bc)
                        d = ImageDraw.Draw(im)
                        d.polygon(hex_pts, fill=fc)
                        if e:
                            d.polygon([(self.fs - g, cy - tab), (self.fs, cy - tab * 0.55), (self.fs, cy + tab * 0.55), (self.fs - g, cy + tab)], fill=fc)
                        if w:
                            d.polygon([(g, cy - tab), (0, cy - tab * 0.55), (0, cy + tab * 0.55), (g, cy + tab)], fill=fc)
                        if n:
                            d.polygon([(cx - tab * 1.15, g), (cx - tab * 0.7, 0), (cx + tab * 0.7, 0), (cx + tab * 1.15, g)], fill=fc)
                        if s:
                            d.polygon([(cx - tab * 1.15, self.fs - g), (cx - tab * 0.7, self.fs), (cx + tab * 0.7, self.fs), (cx + tab * 1.15, self.fs - g)], fill=fc)
                        self.images[(n, e, s, w)] = im.resize((self.bs, self.bs), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: "ActiveWithNeighbors"):
        if not is_active:
            return
        img = self.images[(bool(is_active.N), bool(is_active.E), bool(is_active.S), bool(is_active.W))]
        self.img._img.paste(img, (box[0][0], box[0][1]))


class MorsePulseModuleDrawer(StyledPilQRModuleDrawer):
    needs_neighbors = True

    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        self.bs = self.img.box_size
        self.fs = self.bs * ANTIALIASING_FACTOR
        bc, fc = self.img.color_mask.back_color, self.img.paint_color
        mode = self.img.mode

        bar_h = self.fs * 0.70
        py0 = (self.fs - bar_h) / 2.0
        py1 = py0 + bar_h
        r = bar_h / 2.0

        self.SHAPES = {}
        # Standalone pill
        im0 = Image.new(mode, (self.fs, self.fs), bc)
        m = self.fs * 0.08
        ImageDraw.Draw(im0).rounded_rectangle([m, py0, self.fs - m, py1], radius=r, fill=fc)
        self.SHAPES[(False, False)] = im0.resize((self.bs, self.bs), Image.Resampling.LANCZOS)

        # Continuous bar
        im_mid = Image.new(mode, (self.fs, self.fs), bc)
        ImageDraw.Draw(im_mid).rectangle([0, py0, self.fs, py1], fill=fc)
        self.SHAPES[(True, True)] = im_mid.resize((self.bs, self.bs), Image.Resampling.LANCZOS)

        # Left cap (E neighbor)
        im_l = Image.new(mode, (self.fs, self.fs), bc)
        ImageDraw.Draw(im_l).rounded_rectangle([m, py0, self.fs + r, py1], radius=r, fill=fc)
        self.SHAPES[(False, True)] = im_l.resize((self.bs, self.bs), Image.Resampling.LANCZOS)

        # Right cap (W neighbor)
        self.SHAPES[(True, False)] = self.SHAPES[(False, True)].transpose(Image.Transpose.FLIP_LEFT_RIGHT)

    def drawrect(self, box, is_active: "ActiveWithNeighbors"):
        if not is_active:
            return
        self.img._img.paste(self.SHAPES[(bool(is_active.W), bool(is_active.E))], (box[0][0], box[0][1]))


class OrigamiFoldModuleDrawer(StyledPilQRModuleDrawer):
    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        self.bs = self.img.box_size
        self.fs = self.bs * ANTIALIASING_FACTOR
        bc, fc = self.img.color_mask.back_color, self.img.paint_color
        mode = self.img.mode

        def blend(c1, c2, alpha):
            return tuple(int(c1[i] * alpha + c2[i] * (1.0 - alpha)) for i in range(3)) + ((c1[3],) if len(c1) > 3 else ())

        flap_col = blend(fc, bc, 0.72)
        white = (255, 255, 255, 255) if len(fc) > 3 else (255, 255, 255)
        crease_col = blend(white, fc, 0.22)

        g = self.fs * 0.045
        x0, y0, x1, y1 = g, g, self.fs - g, self.fs - g
        nx = x0 + (x1 - x0) * 0.74
        ny = y0 + (y1 - y0) * 0.26

        even = Image.new(mode, (self.fs, self.fs), bc)
        de = ImageDraw.Draw(even)
        de.polygon([(x0, y0), (x1, y0), (nx, ny), (x1, y1), (x0, y1)], fill=fc)
        de.polygon([(x1, y0), (x1, y1), (nx, ny)], fill=flap_col)
        de.line([(x0, y1), (nx, ny)], fill=crease_col, width=max(1, int(self.fs * 0.05)))
        self.EVEN = even.resize((self.bs, self.bs), Image.Resampling.LANCZOS)
        self.ODD = self.EVEN.transpose(Image.Transpose.ROTATE_180)

    def drawrect(self, box, is_active: bool):
        if not is_active:
            return
        x, y = box[0]
        col = x // self.bs
        row = y // self.bs
        self.img._img.paste(self.EVEN if (row + col) % 2 == 0 else self.ODD, (x, y))


class LiquidMercuryModuleDrawer(StyledPilQRModuleDrawer):
    needs_neighbors = True

    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        self.bs = self.img.box_size
        self.fs = self.bs * ANTIALIASING_FACTOR
        bc, fc = self.img.color_mask.back_color, self.img.paint_color
        mode = self.img.mode

        def cubic(a, b, c, d_pt):
            res = []
            for i in range(13):
                t = i / 12.0
                mt = 1.0 - t
                res.append((mt**3*a[0] + 3*mt**2*t*b[0] + 3*mt*t**2*c[0] + t**3*d_pt[0],
                            mt**3*a[1] + 3*mt**2*t*b[1] + 3*mt*t**2*c[1] + t**3*d_pt[1]))
            return res

        def quad(a, b, c):
            res = []
            for i in range(11):
                t = i / 10.0
                mt = 1.0 - t
                res.append((mt*mt*a[0] + 2*mt*t*b[0] + t*t*c[0], mt*mt*a[1] + 2*mt*t*b[1] + t*t*c[1]))
            return res

        cx, cy = self.fs / 2.0, self.fs / 2.0
        hw = self.fs * 0.34
        neck = self.fs * 0.28
        self.images = {}

        for n in (False, True):
            for e in (False, True):
                for s in (False, True):
                    for w in (False, True):
                        im = Image.new(mode, (self.fs, self.fs), bc)
                        d = ImageDraw.Draw(im)
                        cnt = n + e + s + w
                        if cnt == 0:
                            r = self.fs * 0.42
                            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=fc)
                        elif cnt == 1:
                            pts = ([(self.fs * 0.16, 0), (self.fs * 0.84, 0)]
                                   + cubic((self.fs * 0.84, 0), (self.fs * 0.84, self.fs * 0.34), (self.fs * 0.92, self.fs * 0.52), (self.fs * 0.82, self.fs * 0.74))
                                   + cubic((self.fs * 0.82, self.fs * 0.74), (self.fs * 0.72, self.fs * 0.94), (self.fs * 0.28, self.fs * 0.94), (self.fs * 0.18, self.fs * 0.74))
                                   + cubic((self.fs * 0.18, self.fs * 0.74), (self.fs * 0.08, self.fs * 0.52), (self.fs * 0.16, self.fs * 0.34), (self.fs * 0.16, 0)))
                            d.polygon(pts, fill=fc)
                            if e: im = im.transpose(Image.Transpose.ROTATE_270)
                            elif s: im = im.transpose(Image.Transpose.ROTATE_180)
                            elif w: im = im.transpose(Image.Transpose.ROTATE_90)
                        else:
                            r = self.fs * 0.43
                            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=fc)
                            if n:
                                d.polygon([(cx - hw, 0), (cx + hw, 0)] + quad((cx + hw, 0), (cx + neck, self.fs * 0.25), (cx + hw, cy)) + [(cx - hw, cy)] + quad((cx - hw, cy), (cx - neck, self.fs * 0.25), (cx - hw, 0)), fill=fc)
                            if s:
                                d.polygon([(cx - hw, cy), (cx + hw, cy)] + quad((cx + hw, cy), (cx + neck, self.fs * 0.75), (cx + hw, self.fs)) + [(cx - hw, self.fs)] + quad((cx - hw, self.fs), (cx - neck, self.fs * 0.75), (cx - hw, cy)), fill=fc)
                            if w:
                                d.polygon(quad((0, cy - hw), (self.fs * 0.25, cy - neck), (cx, cy - hw)) + [(cx, cy + hw)] + quad((cx, cy + hw), (self.fs * 0.25, cy + neck), (0, cy + hw)), fill=fc)
                            if e:
                                d.polygon(quad((cx, cy - hw), (self.fs * 0.75, cy - neck), (self.fs, cy - hw)) + [(self.fs, cy + hw)] + quad((self.fs, cy + hw), (self.fs * 0.75, cy + neck), (cx, cy + hw)), fill=fc)
                            if n and e:
                                d.polygon(quad((cx + hw, 0), (cx + hw, cy - hw), (self.fs, cy - hw)) + [(self.fs, cy), (cx, cy), (cx, 0)], fill=fc)
                            if e and s:
                                d.polygon(quad((self.fs, cy + hw), (cx + hw, cy + hw), (cx + hw, self.fs)) + [(cx, self.fs), (cx, cy), (self.fs, cy)], fill=fc)
                            if s and w:
                                d.polygon(quad((cx - hw, self.fs), (cx - hw, cy + hw), (0, cy + hw)) + [(0, cy), (cx, cy), (cx, self.fs)], fill=fc)
                            if w and n:
                                d.polygon(quad((0, cy - hw), (cx - hw, cy - hw), (cx - hw, 0)) + [(cx, 0), (cx, cy), (0, cy)], fill=fc)
                        self.images[(n, e, s, w)] = im.resize((self.bs, self.bs), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: "ActiveWithNeighbors"):
        if not is_active:
            return
        img = self.images[(bool(is_active.N), bool(is_active.E), bool(is_active.S), bool(is_active.W))]
        self.img._img.paste(img, (box[0][0], box[0][1]))


class DecoFinialModuleDrawer(StyledPilQRModuleDrawer):
    needs_neighbors = True

    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        self.bs = self.img.box_size
        self.fs = self.bs * ANTIALIASING_FACTOR
        bc, fc = self.img.color_mask.back_color, self.img.paint_color
        mode = self.img.mode
        self.images = {}

        for n in (False, True):
            for e in (False, True):
                for s in (False, True):
                    for w in (False, True):
                        im = Image.new(mode, (self.fs, self.fs), bc)
                        d = ImageDraw.Draw(im)
                        cnt = n + e + s + w
                        if cnt == 0:
                            pts = [(0.34, 0.05), (0.66, 0.05), (0.95, 0.34), (0.95, 0.66), (0.66, 0.95), (0.34, 0.95), (0.05, 0.66), (0.05, 0.34)]
                            d.polygon([(px * self.fs, py * self.fs) for px, py in pts], fill=fc)
                        elif cnt == 1:
                            pts = [(0.10, 0.0), (0.90, 0.0), (0.90, 0.34), (0.76, 0.52), (0.76, 0.68), (0.50, 0.96), (0.24, 0.68), (0.24, 0.52), (0.10, 0.34)]
                            d.polygon([(px * self.fs, py * self.fs) for px, py in pts], fill=fc)
                            if e: im = im.transpose(Image.Transpose.ROTATE_270)
                            elif s: im = im.transpose(Image.Transpose.ROTATE_180)
                            elif w: im = im.transpose(Image.Transpose.ROTATE_90)
                        elif cnt == 2 and not (n and s) and not (e and w):
                            pts = [(0.10, 0.0), (0.90, 0.0), (0.90, 0.10), (1.0, 0.10), (1.0, 0.90), (0.46, 0.90), (0.32, 0.78), (0.22, 0.68), (0.10, 0.54)]
                            d.polygon([(px * self.fs, py * self.fs) for px, py in pts], fill=fc)
                            if e and s: im = im.transpose(Image.Transpose.ROTATE_270)
                            elif s and w: im = im.transpose(Image.Transpose.ROTATE_180)
                            elif w and n: im = im.transpose(Image.Transpose.ROTATE_90)
                        else:
                            lx = 0.0 if w else 0.10
                            rx = 1.0 if e else 0.90
                            ty = 0.0 if n else 0.10
                            by = 1.0 if s else 0.90
                            d.rectangle([lx * self.fs, ty * self.fs, rx * self.fs, by * self.fs], fill=fc)
                        self.images[(n, e, s, w)] = im.resize((self.bs, self.bs), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: "ActiveWithNeighbors"):
        if not is_active:
            return
        img = self.images[(bool(is_active.N), bool(is_active.E), bool(is_active.S), bool(is_active.W))]
        self.img._img.paste(img, (box[0][0], box[0][1]))


class WovenLoomModuleDrawer(StyledPilQRModuleDrawer):
    needs_neighbors = True

    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        self.bs = self.img.box_size
        self.fs = self.bs * ANTIALIASING_FACTOR
        bc, fc = self.img.color_mask.back_color, self.img.paint_color
        mode = self.img.mode

        w_bar = self.fs * 0.72
        off = (self.fs - w_bar) / 2.0
        seam = self.fs * 0.065
        self.images = {}

        for horiz_over in (True, False):
            for n in (False, True):
                for e in (False, True):
                    for s in (False, True):
                        for w in (False, True):
                            im = Image.new(mode, (self.fs, self.fs), bc)
                            d = ImageDraw.Draw(im)
                            cnt = n + e + s + w
                            if cnt == 0:
                                g = self.fs * 0.12
                                d.rounded_rectangle([g, g, self.fs - g, self.fs - g], radius=self.fs * 0.14, fill=fc)
                            else:
                                has_h = w or e
                                has_v = n or s
                                hx0 = 0.0 if w else off
                                hx1 = float(self.fs) if e else (self.fs - off)
                                vy0 = 0.0 if n else off
                                vy1 = float(self.fs) if s else (self.fs - off)
                                if has_h and not has_v:
                                    r_cap = 0 if (w and e) else self.fs * 0.10
                                    d.rounded_rectangle([hx0, off, hx1, off + w_bar], radius=r_cap, fill=fc)
                                elif has_v and not has_h:
                                    r_cap = 0 if (n and s) else self.fs * 0.10
                                    d.rounded_rectangle([off, vy0, off + w_bar, vy1], radius=r_cap, fill=fc)
                                elif horiz_over:
                                    d.rectangle([hx0, off, hx1, off + w_bar], fill=fc)
                                    if n: d.rectangle([off, 0, off + w_bar, max(1.0, off - seam)], fill=fc)
                                    if s: d.rectangle([off, self.fs - off + seam, off + w_bar, self.fs], fill=fc)
                                else:
                                    d.rectangle([off, vy0, off + w_bar, vy1], fill=fc)
                                    if w: d.rectangle([0, off, max(1.0, off - seam), off + w_bar], fill=fc)
                                    if e: d.rectangle([self.fs - off + seam, off, self.fs, off + w_bar], fill=fc)
                            self.images[(horiz_over, n, e, s, w)] = im.resize((self.bs, self.bs), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: "ActiveWithNeighbors"):
        if not is_active:
            return
        x, y = box[0]
        horiz_over = ((x // self.bs) + (y // self.bs)) % 2 == 0
        img = self.images[(horiz_over, bool(is_active.N), bool(is_active.E), bool(is_active.S), bool(is_active.W))]
        self.img._img.paste(img, (x, y))


class SwissBridgeModuleDrawer(StyledPilQRModuleDrawer):
    needs_neighbors = True

    def initialize(self, *args, **kwargs):
        super().initialize(*args, **kwargs)
        self.bs = self.img.box_size
        self.fs = self.bs * ANTIALIASING_FACTOR
        bc, fc = self.img.color_mask.back_color, self.img.paint_color
        mode = self.img.mode
        self.images = {}

        cx, cy = self.fs / 2.0, self.fs / 2.0
        core_r = self.fs * 0.39
        hw = self.fs * 0.20

        for n in (False, True):
            for e in (False, True):
                for s in (False, True):
                    for w in (False, True):
                        im = Image.new(mode, (self.fs, self.fs), bc)
                        d = ImageDraw.Draw(im)
                        d.ellipse([cx - core_r, cy - core_r, cx + core_r, cy + core_r], fill=fc)
                        if n: d.polygon([(cx - hw, 0), (cx + hw, 0), (cx + hw * 1.18, cy), (cx - hw * 1.18, cy)], fill=fc)
                        if s: d.polygon([(cx - hw * 1.18, cy), (cx + hw * 1.18, cy), (cx + hw, self.fs), (cx - hw, self.fs)], fill=fc)
                        if w: d.polygon([(0, cy - hw), (cx, cy - hw * 1.18), (cx, cy + hw * 1.18), (0, cy + hw)], fill=fc)
                        if e: d.polygon([(cx, cy - hw * 1.18), (self.fs, cy - hw), (self.fs, cy + hw), (cx, cy + hw * 1.18)], fill=fc)
                        self.images[(n, e, s, w)] = im.resize((self.bs, self.bs), Image.Resampling.LANCZOS)

    def drawrect(self, box, is_active: "ActiveWithNeighbors"):
        if not is_active:
            return
        img = self.images[(bool(is_active.N), bool(is_active.E), bool(is_active.S), bool(is_active.W))]
        self.img._img.paste(img, (box[0][0], box[0][1]))
