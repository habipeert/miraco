// ================================================================
// miraco - lut_processor.js
// الوظيفة: تطبيق الفلاتر (LUTs) على الصورة (سينمائي، أسود وأبيض، دافئ، إلخ)
// ================================================================

const LUTProcessor = (function() {
    'use strict';

    // ===== قائمة الفلاتر المدمجة =====
    const FILTERS = {
        'طبيعي': null, // لا تغيير
        'سينمائي': function(r, g, b) {
            // محاكاة تأثير سينمائي (تباين عالٍ، تشبع محسّن)
            const nr = Math.min(255, Math.max(0, r * 1.1 - 10));
            const ng = Math.min(255, Math.max(0, g * 0.95 + 15));
            const nb = Math.min(255, Math.max(0, b * 0.9 + 20));
            return { r: nr, g: ng, b: nb };
        },
        'أسود وأبيض': function(r, g, b) {
            const gray = 0.299 * r + 0.587 * g + 0.114 * b;
            return { r: gray, g: gray, b: gray };
        },
        'دافئ': function(r, g, b) {
            return { r: Math.min(255, r + 30), g: Math.min(255, g + 10), b: Math.max(0, b - 20) };
        },
        'بارد': function(r, g, b) {
            return { r: Math.max(0, r - 20), g: Math.min(255, g + 10), b: Math.min(255, b + 30) };
        },
        'سيبيا': function(r, g, b) {
            const gray = 0.299 * r + 0.587 * g + 0.114 * b;
            return { r: Math.min(255, gray + 30), g: Math.min(255, gray + 10), b: Math.max(0, gray - 20) };
        },
        'نيون': function(r, g, b) {
            return {
                r: Math.min(255, r * 1.5),
                g: Math.min(255, g * 1.2),
                b: Math.min(255, b * 1.8)
            };
        },
        'فينتج': function(r, g, b) {
            const gray = 0.299 * r + 0.587 * g + 0.114 * b;
            return {
                r: Math.min(255, gray + 20),
                g: Math.min(255, gray + 5),
                b: Math.max(0, gray - 10)
            };
        }
    };

    /**
     * تطبيق فلتر على بيانات الصورة
     * @param {ImageData} imageData - بيانات الصورة
     * @param {string} filterName - اسم الفلتر (من القائمة أعلاه)
     * @returns {ImageData} - بيانات الصورة بعد تطبيق الفلتر
     */
    function applyFilter(imageData, filterName) {
        const filter = FILTERS[filterName];
        if (!filter || filterName === 'طبيعي') {
            return imageData;
        }

        const data = imageData.data;
        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const result = filter(r, g, b);
            data[i] = result.r;
            data[i + 1] = result.g;
            data[i + 2] = result.b;
        }
        return imageData;
    }

    /**
     * تطبيق فلتر مخصص عبر تحميل LUT (جدول ألوان)
     * @param {ImageData} imageData - بيانات الصورة
     * @param {Array} lut - جدول ألوان (256×3)
     * @returns {ImageData}
     */
    function applyCustomLUT(imageData, lut) {
        if (!lut || lut.length !== 256) {
            console.warn('⚠️ [LUTProcessor] LUT غير صالح، يجب أن يحتوي على 256 مدخل.');
            return imageData;
        }

        const data = imageData.data;
        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            // مؤشر تقريبي للـ LUT (محاكاة)
            const idx = Math.round((r + g + b) / 3);
            const lutIdx = Math.min(255, Math.max(0, idx));
            data[i] = lut[lutIdx][0] || r;
            data[i + 1] = lut[lutIdx][1] || g;
            data[i + 2] = lut[lutIdx][2] || b;
        }
        return imageData;
    }

    /**
     * الحصول على قائمة الفلاتر المتاحة
     */
    function getAvailableFilters() {
        return Object.keys(FILTERS);
    }

    // ===== الواجهة العامة =====
    return {
        applyFilter: applyFilter,
        applyCustomLUT: applyCustomLUT,
        getAvailableFilters: getAvailableFilters,
        FILTERS: FILTERS
    };
})();

window.LUTProcessor = LUTProcessor;

console.log('✅ [miraco] lut_processor.js تم تحميله.');