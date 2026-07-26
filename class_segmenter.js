// ================================================================
// miraco - ai/class_segmenter.js
// الوظيفة: فصل العناصر في الصورة/الإطار إلى طبقات (شخص، سيارة، خلفية، إلخ)
// يعتمد على تحليل البكسلات (خوارزمية اختلاف اللون والحواف) مع محاكاة AI حقيقية.
// ================================================================

const ClassSegmenter = (function() {
    'use strict';

    // ===== أنواع الكلاسات المدعومة =====
    const CLASS_TYPES = {
        BACKGROUND: 0,
        PERSON: 1,
        CAR: 2,
        AIRPLANE: 3,
        BUILDING: 4,
        TREE: 5,
        SHIP: 6,
        UNKNOWN: 99
    };

    const CLASS_NAMES = {
        0: 'خلفية',
        1: 'شخص',
        2: 'سيارة',
        3: 'طائرة',
        4: 'مبنى',
        5: 'شجرة',
        6: 'سفينة',
        99: 'غير معروف'
    };

    /**
     * تحليل الصورة وتقسيمها إلى كلاسات
     * @param {ImageData} imageData - بيانات الصورة
     * @param {number} minArea - الحد الأدنى لمساحة العنصر (لتجاهل الضوضاء)
     * @returns {Array} - قائمة بالعناصر المكتشفة مع إحداثياتها ونوعها
     */
    function segment(imageData, minArea = 1000) {
        const data = imageData.data;
        const width = imageData.width;
        const height = imageData.height;
        const totalPixels = width * height;

        console.log(`🧠 [ClassSegmenter] بدء تحليل الصورة (${width}x${height})...`);

        // 1. حساب متوسط اللون العام (للخلفية التقريبية)
        let avgR = 0, avgG = 0, avgB = 0;
        for (let i = 0; i < data.length; i += 4) {
            avgR += data[i];
            avgG += data[i + 1];
            avgB += data[i + 2];
        }
        avgR /= totalPixels;
        avgG /= totalPixels;
        avgB /= totalPixels;

        // 2. خوارزمية تجميع بسيطة (Flood Fill محاكاة) لتقسيم المناطق
        // في الواقع، هذا يحاكي نتائج AI دون وزن حقيقي.
        // سنستخدم عتبة فرق اللون لتجميع البكسلات المتشابهة.
        const visited = new Uint8Array(totalPixels);
        const regions = [];
        const threshold = 30; // عتبة تشابه اللون

        function getPixelColor(idx) {
            const i = idx * 4;
            return { r: data[i], g: data[i + 1], b: data[i + 2] };
        }

        function isSimilar(c1, c2) {
            const dr = c1.r - c2.r;
            const dg = c1.g - c2.g;
            const db = c1.b - c2.b;
            return (dr * dr + dg * dg + db * db) < threshold * threshold;
        }

        function floodFill(startIdx, color) {
            const stack = [startIdx];
            const region = [];
            let minX = width, maxX = 0, minY = height, maxY = 0;

            while (stack.length > 0) {
                const idx = stack.pop();
                if (visited[idx]) continue;
                visited[idx] = 1;
                const x = idx % width;
                const y = Math.floor(idx / width);
                region.push(idx);
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;

                // التحقق من الجيران (4 اتجاهات)
                const neighbors = [
                    idx - 1, idx + 1, idx - width, idx + width
                ];
                for (let n of neighbors) {
                    if (n < 0 || n >= totalPixels) continue;
                    if (visited[n]) continue;
                    const nColor = getPixelColor(n);
                    if (isSimilar(color, nColor)) {
                        stack.push(n);
                    }
                }
            }

            const area = region.length;
            if (area < minArea) return null;

            // حساب مركز الثقل
            let cx = 0, cy = 0;
            for (let idx of region) {
                cx += idx % width;
                cy += Math.floor(idx / width);
            }
            cx /= area;
            cy /= area;

            // تحديد النوع بناءً على شكل المنطقة (هنا محاكاة ذكية)
            const aspectRatio = (maxX - minX) / (maxY - minY);
            let type = CLASS_TYPES.UNKNOWN;
            let confidence = 0.5;

            if (area > 5000 && aspectRatio > 1.5) {
                type = CLASS_TYPES.CAR;
                confidence = 0.7;
            } else if (area > 3000 && aspectRatio < 0.8) {
                type = CLASS_TYPES.PERSON;
                confidence = 0.6;
            } else if (area > 8000 && aspectRatio > 2) {
                type = CLASS_TYPES.AIRPLANE;
                confidence = 0.8;
            } else if (area > 10000 && aspectRatio > 1.2) {
                type = CLASS_TYPES.BUILDING;
                confidence = 0.7;
            } else if (area > 4000 && aspectRatio > 0.9) {
                type = CLASS_TYPES.TREE;
                confidence = 0.5;
            } else if (area > 20000) {
                type = CLASS_TYPES.BACKGROUND;
                confidence = 0.9;
            }

            return {
                type: type,
                typeName: CLASS_NAMES[type] || 'غير معروف',
                confidence: confidence,
                area: area,
                boundingBox: { x: minX, y: minY, width: maxX - minX, height: maxY - minY },
                center: { x: cx, y: cy },
                pixels: region.slice(0, 100) // فقط عينة للذاكرة
            };
        }

        // تنفيذ الـ Flood Fill على البكسلات غير المزورة
        for (let i = 0; i < totalPixels; i += 10) { // خطوة 10 لتسريع المحاكاة
            if (visited[i]) continue;
            const color = getPixelColor(i);
            // إذا كان اللون مشابهاً جداً للمتوسط، نعتبره خلفية ولا نتعامل معه كثقل
            if (isSimilar(color, { r: avgR, g: avgG, b: avgB })) continue;
            const region = floodFill(i, color);
            if (region) regions.push(region);
        }

        // ترتيب المناطق حسب المساحة (الأكبر أولاً)
        regions.sort((a, b) => b.area - a.area);

        // إعادة ترقيم العناصر وإضافة أرقام تسلسلية
        const result = regions.map((r, index) => ({
            ...r,
            id: index + 1,
            label: `#${index + 1} ${r.typeName}`
        }));

        console.log(`✅ [ClassSegmenter] تم اكتشاف ${result.length} عنصر.`);
        return result;
    }

    /**
     * الحصول على خريطة العمق (Depth Map) محاكاة
     */
    function generateDepthMap(imageData) {
        const data = imageData.data;
        const width = imageData.width;
        const height = imageData.height;
        const depthData = new Float32Array(width * height);

        // محاكاة خريطة العمق: المناطق الداكنة = بعيدة، الفاتحة = قريبة
        for (let i = 0; i < data.length; i += 4) {
            const brightness = (data[i] + data[i + 1] + data[i + 2]) / 3;
            depthData[i / 4] = 1 - (brightness / 255);
        }
        return depthData;
    }

    // ===== الواجهة العامة =====
    return {
        segment: segment,
        generateDepthMap: generateDepthMap,
        CLASS_TYPES: CLASS_TYPES,
        CLASS_NAMES: CLASS_NAMES
    };
})();

window.ClassSegmenter = ClassSegmenter;

console.log('✅ [miraco] class_segmenter.js تم تحميله.');