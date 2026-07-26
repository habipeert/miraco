// ================================================================
// miraco - post_processor.js (المعدل لاستخدام AdjustmentProcessor)
// ================================================================

const PostProcessor = (function() {
    'use strict';

    // ===== تطبيق المعالجة اللاحقة على بيانات الصورة =====
    function apply(imageData, settings) {
        if (!imageData) return imageData;

        var data = imageData.data;
        var width = imageData.width;
        var height = imageData.height;
        var outputData = new Uint8ClampedArray(data);

        // 1. شحذ الحواف (Sharpness)
        var sharpness = settings.sharpness || 0;
        if (sharpness > 0) {
            var intensity = sharpness / 100;
            outputData = applySharpness(outputData, width, height, intensity);
        }

        // 2. تنعيم الحواف (Anti-Aliasing) - إذا كانت الضبابية عالية
        var blur = settings.blur || 0;
        if (blur > 20) {
            outputData = applyAntiAlias(outputData, width, height);
        }

        // 3. إضافة حبيبات سينمائية (Grain)
        var grain = settings.grain || 0;
        if (grain > 0) {
            var grainIntensity = grain / 100;
            outputData = applyFilmGrain(outputData, width, height, grainIntensity);
        }

        return new ImageData(outputData, width, height);
    }

    // ===== شحذ الحواف باستخدام مرشح Unsharp Mask =====
    function applySharpness(data, width, height, intensity) {
        var output = new Uint8ClampedArray(data);
        var kernel = [-1, -1, -1, -1, 9, -1, -1, -1, -1];

        for (var y = 1; y < height - 1; y++) {
            for (var x = 1; x < width - 1; x++) {
                var idx = (y * width + x) * 4;
                var r = 0, g = 0, b = 0;
                var ki = 0;
                for (var dy = -1; dy <= 1; dy++) {
                    for (var dx = -1; dx <= 1; dx++) {
                        var ni = ((y + dy) * width + (x + dx)) * 4;
                        var w = kernel[ki];
                        r += data[ni] * w;
                        g += data[ni + 1] * w;
                        b += data[ni + 2] * w;
                        ki++;
                    }
                }
                // مزج النتيجة مع الأصل حسب الـ Intensity
                var origR = data[idx], origG = data[idx + 1], origB = data[idx + 2];
                output[idx] = Math.min(255, Math.max(0, Math.round(origR + (r - origR) * intensity)));
                output[idx + 1] = Math.min(255, Math.max(0, Math.round(origG + (g - origG) * intensity)));
                output[idx + 2] = Math.min(255, Math.max(0, Math.round(origB + (b - origB) * intensity)));
                output[idx + 3] = data[idx + 3]; // Alpha
            }
        }
        return output;
    }

    // ===== تنعيم الحواف (Anti-Aliasing) =====
    function applyAntiAlias(data, width, height) {
        var output = new Uint8ClampedArray(data);
        for (var y = 1; y < height - 1; y++) {
            for (var x = 1; x < width - 1; x++) {
                var idx = (y * width + x) * 4;
                var r = 0, g = 0, b = 0;
                var count = 0;
                for (var dy = -1; dy <= 1; dy++) {
                    for (var dx = -1; dx <= 1; dx++) {
                        var ni = ((y + dy) * width + (x + dx)) * 4;
                        r += data[ni];
                        g += data[ni + 1];
                        b += data[ni + 2];
                        count++;
                    }
                }
                output[idx] = Math.round(r / count);
                output[idx + 1] = Math.round(g / count);
                output[idx + 2] = Math.round(b / count);
                output[idx + 3] = data[idx + 3];
            }
        }
        return output;
    }

    // ===== إضافة حبيبات فيلم سينمائي =====
    function applyFilmGrain(data, width, height, intensity) {
        var output = new Uint8ClampedArray(data);
        for (var i = 0; i < data.length; i += 4) {
            var noise = (Math.random() - 0.5) * 20 * intensity;
            output[i] = Math.min(255, Math.max(0, data[i] + noise));
            output[i + 1] = Math.min(255, Math.max(0, data[i + 1] + noise));
            output[i + 2] = Math.min(255, Math.max(0, data[i + 2] + noise));
            output[i + 3] = data[i + 3];
        }
        return output;
    }

    // ===== الواجهة العامة =====
    return {
        apply: apply
    };
})();

window.PostProcessor = PostProcessor;

console.log('✅ [miraco] post_processor.js (المعدل) تم تحميله.');