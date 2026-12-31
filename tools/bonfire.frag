#version 440

layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;

layout(std140, binding = 0) uniform Scene {
    mat4 qt_Matrix;
    float qt_Opacity;
    vec2 gridSize;
    vec2 frameTile;
    float phase;
    vec2 glyphAtlasSize;
    float firelight;
    float ignitionFlash;
    vec2 hiltPosition;
} scene;

layout(binding = 1) uniform sampler2D cellTexture;
layout(binding = 2) uniform sampler2D glyphTexture;

void main()
{
    vec2 uv = qt_TexCoord0;
    vec2 grid = uv * scene.gridSize;
    vec2 atlasSize = scene.gridSize * 8.0 + vec2(0.0, 1.0);
    vec2 sampleCell = scene.frameTile * scene.gridSize + floor(grid) + 0.5;
    vec3 data = texture(cellTexture, sampleCell / atlasSize).rgb;
    float glyph = floor(data.r * 255.0 + 0.5);

    vec2 glowPosition = (uv - vec2(0.5, 0.755)) / vec2(0.365, 0.23);
    float glow = (1.0 - smoothstep(0.04, 1.0, length(glowPosition)))
        * (0.032 + scene.firelight * (0.078 + sin(6.2831853 * scene.phase) * 0.017)
           + 0.15 * scene.ignitionFlash);
    vec4 color = vec4(vec3(0.65, 0.23, 0.065) * glow, glow);
    if (scene.ignitionFlash > 0.0) {
        float distanceToHilt = length((uv - scene.hiltPosition) * vec2(1.0, 0.80));
        float spark = (1.0 - smoothstep(0.001, 0.042, distanceToHilt)) * scene.ignitionFlash * 0.64;
        color += vec4(vec3(1.0, 0.67, 0.29) * spark, spark) * (1.0 - color.a);
    }

    vec2 footprint = fwidth(grid) * 0.27;
    if (glyph > 0.5) {
        vec2 local = fract(grid);
        vec2 glyphOrigin = vec2(glyph * 24.0, 0.0);
        vec2 glyphScale = vec2(24.0, 30.0);
        float coverage = 0.0;

        // Sample across the pixel footprint so thin strokes survive at small scales.
        for (int row = 0; row < 2; ++row) {
            for (int col = 0; col < 2; ++col) {
                vec2 delta = (vec2(col, row) * 2.0 - 1.0) * footprint;
                vec2 point = clamp((local + delta) * glyphScale, vec2(0.5), glyphScale - 0.5);
                coverage += texture(glyphTexture, (glyphOrigin + point) / scene.glyphAtlasSize).a;
            }
        }

        coverage = min(coverage * 0.29, 1.0) * data.b;
        float paletteIndex = floor(data.g * 255.0 + 0.5);
        // Fire and sparks occupy entries 0–12. The bone and metal palette stays readable.
        if (paletteIndex < 13.0) {
            paletteIndex = max(0.0, paletteIndex - floor((1.0 - scene.firelight) * 6.0 + 0.5));
            coverage *= 0.42 + 0.58 * scene.firelight;
            paletteIndex = min(12.0, paletteIndex + floor(4.0 * scene.ignitionFlash));
        }
        vec2 swatch = vec2(paletteIndex + 0.5, atlasSize.y - 0.5) / atlasSize;
        vec3 ink = texture(cellTexture, swatch).rgb;
        // Skull rims use the four entries following the bone palette.
        if (paletteIndex >= 34.0)
            ink *= 0.49 + 0.51 * max(scene.firelight, scene.ignitionFlash);
        color = vec4(ink * coverage, coverage) + color * (1.0 - coverage);
    }

    fragColor = color * scene.qt_Opacity;
}
