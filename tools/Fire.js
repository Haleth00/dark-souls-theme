.pragma library

var columns = 144
var rows = 81
var glyphs = " .,:;'~+*/ox%#@"
var turn = 2 * Math.PI
var palette = [
    "#28150f", "#3b1b10", "#50220f", "#6c2c14", "#843818",
    "#a05222", "#bf702d", "#db9848", "#efbd65", "#f7d98c",
    "#ffebad", "#fff5d3", "#fffcf0"
]
var bankedPalette = [
    "#211017", "#31141a", "#451b1e", "#592420", "#713023",
    "#863c2a", "#a1502e", "#be6d3b", "#d68f4c", "#e7af62",
    "#f1c680", "#f9dfa5", "#fff1d1"
]
var iron = ["#403934", "#665b4f", "#8a7a66", "#baa182", "#dfb77f"]
var ashColors = ["#211a18", "#322822", "#4c3f35", "#635347"]
var boneColors = ["#150e0b", "#33231a", "#574333", "#816648", "#ad9168", "#d2b88a"]
// Each fragment has its own tilt, projected size and burial height in the ash.
var skulls = [
    { x: 0.34, y: -0.025, width: 0.155, height: 0.143, tilt: -0.19, facing: -1, burial: -0.82 },
    { x: -0.43, y: -0.045, width: 0.120, height: 0.115, tilt: 0.44, facing: 1, burial: -0.66 }
]
var bones = [
    [-0.64, 0.005, 0.37, 0.12],
    [-0.42, -0.19, -0.31, 0.13],
    [-0.13, -0.08, 0.23, 0.12],
    [ 0.19, -0.21, 0.13, 0.17],
    [ 0.52, -0.115, -0.58, 0.13],
    [ 0.67, 0.02, 0.18, 0.09]
]

function fract(value) {
    return value - Math.floor(value)
}

function clamp(value) {
    return Math.max(0, Math.min(1, value))
}

function smooth(start, end, value) {
    var t = clamp((value - start) / (end - start))
    return t * t * (3 - 2 * t)
}

function random(x, y) {
    return fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453)
}

function noise(x, y, period) {
    var ix = Math.floor(x)
    var iy = ((Math.floor(y) % period) + period) % period
    var nextY = (iy + 1) % period
    var u = fract(x)
    var v = fract(y)
    u = u * u * (3 - 2 * u)
    v = v * v * (3 - 2 * v)

    var top = random(ix, iy) * (1 - u) + random(ix + 1, iy) * u
    var bottom = random(ix, nextY) * (1 - u) + random(ix + 1, nextY) * u
    return top * (1 - v) + bottom * v
}

function oval(x, y, centerX, centerY, radiusX, radiusY) {
    return Math.pow((x - centerX) / radiusX, 2) + Math.pow((y - centerY) / radiusY, 2)
}

