"""A small turtle for the Playground: it records the drawing and shows it as a picture when the program ends."""
import math

_items, _pts = [], []

class Turtle:
    def __init__(self):
        self.x = self.y = self.h = 0.0
        self.down, self.col, self.fill, self.w, self.poly = True, "black", "black", 1, None
    def goto(self, x, y=None):
        if y is None:
            x, y = x
        if self.down:
            _items.append(f'<line x1="{self.x:.2f}" y1="{-self.y:.2f}" x2="{x:.2f}" y2="{-y:.2f}" stroke="{self.col}" stroke-width="{self.w}" stroke-linecap="round"/>')
            _pts.extend([(self.x, self.y), (x, y)])
        self.x, self.y = float(x), float(y)
        if self.poly is not None:
            self.poly.append((self.x, self.y))
    def forward(self, d):
        a = math.radians(self.h)
        self.goto(self.x + d * math.cos(a), self.y + d * math.sin(a))
    def backward(self, d): self.forward(-d)
    def left(self, a): self.h = (self.h + a) % 360
    def right(self, a): self.left(-a)
    def setheading(self, a): self.h = a % 360
    def home(self): self.goto(0, 0); self.h = 0
    def setx(self, x): self.goto(x, self.y)
    def sety(self, y): self.goto(self.x, y)
    def circle(self, r, extent=360):
        n = max(int(abs(extent) / 6), 1)
        turn = extent / n * (1 if r >= 0 else -1)
        step = 2 * abs(r) * math.sin(math.radians(abs(extent) / n / 2))
        for _ in range(n):
            self.left(turn / 2); self.forward(step); self.left(turn / 2)
    def penup(self): self.down = False
    def pendown(self): self.down = True
    def pensize(self, w=None): self.w = w or self.w
    def pencolor(self, *c):
        if c: self.col = _color(c)
    def fillcolor(self, *c):
        if c: self.fill = _color(c)
    def color(self, *c):
        if len(c) == 2:
            self.col, self.fill = _color(c[:1]), _color(c[1:])
        elif c:
            self.col = self.fill = _color(c)
    def begin_fill(self):
        self.poly, self.at = [(self.x, self.y)], len(_items)
    def end_fill(self):
        if self.poly:
            p = " ".join(f"{x:.2f},{-y:.2f}" for x, y in self.poly)
            _items.insert(self.at, f'<polygon points="{p}" fill="{self.fill}"/>')
        self.poly = None
    def dot(self, size=8, *c):
        _items.append(f'<circle cx="{self.x:.2f}" cy="{-self.y:.2f}" r="{size / 2}" fill="{_color(c) if c else self.col}"/>')
        _pts.append((self.x, self.y))
    def write(self, text, *a, **k):
        _items.append(f'<text x="{self.x:.2f}" y="{-self.y:.2f}" fill="{self.col}" font-size="14">{_esc(text)}</text>')
        _pts.append((self.x, self.y))
    def position(self): return (self.x, self.y)
    def xcor(self): return self.x
    def ycor(self): return self.y
    def heading(self): return self.h
    def speed(self, *a): pass
    def hideturtle(self): pass
    def showturtle(self): pass
    def shape(self, *a): pass
    fd = forward; bk = back = backward; lt = left; rt = right; seth = setheading
    pu = up = penup; pd = down_ = pendown; width = pensize; setpos = setposition = goto
    pos = position; ht = hideturtle; st = showturtle

Pen = Turtle

def _esc(s):
    return str(s).replace("&", "&amp;").replace("<", "&lt;").replace('"', "&quot;")

def _color(c):
    c = c[0] if len(c) == 1 else c
    if isinstance(c, str):
        return _esc(c)
    k = 255 if max(c) <= 1 else 1
    return "rgb(%d,%d,%d)" % tuple(v * k for v in c)

class _Screen:
    bg = "white"
    def bgcolor(self, *c): _Screen.bg = _color(c)
    def __getattr__(self, name): return lambda *a, **k: None

def Screen(): return _Screen()
def bgcolor(*c): _Screen().bgcolor(*c)
def done(): pass
mainloop = exitonclick = bye = done

_main = Turtle()
def __getattr__(name): return getattr(_main, name)

def _export(names):
    for n in names:
        if not n.startswith("_"):
            globals()[n] = getattr(_main, n)
_export(dir(Turtle))
down = _main.pendown

def _svg():
    if not _items:
        return ""
    xs = [p[0] for p in _pts] or [0]; ys = [-p[1] for p in _pts] or [0]
    size = max(max(xs) - min(xs), max(ys) - min(ys), 100) + 40
    x = (max(xs) + min(xs) - size) / 2; y = (max(ys) + min(ys) - size) / 2
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x} {y} {size} {size}" width="600" height="600">'
            f'<rect x="{x}" y="{y}" width="{size}" height="{size}" fill="{_Screen.bg}"/>' + "".join(_items) + "</svg>")
