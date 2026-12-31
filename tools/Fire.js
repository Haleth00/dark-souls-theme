.pragma library

var columns = 144
var rows = 81
var glyphs = " .,:;'~+*/ox%#@"
var turn = 2 * Math.PI
var palette = [
    "#28150f", "#3b1b10", "#50220f", "#6c2c14", "#843818",
    "#a04a1b", "#bb5d25", "#d37933", "#e79a47", "#f0b462",
    "#f6ca87", "#f8dea9", "#fff1c8"
]
var bankedPalette = [
    "#211017", "#31141a", "#451b1e", "#592420", "#713023",
    "#863c2a", "#a14c2e", "#b56137", "#c47746", "#d18c56",
    "#dfa26c", "#e8b786", "#f0ca9b"
]
var iron = ["#403934", "#665b4f", "#8a7a66", "#baa182", "#dfb77f"]
var ashColors = ["#211a18", "#322822", "#4c3f35", "#635347"]
var boneColors = ["#17100d", "#36261d", "#65503b", "#927855", "#cbb18a", "#ecd6ad"]
// Dots leave the background visible. Digits shade each skull, including its eye sockets.
var skulls = [
    { col: 86, row: 62, pixels: [
        ".....3333.....",
        "...34555433...",
        "..3455554432..",
        ".345444443322.",
        ".344444433322.",
        ".342000320022.",
        ".341000310012.",
        "..3310332102..",
        "..3430201232..",
        "...33212232...",
        "...34343432...",
        "....232323....",
        ".....2222....."
    ] },
    { col: 43, row: 64, pixels: [
        "....3343....",
        "..3345543...",
        ".234444442..",
        ".233444332..",
        ".233200232..",
        "..23200032..",
        "..23310232..",
        "...3222032..",
        "....232432..",
        ".....2232...",
        "......22...."
    ] }
]
var bones = [
    [-0.63, -0.11, -0.22, 0.16],
    [-0.28, -0.23, 0.26, 0.17],
    [ 0.05, -0.13, -0.35, 0.15],
    [ 0.25, -0.25, -0.10, 0.15],
    [ 0.62, -0.16, 0.28, 0.18]
]

function fract(value) {
    return value - Math.floor(value)
}

function clamp(value) {
    return Math.max(0, Math.min(1, value))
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

function boneShade(col, row, x, y, grain) {
    for (var index = 0; index < skulls.length; ++index) {
        var skull = skulls[index]
        var maskRow = skull.pixels[row - skull.row]
        var shade = maskRow && maskRow[col - skull.col]
        if (shade && shade !== ".")
            return Number(shade)
    }

    for (var bone of bones) {
        var dx = x - bone[0]
        var dy = y - bone[1]
        var along = Math.abs(dx * Math.cos(bone[2]) + dy * Math.sin(bone[2]))
        var across = dy * Math.cos(bone[2]) - dx * Math.sin(bone[2])
        var end = (along - bone[3] + 0.018) / 0.04
        var lobe = (Math.abs(across) - 0.011) / 0.024
        if ((along < bone[3] && Math.abs(across) < 0.016) || end * end + lobe * lobe < 1)
            return across > 0.001 ? 4 : 2 + Math.floor(grain * 2)
    }
    return -1
}

function swordLight(x, y, grain) {
    // Coordinates follow the blade's tilt so the hilt and edge stay fixed.
    var across = x - (0.02 + y * 0.20)
    var along = y + across * 0.20
    var edge = Math.abs(across)

    if (along >= 0.10 && along < 0.89 && edge < 0.039)
        return across > 0.013 ? 0.76 : 0.27 + grain * 0.23

    var guardHeight = 0.89 - edge * 0.11
    if (edge < 0.19 && Math.abs(along - guardHeight) < 0.017)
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
            var bone = y < 0.12 && y > -0.32 ? boneShade(col, row, x, y, grain) : -1

            if (ground > 0 || bone >= 0 || sword > 0 || (Math.abs(x) < 0.79 && y > 0 && y < 1.18))
                cells.push({ col, row, x, y, grain, ground, cinder, bone, sword })
        }
    }

    return cells
}

var grid = buildGrid()

function flame(x, y, phase) {
    if (y <= 0 || y >= 1.18)
        return 0

    var rising = y * 3.8
    var curl = (noise(8, rising * 0.65 - phase * 4, 4) - 0.5) * (0.24 + y * 0.28)
    var sway = 0.072 * Math.sin(y * 10 - phase * turn) * y
    var spread = 0.44 * Math.exp(-y * 4.4) + 0.105
    var center = (x - y * 0.16 - curl - sway) / spread
    var body = Math.exp(-center * center)
    var turbulent = noise(x * 9.3 - curl, rising - phase * 6, 6) * 0.73
        + noise(x * 21 - curl, rising * 2.3 - phase * 13, 13) * 0.27
    var tongues = clamp((turbulent - 0.18) * 1.63)
    var core = body * tongues * Math.pow(1 - y / 1.18, 0.65)
    var base = Math.exp(-x * x * 5 - Math.pow((y - 0.13) * 7.3, 2))
    var lick = Math.pow(Math.max(0, Math.cos(x * 23 + y * 12 - phase * turn * 2)), 2)
    return clamp(core * 1.64 + base * (0.31 + lick * 0.40))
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
    for (var index = 0; index < grid.length; ++index) {
        var cell = grid[index]
        var fire = banked ? flame(cell.x, cell.y * 1.65, phase) * 0.88
                          : flame(cell.x, cell.y, phase)
        var pulse = 0.87 + 0.13 * Math.sin(phase * turn * 2 + cell.grain * 5)
        var heat = clamp(Math.max(cell.cinder * pulse * 0.78, fire * (0.66 + cell.grain * 0.49)))
        var reflection = clamp(cell.sword * (0.91 + fire * 0.48))

        if (cell.bone >= 0) {
            var warmShade = Math.min(boneColors.length - 1, cell.bone + (cell.bone >= 2 && fire > 0.5 ? 1 : 0))
            draw(cell.col, cell.row, glyphs.indexOf(".:;ox#"[cell.bone]), boneStart + warmShade)
        } else if (cell.sword > 0) {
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
