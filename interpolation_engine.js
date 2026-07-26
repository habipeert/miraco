// ================================================================
// miraco - Interpolation_Engine.js
// الوظيفة: توليد الإطارات البينية (Frame Interpolation) للوصول إلى 120 إطاراً في الثانية
// تعتمد على متجهات الحركة (Motion Vectors) المحسوبة مسبقاً
// ================================================================

const InterpolationEngine = (function() {
    'use strict';

    /**
     * توليد إطارات بينية بين إطارين رئيسيين
     * @param {ImageData} frameA - الإطار الأساسي الأول
     * @param {ImageData} frameB - الإطار الأساسي الثاني
     * @param {Array} motionVectors - متجهات الحركة لكل كتلة (Block)
     * @param {number} count - عدد الإطارات المراد توليدها بينهما
     * @returns {Array<ImageData>} - قائمة بالإطارات المُولَّدة
     */
    function generateIntermediates(frameA, frameB, motionVectors, count) {
        if (count <= 0) return [];

        const width = frameA.width;
        const height = frameA.height;
        const dataA = frameA.data;
        const dataB = frameB.data;
        const results = [];

        // حجم الكتلة (Block) للمتجهات (مثلاً 16x16 بكسل)
        const blockSize = 16;
        const blocksX = Math.ceil(width / blockSize);
        const blocksY = Math.ceil(height / blockSize);

        // لكل إطار وسيط
        for (let t = 1; t <= count; t++) {
            const factor = t / (count + 1); // 0.1, 0.2, ... 0.9
            const newData = new Uint8ClampedArray(dataA.length);

            // تطبيق الاستيفاء مع تعويض الحركة
            for (let by = 0; by < blocksY; by++) {
                for (let bx = 0; bx < blocksX; bx++) {
                    const blockIdx = by * blocksX + bx;
                    const vector = motionVectors[blockIdx] || { dx: 0, dy: 0 };
                    
                    // إزاحة الكتلة بناءً على متجه الحركة
                    const offsetX = vector.dx * factor;
                    const offsetY = vector.dy * factor;
                    
                    const startX = bx * blockSize;
                    const startY = by * blockSize;
                    const endX = Math.min(startX + blockSize, width);
                    const endY = Math.min(startY + blockSize, height);

                    for (let py = startY; py < endY; py++) {
                        for (let px = startX; px < endX; px++) {
                            // موقع البكسل في الإطار A مع إزاحة
                            const srcAX = Math.min(width - 1, Math.max(0, px + offsetX));
                            const srcAY = Math.min(height - 1, Math.max(0, py + offsetY));
                            const srcBX = Math.min(width - 1, Math.max(0, px - offsetX));
                            const srcBY = Math.min(height - 1, Math.max(0, py - offsetY));
                            
                            const idxA = (Math.round(srcAY) * width + Math.round(srcAX)) * 4;
                            const idxB = (Math.round(srcBY) * width + Math.round(srcBX)) * 4;
                            const destIdx = (py * width + px) * 4;

                            // مزج البكسلات مع تعويض الحركة
                            for (let c = 0; c < 4; c++) {
                                const valA = dataA[idxA + c];
                                const valB = dataB[idxB + c];
                                newData[destIdx + c] = Math.min(255, Math.max(0, Math.round(valA * (1 - factor) + valB * factor)));
                            }
                        }
                    }
                }
            }

            results.push(new ImageData(newData, width, height));
        }

        return results;
    }

    /**
     * توليد متجهات حركة وهمية (محاكاة) للاختبار
     */
    function generateMockVectors(width, height, blockSize = 16) {
        const blocksX = Math.ceil(width / blockSize);
        const blocksY = Math.ceil(height / blockSize);
        const vectors = [];
        for (let i = 0; i < blocksX * blocksY; i++) {
            vectors.push({
                dx: (Math.random() - 0.5) * 6,
                dy: (Math.random() - 0.5) * 6
            });
        }
        return vectors;
    }

    // ===== الواجهة العامة =====
    return {
        generateIntermediates: generateIntermediates,
        generateMockVectors: generateMockVectors
    };
})();

window.InterpolationEngine = InterpolationEngine;

console.log('✅ [miraco] Interpolation_Engine.js تم تحميله.');