function boneShade(x, y, grain) {
    for (var skull of skulls) {
        var dx = x - skull.x
        var dy = y - skull.y
        var cos = Math.cos(skull.tilt)
        var sin = Math.sin(skull.tilt)
        var u = (dx * cos + dy * sin) / skull.width * skull.facing
        var v = (dy * cos - dx * sin) / skull.height
        if (v < skull.burial + (grain - 0.5) * 0.26)
            continue

        var dome = oval(u, v, -0.18, 0.27, 0.82, 0.74)
        var cheek = oval(u, v, 0.26, -0.20, 0.58, 0.40)
        var upperJaw = oval(u, v, 0.45, -0.49, 0.36, 0.23)
        var edge = Math.min(dome, cheek, upperJaw)
        if (edge > 1.02 + (grain - 0.5) * 0.11)
            continue

        // Foreshorten the far socket and taper the nasal cavity toward its bridge.
        var nearOrbit = oval(u, v + u * 0.14, 0.19, 0.01, 0.27, 0.23)
        var farOrbit = oval(u, v - u * 0.12, 0.69, -0.045, 0.115, 0.20)
        var orbit = Math.min(nearOrbit, farOrbit)
        var nasal = oval(u, v, 0.52 - 0.12 * (v + 0.25), -0.25, 0.095 - v * 0.10, 0.17)
        if (orbit < 0.86 || nasal < 0.83)
            return orbit > 0.54 && v < -0.09 ? 1 : 0

        var surface = Math.sqrt(clamp(1 - edge))
        var weathering = noise(u * 5 + 10, v * 5 + 7, 16) - 0.5
        var cheekbone = Math.exp(-Math.pow((v + 0.25 + 0.22 * u) / 0.11, 2))
        var toothEdge = upperJaw < 0.66 && v < -0.50 ? 0.56 * clamp(Math.cos(u * 45)) : 0
        var lighting = 1.21 + 1.45 * surface + 1.45 * clamp(u * 0.28 + v * 0.62 + 0.47)
            + 0.56 * cheekbone + toothEdge + (weathering + grain * 0.23) * 0.85
        return Math.min(5, Math.floor(lighting))
    }

    for (var bone of bones) {
        var dx = x - bone[0]
        var dy = y - bone[1]
        var along = dx * Math.cos(bone[2]) + dy * Math.sin(bone[2])
        var across = dy * Math.cos(bone[2]) - dx * Math.sin(bone[2])
        var bend = 0.006 * Math.sin(along / bone[3] * 2.4)
        var cap = oval(along, across, bone[3] - 0.022, bend, 0.036, 0.024)
        var shaft = along > -bone[3] && along < bone[3] && Math.abs(across - bend) < 0.013
        if ((shaft || cap < 1.0) && !(along < -bone[3] * 0.60 && grain < 0.52))
            return Math.floor(1.35 + clamp((across - bend) * 35 + 0.42) * 2.1 + grain * 0.7)
    }
    return -1
}

function swordAxis(y) {
    return 0.02 + y * 0.16
}

function swordLight(x, y, grain) {
    // Coordinates follow the blade's tilt so the hilt and edge stay fixed.
    var across = x - swordAxis(y)
    var along = y + across * 0.16
    var edge = Math.abs(across)

    if (along >= 0.06 && along < 0.89) {
        // A forged ribbon turns around the blade axis, exposing alternating faces.
        var twist = along * 20
        var ribbon = Math.abs(across - Math.sin(twist) * 0.019)
        var halfWidth = 0.027 + Math.abs(Math.cos(twist)) * 0.011
        if (ribbon < halfWidth)
            return 0.30 + 0.40 * smooth(-0.65, 0.9, Math.cos(twist)) + 0.16 * ribbon / halfWidth
        if (edge < 0.015)
            return 0.25 + grain * 0.13
    }

    var guardHeight = 0.89 - edge * 0.29 + across * 0.15
    if (edge < 0.14 && Math.abs(along - guardHeight) < 0.017)
        return 0.55 + grain * 0.27

    if (along >= 0.89 && along < 1.10 && edge < 0.022)
        return 0.35 + (0.5 + 0.5 * Math.sin(along * 205)) * 0.28

    var pommelY = (along - 1.125) * 1.32
    var pommel = Math.sqrt(across * across + pommelY * pommelY)
    return pommel < 0.046 && pommel > 0.025 ? 0.65 : 0
}

function buildGrid() {
    var cells = []

    for (var row = 0; row < rows; ++row) {
        var y = (0.81 - (row + 0.5) / rows) * 1.68

        for (var col = 0; col < columns; ++col) {
            var x = ((col + 0.5) / columns - 0.5) * 2.45
            var grain = random(col, row)
            var ash = 1 - Math.pow(x / 0.96, 2) - Math.pow((y + 0.10 + 0.04 * Math.cos(8 * x)) / 0.22, 2)
            var ground = clamp(ash + (grain - 0.70) * 0.45) * (0.25 + grain * 0.75)
            var cinder = grain > 0.89 ? ground * Math.exp(-x * x * 2.6) : 0
            var sword = swordLight(x, y, grain)
            var bone = y < 0.20 && y > -0.28 ? boneShade(x, y, grain) : -1

            if (ground > 0 || bone >= 0 || sword > 0 || (Math.abs(x) < 0.79 && y > -0.075 && y < 1.18))
                cells.push({ col, row, x, y, grain, ground, cinder, bone, sword })
        }
    }

    return cells
}

