// ================================================================
// miraco - frame_compositor.js (المعدل للربط مع TimelineEditor و LUTProcessor)
// ================================================================

const FrameCompositor = (function() {
    'use strict';

    // ===== تجميع إطار مع جميع المؤثرات =====
    function composeFullFrame(rawFrame, frameNumber, currentTime) {
        console.log(`🖼️ [FrameCompositor] تجميع الإطار ${frameNumber} (الوقت: ${currentTime.toFixed(2)}s)`);

        var frame = rawFrame;

        // 1. تطبيق إعدادات الـ Timeline (السرعة، التقسيم، السلوموشن)
        if (window.TimelineEditor) {
            var timeline = TimelineEditor.getTimeline();
            var activeClip = timeline.find(function(clip) {
                return currentTime >= clip.globalStart && currentTime < clip.globalEnd;
            });
            if (activeClip && activeClip.speed !== 1.0) {
                console.log(`⚡ [FrameCompositor] تطبيق سرعة ${activeClip.speed}x على الإطار ${frameNumber}`);
                // محاكاة تطبيق السرعة (سيتم تنفيذها في المحرك الفعلي)
            }
        }

        // 2. تطبيق الفلاتر (LUT) إذا كانت مفعلة
        if (window.LUTProcessor) {
            // يتم تطبيقها في CanvasRenderer حالياً
        }

        // 3. تطبيق الخلفية (إذا تم طلب إزالتها)
        if (window.BackgroundChanger) {
            // يتم تطبيقها عند الطلب المباشر من الواجهة
        }

        // 4. تطبيق الإضاءة والظلال (المحركات الأساسية)
        if (window.BakedLightMapper) {
            frame = BakedLightMapper.applyToFrame(frame);
        }
        if (window.DynamicLightSolver) {
            frame = DynamicLightSolver.applyToFrame(frame, frameNumber);
        }
        if (window.ShadowManager) {
            frame = ShadowManager.applyToFrame(frame, [], frameNumber);
        }

        // 5. تطبيق الكاميرا
        if (window.CameraEngine) {
            frame = CameraEngine.applyToFrame(frame);
        }

        // 6. المعالجة اللاحقة (Post-Processor) مع إعدادات الظبط
        if (window.PostProcessor && window.AdjustmentProcessor) {
            var settings = AdjustmentProcessor.getAllValues();
            frame = PostProcessor.apply(frame, settings);
        }

        return frame;
    }

    // ===== الدالة الأصلية compose (للتوافق مع الإصدارات القديمة) =====
    function compose(rawFrame, frameNumber) {
        var currentTime = frameNumber / 30; // افتراض 30 FPS
        return composeFullFrame(rawFrame, frameNumber, currentTime);
    }

    // ===== تجميع عدة إطارات دفعة واحدة =====
    function composeFrames(startFrame, endFrame, callback) {
        var total = endFrame - startFrame + 1;
        console.log(`🎞️ [FrameCompositor] بدء تجميع ${total} إطار...`);
        var result = [];
        for (var i = startFrame; i <= endFrame; i++) {
            var currentTime = i / 30;
            var raw = { frameIndex: i, data: new Float32Array(100) };
            result.push(composeFullFrame(raw, i, currentTime));
        }
        console.log(`✅ [FrameCompositor] تم تجميع ${result.length} إطار.`);
        if (typeof callback === 'function') {
            callback(result);
        }
        return result;
    }

    // ===== الواجهة العامة =====
    return {
        compose: compose,
        composeFullFrame: composeFullFrame,
        composeFrames: composeFrames
    };
})();

window.FrameCompositor = FrameCompositor;

console.log('✅ [miraco] frame_compositor.js (المعدل) تم تحميله.');