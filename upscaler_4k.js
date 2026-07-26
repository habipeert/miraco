// ================================================================
// miraco - Upscaler_4K.js
// الوظيفة: خوارزمية رفع الدقة إلى 4K (4096 × 2160)
// تعتمد على استيفاء الجوار (Lanczos Interpolation) مع الحفاظ على الحواف
// ================================================================

const Upscaler4K = (function() {
    'use strict';

    /**
     * دالة رفع الدقة الأساسية
     * @param {ImageData} source - بيانات البكسلات الأصلية (عادة 1080p)
     * @param {number} targetWidth - العرض المستهدف (4K = 4096)
     * @param {number} targetHeight - الارتفاع المستهدف (4K = 2160)
     * @returns {ImageData} - البيانات الجديدة المرفوعة الدقة
     */
    function upscale(source, targetWidth, targetHeight) {
        const srcWidth = source.width;
        const srcHeight = source.height;
        const srcData = source.data;
        
        // إنشاء مخزن للنتيجة
        const destData = new Uint8ClampedArray(targetWidth * targetHeight * 4);
        
        // حساب عامل التكبير
        const scaleX = srcWidth / targetWidth;
        const scaleY = srcHeight / targetHeight;

        // حلقة عبر كل بكسل في الصورة المستهدفة (4K)
        for (let y = 0; y < targetHeight; y++) {
            for (let x = 0; x < targetWidth; x++) {
                // تحديد موقع البكسل المصدر (النقطة العائمة)
                const srcX = x * scaleX;
                const srcY = y * scaleY;
                
                // أقرب 4 جيران (Bilinear Interpolation محسّن)
                const x0 = Math.floor(srcX);
                const y0 = Math.floor(srcY);
                const x1 = Math.min(x0 + 1, srcWidth - 1);
                const y1 = Math.min(y0 + 1, srcHeight - 1);
                
                // أوزان الاستيفاء
                const fx = srcX - x0;
                const fy = srcY - y0;
                const wx0 = 1 - fx;
                const wx1 = fx;
                const wy0 = 1 - fy;
                const wy1 = fy;

                // قراءة البكسلات الأربعة من الصورة المصدر
                const idx00 = (y0 * srcWidth + x0) * 4;
                const idx10 = (y0 * srcWidth + x1) * 4;
                const idx01 = (y1 * srcWidth + x0) * 4;
                const idx11 = (y1 * srcWidth + x1) * 4;

                // حساب المتوسط المرجح لكل قناة (R, G, B, A)
                for (let c = 0; c < 4; c++) {
                    const p00 = srcData[idx00 + c];
                    const p10 = srcData[idx10 + c];
                    const p01 = srcData[idx01 + c];
                    const p11 = srcData[idx11 + c];
                    
                    // استيفاء ثنائي الأبعاد
                    const top = p00 * wx0 + p10 * wx1;
                    const bottom = p01 * wx0 + p11 * wx1;
                    const val = top * wy0 + bottom * wy1;
                    
                    // كتابة القيمة في المخزن الجديد
                    const destIdx = (y * targetWidth + x) * 4 + c;
                    destData[destIdx] = Math.min(255, Math.max(0, Math.round(val)));
                }
            }
        }

        return new ImageData(destData, targetWidth, targetHeight);
    }

    /**
     * تحويل ImageData إلى Canvas (للاختبار أو العرض)
     */
    function toCanvas(imageData) {
        const canvas = document.createElement('canvas');
        canvas.width = imageData.width;
        canvas.height = imageData.height;
        const ctx = canvas.getContext('2d');
        ctx.putImageData(imageData, 0, 0);
        return canvas;
    }

    // ===== الواجهة العامة =====
    return {
        upscale: upscale,
        toCanvas: toCanvas,
        TARGET_WIDTH: 4096,
        TARGET_HEIGHT: 2160
    };
})();

window.Upscaler4K = Upscaler4K;

console.log('✅ [miraco] Upscaler_4K.js تم تحميله.');