var grid = buildGrid()

function flame(x, y, phase, intensity) {
    if (y <= -0.075 || y >= 1.18)
        return 0

    var rising = y * 3.8
    var curl = (noise(8, rising * 0.65 - phase * 4, 4) - 0.5) * (0.17 + y * 0.15)
    var spread = 0.42 * Math.exp(-y * 4.5) + 0.078
    var center = (x - swordAxis(y) - curl) / spread
    var body = Math.exp(-center * center)
    var turbulent = noise(x * 9.3 - curl, rising - phase * 6, 6) * 0.73
        + noise(x * 21 - curl, rising * 2.3 - phase * 13, 13) * 0.27
    var tongues = clamp((turbulent - 0.18) * 1.63)
    var core = body * tongues * Math.pow(1 - y / 1.18, 0.88)
    var flare = 0.025 * Math.sin(phase * turn + x * 8)
    var base = Math.exp(-Math.pow(x / 0.49, 4) - Math.pow((y - 0.095 - flare) / 0.164, 2))
    var lick = 0.77 + 0.23 * noise(x * 10, rising * 1.7 - phase * 6, 6)
    return (core * 1.36 + base * lick * 1.14) * clamp((y + 0.075) * 15) * intensity
}

function wrappingFlame(x, y, phase, intensity) {
    var billow = noise(7.3, y * 4.3 - phase * 5, 5)
    var eddy = noise(x * 11.7 + 5, y * 8.5 - phase * 9, 9)
    var turnAngle = y * 17 + y * y * 3 - phase * turn * 2 + (billow - 0.5) * 5.2
    var radius = 0.055 + (1 - clamp(y)) * 0.060 + billow * 0.060
    var path = swordAxis(y) + Math.sin(turnAngle) * radius + (eddy - 0.5) * 0.053
    var taper = smooth(0.08, 0.21, y) * (1 - smooth(0.73, 1.10, y))
    var width = 0.024 + taper * (0.026 + 0.030 * billow)
    var tongue = Math.exp(-Math.pow((x - path) / width, 2))
    var split = Math.exp(-Math.pow((x - path - (billow - 0.52) * 0.22) / (width * 0.65), 2))
    tongue = Math.max(tongue * (0.34 + eddy * 0.91), split * Math.max(0, billow - eddy) * 0.85)
    var front = smooth(-0.22, 0.45, Math.cos(turnAngle))
    var heat = tongue * taper * intensity * (0.42 + front * 0.34)
    return { heat, front: front * heat }
}

function drawGlow(ctx, width, height, phase) {
    ctx.save()
    ctx.translate(width * 0.50, height * 0.755)
    ctx.scale(1, 0.51)
    var glow = ctx.createRadialGradient(0, 0, 0, 0, 0, width * 0.365)
    var pulse = 0.12 + Math.sin(phase * turn) * 0.018
    glow.addColorStop(0, "rgba(190,72,16," + pulse + ")")
    glow.addColorStop(0.43, "rgba(121,49,12,0.07)")
    glow.addColorStop(1, "rgba(83,31,9,0)")
    ctx.fillStyle = glow
    ctx.fillRect(-width / 2, -width / 2, width, width)
    ctx.restore()
}

