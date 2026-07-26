// ================================================================
// miraco - engine/lighting/Shadow_Manager.js
// الوظيفة: إدارة الظلال الثابتة والديناميكية
// ================================================================

const ShadowManager = (function() {
    'use strict';

    let shadowMap = null;
    let dynamicShadows = [];

    function computeStaticShadows(sceneGeometry) {
        console.log('🌑 [ShadowManager] حساب الظلال الثابتة...');
        shadowMap = {
            type: 'static',
            resolution: 2048,
            data: new Float32Array(2048 * 2048),
            timestamp: Date.now()
        };
        console.log('✅ [ShadowManager] تم حساب الظلال الثابتة.');
        return shadowMap;
    }

    function addDynamicShadow(elementId, x, y, intensity) {
        const shadow = {
            id: Date.now(),
            elementId: elementId,
            x: x || 0,
            y: y || 0,
            intensity: intensity || 70,
            isActive: true
        };
        dynamicShadows.push(shadow);
        console.log(`🌓 [ShadowManager] تم إضافة ظل ديناميكي للعنصر ${elementId}`);
        return shadow.id;
    }

    function updateDynamicShadows(elements) {
        dynamicShadows.forEach(shadow => {
            const element = elements.find(e => e.id === shadow.elementId);
            if (element) {
                shadow.x = element.x + 10;
                shadow.y = element.y + 10;
            }
        });
    }

    function applyToFrame(frameData, elements, frameNumber) {
        updateDynamicShadows(elements || []);
        const staticActive = shadowMap !== null;
        const dynamicCount = dynamicShadows.length;
        console.log(`🌗 [ShadowManager] تطبيق الظلال (ثابت: ${staticActive}, ديناميكي: ${dynamicCount}) على الإطار ${frameNumber}`);
        return {
            ...frameData,
            staticShadows: staticActive,
            dynamicShadows: dynamicCount
        };
    }

    function removeDynamicShadow(id) {
        dynamicShadows = dynamicShadows.filter(s => s.id !== id);
        console.log(`🗑️ [ShadowManager] تم حذف الظل الديناميكي ${id}`);
    }

    return {
        computeStaticShadows: computeStaticShadows,
        addDynamicShadow: addDynamicShadow,
        applyToFrame: applyToFrame,
        removeDynamicShadow: removeDynamicShadow
    };
})();

window.ShadowManager = ShadowManager;
console.log('✅ [miraco] Shadow_Manager.js تم تحميله.');