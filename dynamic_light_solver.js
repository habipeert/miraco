// ================================================================
// miraco - engine/lighting/Dynamic_Light_Solver.js
// الوظيفة: حساب الإضاءة المتحركة (مثل أضواء السيارة)
// ================================================================

const DynamicLightSolver = (function() {
    'use strict';

    let dynamicSources = [];

    function addSource(sourceData) {
        const source = {
            id: Date.now(),
            x: sourceData.x || 0,
            y: sourceData.y || 0,
            intensity: sourceData.intensity || 50,
            color: sourceData.color || '#ffffff',
            radius: sourceData.radius || 100,
            isMoving: sourceData.isMoving || false,
            speed: sourceData.speed || 1
        };
        dynamicSources.push(source);
        console.log(`💡 [DynamicLightSolver] تم إضافة مصدر ضوء ديناميكي (ID: ${source.id})`);
        return source.id;
    }

    function updatePositions(frameNumber) {
        dynamicSources.forEach(source => {
            if (source.isMoving) {
                source.x += source.speed * 0.5;
                source.y += Math.sin(frameNumber * 0.01) * 0.3;
            }
        });
    }

    function applyToFrame(frameData, frameNumber) {
        if (dynamicSources.length === 0) {
            return frameData;
        }
        updatePositions(frameNumber);
        console.log(`✨ [DynamicLightSolver] تطبيق ${dynamicSources.length} مصدر ضوء ديناميكي على الإطار ${frameNumber}`);
        return { ...frameData, dynamicLights: dynamicSources.length };
    }

    function removeSource(id) {
        dynamicSources = dynamicSources.filter(s => s.id !== id);
        console.log(`🗑️ [DynamicLightSolver] تم حذف مصدر الضوء ${id}`);
    }

    function getSources() {
        return [...dynamicSources];
    }

    return {
        addSource: addSource,
        applyToFrame: applyToFrame,
        removeSource: removeSource,
        getSources: getSources
    };
})();

window.DynamicLightSolver = DynamicLightSolver;
console.log('✅ [miraco] Dynamic_Light_Solver.js تم تحميله.');