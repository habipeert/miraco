// ================================================================
// miraco - engine/precompute/Precompute_Manager.js
// الوظيفة: إدارة الحسابات المسبقة للجودات والإطارات
// ================================================================

const PrecomputeManager = (function() {
    'use strict';

    let cache = {};
    let isPrecomputing = false;

    function precomputeFrame(frameIndex, quality) {
        const cacheKey = `frame_${frameIndex}_${quality}`;
        if (cache[cacheKey]) {
            console.log(`📦 [PrecomputeManager] إطار ${frameIndex} موجود في الكاش (${quality})`);
            return cache[cacheKey];
        }
        console.log(`⚙️ [PrecomputeManager] حساب مسبق للإطار ${frameIndex} بجودة ${quality}...`);
        const result = {
            frameIndex: frameIndex,
            quality: quality,
            data: new Float32Array(1920 * 1080 * 4),
            timestamp: Date.now()
        };
        cache[cacheKey] = result;
        return result;
    }

    function precomputeFrames(startFrame, endFrame, quality, callback) {
        if (isPrecomputing) {
            console.warn('⚠️ [PrecomputeManager] عملية حساب مسبق جارية بالفعل.');
            return;
        }
        isPrecomputing = true;
        console.log(`🔄 [PrecomputeManager] بدء الحساب المسبق للإطارات ${startFrame}->${endFrame} (${quality})`);
        let count = 0;
        const total = endFrame - startFrame + 1;
        for (let i = startFrame; i <= endFrame; i++) {
            precomputeFrame(i, quality);
            count++;
            if (count % 10 === 0) {
                console.log(`📊 [PrecomputeManager] تقدم: ${count}/${total} إطار`);
            }
        }
        isPrecomputing = false;
        console.log(`✅ [PrecomputeManager] اكتمل الحساب المسبق لـ ${total} إطار (${quality})`);
        if (typeof callback === 'function') {
            callback(total);
        }
    }

    function clearCache() {
        const size = Object.keys(cache).length;
        cache = {};
        console.log(`🧹 [PrecomputeManager] تم تنظيف الكاش (${size} عنصر)`);
    }

    function getCachedFrame(frameIndex, quality) {
        const key = `frame_${frameIndex}_${quality}`;
        return cache[key] || null;
    }

    return {
        precomputeFrame: precomputeFrame,
        precomputeFrames: precomputeFrames,
        clearCache: clearCache,
        getCachedFrame: getCachedFrame,
        isPrecomputing: function() { return isPrecomputing; }
    };
})();

window.PrecomputeManager = PrecomputeManager;
console.log('✅ [miraco] Precompute_Manager.js تم تحميله.');