function visitEmbers(phase, banked, draw) {
    var sparks = ".:*+"
    var count = banked ? 28 : 49

    for (var index = 0; index < count; ++index) {
        var seed = random(index, 41)
        var progress = fract(seed + phase)
        var drift = (random(index, 13) - 0.40) * Math.pow(progress, 1.2) * 0.55
        var origin = 0.50 + (random(index, 2) - 0.50) * 0.31
        var x = origin + drift + Math.sin(progress * 9 + index) * 0.025
        var y = 0.79 - progress * (0.44 + random(index, 3) * 0.31)
        var light = (1 - progress) * Math.min(progress * 12, 1)
            * (0.64 + 0.36 * Math.sin(phase * turn * 4 + index))
        draw(x, y, glyphs.indexOf(sparks[index % sparks.length]), 6 + index % 6, clamp(light * 1.15))
    }
}

function colorsFor(banked) {
    return (banked ? bankedPalette : palette).concat(iron, ashColors, boneColors)
}

function visitCells(phase, banked, draw) {
    var ashStart = palette.length + iron.length
    var boneStart = ashStart + ashColors.length
    var intensity = banked ? 0.88 : 1.07
    for (var index = 0; index < grid.length; ++index) {
        var cell = grid[index]
        var wrap = wrappingFlame(cell.x, cell.y, phase, intensity * (banked ? 0.72 : 1))
        var core = flame(cell.x, banked ? cell.y * 1.24 : cell.y, phase, intensity)
        var fire = Math.max(core, wrap.heat + core * 0.42)
        var pulse = 0.87 + 0.13 * Math.sin(phase * turn * 2 + cell.grain * 5)
        var heat = clamp(Math.max(cell.cinder * pulse * 0.78, fire * (0.83 + cell.grain * 0.24)))
        var reflection = clamp(cell.sword * (0.91 + fire * 0.48))

        if (cell.bone >= 0 && !(cell.y > 0.07 && heat > 0.83)) {
            var warmShade = Math.min(boneColors.length - 1, cell.bone + (cell.bone >= 2 && fire > 0.35 ? 1 : 0))
            var boneGlyph = (cell.grain < 0.45 ? ".:;*ox" : ".:,/x%")[cell.bone]
            draw(cell.col, cell.row, glyphs.indexOf(boneGlyph), boneStart + warmShade)
        } else if (cell.sword > 0 && wrap.front < 0.49) {
            var ironIndex = palette.length + Math.floor(reflection * (iron.length - 1))
            draw(cell.col, cell.row, glyphs.indexOf(reflection > 0.55 ? "/" : ":"), ironIndex)
        } else if (heat > 0.085) {
            var colorIndex = Math.floor(heat * (palette.length - 1))
            var glyphIndex = 1 + Math.floor(Math.pow(heat, 0.75) * (glyphs.length - 2))
            draw(cell.col, cell.row, glyphIndex, colorIndex)
        } else if (cell.ground > 0.11) {
            var ashShade = Math.floor(cell.ground * (ashColors.length - 0.01))
            draw(cell.col, cell.row, glyphs.indexOf(".,:;"[ashShade]), ashStart + ashShade)
        }
    }
}

function paint(ctx, width, height, phase, banked) {
    ctx.fillStyle = banked ? "#060506" : "#070605"
    ctx.fillRect(0, 0, width, height)
    drawGlow(ctx, width, height, phase)

    var cellWidth = width / columns
    var cellHeight = height / rows
    var colors = colorsFor(banked)
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.font = "9.5px monospace"

    visitCells(phase, banked, function (col, row, glyph, color) {
        ctx.fillStyle = colors[color]
        ctx.fillText(glyphs[glyph], (col + 0.5) * cellWidth, (row + 0.5) * cellHeight)
    })
    visitEmbers(phase, banked, function (x, y, glyph, color, opacity) {
        ctx.globalAlpha = opacity
        ctx.fillStyle = colors[color]
        ctx.fillText(glyphs[glyph], x * width, y * height)
    })
    ctx.globalAlpha = 1
}
