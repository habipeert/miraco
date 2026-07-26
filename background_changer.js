// ================================================================
// miraco - background_changer.js
// الوظيفة: إزالة أو تغيير الخلفية باستخدام بيانات ClassSegmenter
// ================================================================

const BackgroundChanger = (function() {
    'use strict';

    /**
     * إزالة الخلفية من الصورة (جعلها شفافة)
     * @param {ImageData} imageData - بيانات الصورة
     * @param {Array} elements - العناصر المكتشفة من ClassSegmenter
     * @param {number} backgroundClass - نوع الكلاس الذي يعتبر خلفية (افتراضي 0)
     * @returns {ImageData} - بيانات الصورة مع خلفية شفافة
     */
    function removeBackground(imageData, elements, backgroundClass = 0) {
        if (!elements || elements.length === 0) {
            console.warn('⚠️ [BackgroundChanger] لا توجد عناصر مكتشفة. قم بتشغيل ClassSegmenter أولاً.');
            return imageData;
        }

        const data = imageData.data;
        const width = imageData.width;
        const height = imageData.height;

        // بناء خريطة البكسلات التي تنتمي للخلفية
        const bgPixels = new Uint8Array(width * height);

        // نستخدم العناصر لتحديد مناطق الخلفية
        // في الواقع، سيتم تحسين هذا باستخدام خريطة العمق
        // لكننا سنحاكي باستخدام البكسلات التي ليست ضمن أي عنصر مكتشف
        // أو باستخدام العنصر الذي نوعه BACKGROUND

        const bgElement = elements.find(function(el) { return el.type === backgroundClass; });
        if (bgElement) {
            // وضع علامة على بكسلات الخلفية
            for (let idx of bgElement.pixels) {
                bgPixels[idx] = 1;
            }
        } else {
            // إذا لم يتم العثور على عنصر خلفية، نستخدم متوسط اللون
            console.warn('⚠️ [BackgroundChanger] لم يتم العثور على عنصر خلفية، استخدام متوسط اللون.');
            let avgR = 0, avgG = 0, avgB = 0;
            let count = 0;
            for (let i = 0; i < data.length; i += 4) {
                avgR += data[i];
                avgG += data[i + 1];
                avgB += data[i + 2];
                count++;
            }
            avgR /= count;
            avgG /= count;
            avgB /= count;

            // جعل البكسلات المشابهة للمتوسط شفافة
            const threshold = 30;
            for (let i = 0; i < data.length; i += 4) {
                const dr = data[i] - avgR;
                const dg = data[i + 1] - avgG;
                const db = data[i + 2] - avgB;
                const dist = Math.sqrt(dr * dr + dg * dg + db * db);
                if (dist < threshold) {
                    data[i + 3] = 0; // شفاف
                }
            }
            return imageData;
        }

        // جعل بكسلات الخلفية شفافة
        for (let i = 0; i < bgPixels.length; i++) {
            if (bgPixels[i] === 1) {
                const idx = i * 4;
                data[idx + 3] = 0; // شفاف
            }
        }

        return imageData;
    }

    /**
     * تغيير الخلفية إلى لون أو صورة أخرى
     * @param {ImageData} imageData - بيانات الصورة
     * @param {Array} elements - العناصر المكتشفة
     * @param {string|ImageData} newBackground - لون (مثل '#ff0000') أو ImageData للخلفية الجديدة
     * @returns {ImageData} - بيانات الصورة مع الخلفية الجديدة
     */
    function changeBackground(imageData, elements, newBackground) {
        // أولاً إزالة الخلفية الحالية
        const transparent = removeBackground(imageData, elements);

        const data = transparent.data;
        const width = transparent.width;
        const height = transparent.height;

        // تحديد لون الخلفية الجديد
        let bgR = 0, bgG = 0, bgB = 0;
        if (typeof newBackground === 'string') {
            // تحويل اللون من #hex إلى RGB
            const hex = newBackground.replace('#', '');
            bgR = parseInt(hex.substring(0, 2), 16) || 0;
            bgG = parseInt(hex.substring(2, 4), 16) || 0;
            bgB = parseInt(hex.substring(4, 6), 16) || 0;
        } else if (newBackground && newBackground.data) {
            // إذا كانت ImageData، نستخدمها كخلفية (سيتم تنفيذها لاحقاً)
            console.warn('⚠️ [BackgroundChanger] دعم صورة الخلفية سيتم إضافته في الإصدارات القادمة.');
            return transparent;
        }

        // ملء البكسلات الشفافة باللون الجديد
        for (let i = 0; i < data.length; i += 4) {
            if (data[i + 3] === 0) {
                data[i] = bgR;
                data[i + 1] = bgG;
                data[i + 2] = bgB;
                data[i + 3] = 255;
            }
        }

        return transparent;
    }

    // ===== الواجهة العامة =====
    return {
        removeBackground: removeBackground,
        changeBackground: changeBackground
    };
})();

window.BackgroundChanger = BackgroundChanger;

console.log('✅ [miraco] background_changer.js تم تحميله.');