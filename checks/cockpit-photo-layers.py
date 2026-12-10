"""Derive the independent cockpit dashboard and wheel from the bundled artwork."""
from io import BytesIO
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import subprocess
ROOT = Path(__file__).resolve().parents[1] / "dist"
PATHS = {
 "f1": ("M175 150 Q172 63 192 32 Q209 10 247 15 L276 13 Q352 1 427 12 L471 14 Q509 15 522 51 Q547 130 527 190 Q520 215 492 222 Q466 230 443 212 Q429 200 411 199 Q351 213 292 198 Q272 199 257 213 Q235 231 213 220 Q183 215 175 150 Z M238 65 Q255 60 251 82 Q237 115 220 111 Q205 103 225 76 Z M465 67 Q482 67 493 92 Q506 116 489 111 Q470 107 460 85 Z", (152, 208), (96, 214), (150, 8, 548, 242)),
 "gt3": ("M337 3 Q418 1 466 58 Q510 113 509 181 Q510 263 460 275 L222 275 Q171 275 167 206 Q155 139 190 80 Q240 0 337 3 Z M336 36 Q254 34 218 109 Q198 153 208 154 L230 157 Q248 112 273 135 Q294 148 315 140 Q346 129 369 140 Q395 148 413 130 Q435 122 447 151 L468 155 Q477 149 456 102 Q422 36 336 36 Z M209 196 Q226 196 250 200 Q264 201 283 228 Q269 241 237 241 Q217 241 209 221 Z M388 231 Q402 208 421 198 Q442 193 463 194 Q464 224 451 235 Q438 247 388 231 Z", (560, 13), (60, 210), (162, 2, 512, 278)),
 "lmp": ("M161 144 Q167 84 186 60 Q205 33 229 49 Q255 71 282 66 L391 65 Q413 67 440 49 Q474 30 489 74 Q512 118 508 171 Q507 223 480 231 Q458 240 426 223 Q405 213 379 218 L291 217 Q269 213 244 222 Q209 242 188 232 Q164 220 161 144 Z M202 100 Q214 78 233 94 Q244 112 233 125 Q220 136 204 131 Q197 122 202 100 Z M445 102 Q460 77 473 102 Q484 130 463 133 Q441 133 445 102 Z", (135, 169), (530, 53), (153, 40, 516, 247)),
}
for key,(d,sample,_strip,back) in PATHS.items():
    source = ROOT/f"car-photo-cockpit-{key}.webp"
    im = Image.open(source).convert("RGBA")
    w,h=im.size
    svg=f'<svg width="{w}" height="{h}" xmlns="http://www.w3.org/2000/svg"><path fill="white" fill-rule="evenodd" d="{d}"/></svg>'
    mask=Image.open(BytesIO(subprocess.check_output(["inkscape","--pipe","--export-type=png","--export-filename=-","--export-width="+str(w*2)], input=svg.encode()))).getchannel("A").resize(im.size,Image.Resampling.LANCZOS)
    from PIL import ImageChops
    rim=im.copy();rim.putalpha(ImageChops.multiply(im.getchannel("A"),mask))
    rim.save(ROOT/f"car-photo-wheel-{key}.webp",quality=90,method=6)
    x,y=sample
    patch=im.convert("RGB").crop((x-13,y-10,x+13,y+10))
    shadow=Image.new("RGB",im.size,'#181a1b')
    for yy in range(0,h,20):
      for xx in range(0,w,26):
        shadow.paste(patch.transpose(Image.Transpose.FLIP_LEFT_RIGHT) if (yy//20+xx//26)%2 else patch,(xx,yy))
    shadow=Image.blend(shadow,Image.new("RGB",im.size,"#0c1114"),.54)
    # Cover the original steering column, plus the rim and its gaps, using a
    # dark carbon enclosure; retain the distinct original side panels.
    repair=Image.new("L",im.size)
    ImageDraw.Draw(repair).rounded_rectangle(back,radius=22,fill=255)
    repair=ImageChops.lighter(repair,mask.filter(ImageFilter.MaxFilter(13))).filter(ImageFilter.GaussianBlur(13))
    shroud=Image.composite(shadow,im.convert("RGB"),repair).convert("RGBA")
    alpha=im.getchannel("A")
    if key in ("f1","gt3"):
      # Preserve the open view above the tub; the steering marker is not fixed bodywork.
      top=Image.new("L",im.size)
      ImageDraw.Draw(top).rounded_rectangle((back[0],back[1]+30,back[2],h+30),radius=29,fill=255)
      erase=ImageChops.multiply(mask.filter(ImageFilter.MaxFilter(5)),ImageChops.invert(top))
      alpha=ImageChops.subtract(alpha,erase)
    shroud.putalpha(alpha)
    shroud.save(ROOT/f"car-photo-dash-{key}.webp",quality=89,method=6)
