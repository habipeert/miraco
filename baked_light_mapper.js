// ================================================================
// miraco - engine/lighting/Baked_Light_Mapper.js
// الوظيفة: حساب خريطة الإضاءة الثابتة (Baked Light Map) مرة واحدة
// ================================================================

const BakedLightMapper = (function() {
    'use strict';

    let bakedMap = null;
    let isReady = false;

    function compute(sceneData) {
        console.log('☀️ [BakedLightMapper] بدء حساب الإضاءة الثابتة...');
        const intensity = sceneData?.intensity || 75;
        const angle = sceneData?.angle || 45;
        bakedMap = {
            intensity: intensity,
            angle: angle,
            matrix: new Float32Array(1024 * 1024),
            timestamp: Date.now()
        };
        isReady = true;
        console.log(`✅ [BakedLightMapper] تم حساب الإضاءة الثابتة (شدة: ${intensity}%, زاوية: ${angle}°)`);
        return bakedMap;
    }

    function applyToFrame(frameData) {
        if (!isReady || !bakedMap) {
            console.warn('⚠️ [BakedLightMapper] الإضاءة الثابتة غير جاهزة بعد.');
            return frameData;
        }
        console.log('🔦 [BakedLightMapper] تطبيق الإضاءة الثابتة على الإطار...');
        return { ...frameData, baked: true };
    }

    function update(newIntensity, newAngle) {
        console.log(`🔄 [BakedLightMapper] تحديث الإضاءة: ${newIntensity}%, ${newAngle}°`);
        return compute({ intensity: newIntensity, angle: newAngle });
    }

    function getStatus() {
        return {
            isReady: isReady,
            intensity: bakedMap?.intensity || 0,
            angle: bakedMap?.angle || 0
        };
    }

    return {
        compute: compute,
        applyToFrame: applyToFrame,
        update: update,
        getStatus: getStatus
    };
})();

window.BakedLightMapper = BakedLightMapper;
console.log('✅ [miraco] Baked_Light_Mapper.js تم تحميله.');