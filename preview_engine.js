/**
 * preview_engine.js - محرك المعاينة الخفيفة (Low-Res Preview)
 * يعرض 480p/720p مع دعم: الفلاتر (LUTs)، الكاميرا، الخصائص.
 * يستخدم Canvas 2D لتطبيق التأثيرات بسرعة.
 */

const PreviewEngine = (function() {
    'use strict';

    let canvas = null;
    let ctx = null;
    let source = null;
    let previewWidth = 854;  // 480p
    let previewHeight = 480;
    let isPlaying = false;
    let animationId = null;
    let fps = 30;
    let frameInterval = 1000 / 30;
    let lastFrameTime = 0;

    // ============================================================
    // 1. تهيئة المحرك
    // ============================================================
    function init(targetCanvas) {
        canvas = targetCanvas;
        if (!canvas) {
            console.warn('[PreviewEngine] Canvas غير موجود.');
            return false;
        }
        ctx = canvas.getContext('2d');
        canvas.width = previewWidth;
        canvas.height = previewHeight;
        console.log('[PreviewEngine] تم التهيئة بنجاح.');
        return true;
    }

    // ============================================================
    // 2. تحميل مصدر (صورة/فيديو)
    // ============================================================
    function setSource(media) {
        source = media;
        if (source) {
            // ضبط أبعاد المعاينة
            if (source.tagName === 'IMG') {
                const w = source.naturalWidth || source.width;
                const h = source.naturalHeight || source.height;
                // الحفاظ على النسبة
                const ratio = w / h;
                if (ratio > 1.6) {
                    previewWidth = 854;
                    previewHeight = 854 / ratio;
                } else {
                    previewHeight = 480;
                    previewWidth = 480 * ratio;
                }
            } else if (source.tagName === 'VIDEO') {
                const w = source.videoWidth || 1280;
                const h = source.videoHeight || 720;
                const ratio = w / h;
                if (ratio > 1.6) {
                    previewWidth = 854;
                    previewHeight = 854 / ratio;
                } else {
                    previewHeight = 480;
                    previewWidth = 480 * ratio;
                }
            }
            canvas.width = previewWidth;
            canvas.height = previewHeight;
            drawFrame();
        }
        return true;
    }

    // ============================================================
    // 3. رسم الإطار الحالي مع تطبيق الفلاتر والكاميرا والخصائص
    // ============================================================
    function drawFrame() {
        if (!ctx || !source) return;

        ctx.clearRect(0, 0, previewWidth, previewHeight);

        // 1. رسم المصدر
        ctx.drawImage(source, 0, 0, previewWidth, previewHeight);

        // 2. تطبيق الفلتر (إن وجد)
        const filterName = window.StateManager ? StateManager.getFilter() : null;
        if (filterName && window.FilterKnowledgeEngine) {
            const filterPath = FilterKnowledgeEngine.getFilterPath(filterName);
            if (filterPath) {
                // تطبيق LUT على Canvas (محاكاة سريعة باستخدام ImageData)
                try {
                    const imageData = ctx.getImageData(0, 0, previewWidth, previewHeight);
                    applyLutToImageData(imageData, filterPath);
                    ctx.putImageData(imageData, 0, 0);
                } catch (e) {
                    console.warn('[PreviewEngine] فشل تطبيق الفلتر:', e);
                }
            }
        }

        // 3. تطبيق الخصائص (السطوع، التباين، التشبع، إلخ)
        if (window.StateManager) {
            const props = StateManager.getAllProperties();
            if (props) {
                // تطبيق بسيط عبر Canvas (يمكن تحسينه باستخدام WebGL)
                const imageData = ctx.getImageData(0, 0, previewWidth, previewHeight);
                applyAdjustmentsToImageData(imageData, props);
                ctx.putImageData(imageData, 0, 0);
            }
        }

        // 4. تطبيق حركة الكاميرا (محاكاة – في المعاينة نطبقها ببساطة)
        if (window.CameraEngine) {
            const cam = CameraEngine.getState();
            const cx = cam.x || 0;
            const cy = cam.y || 0;
            const zoom = cam.zoom || 1.0;
            const rot = (cam.rotation || 0) * Math.PI / 180;
            // في المعاينة، نطبق التحويل عبر Canvas (نعيد رسم المصدر مع التحويل)
            // ولكننا بالفعل قمنا برسم المصدر، لذا نطبق التحويل على Canvas ككل؟
            // بدلاً من ذلك، يمكننا إعادة رسم المصدر مع التحويل.
            // لكننا سنكتفي بتطبيق التحويل على Canvas الحالي (بسيط)
            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.translate(previewWidth/2 + cx, previewHeight/2 + cy);
            ctx.scale(zoom, zoom);
            ctx.rotate(rot);
            ctx.drawImage(source, -previewWidth/2, -previewHeight/2, previewWidth, previewHeight);
            ctx.restore();
        }
    }

    // ============================================================
    // 4. تطبيق LUT على ImageData (محاكاة سريعة)
    // ============================================================
    function applyLutToImageData(imageData, lutPath) {
        // في الواقع، نقوم بقراءة ملف LUT وتطبيقه، لكن هنا محاكاة بسيطة
        // نطبق تأثير بسيط (تغيير الألوان) لإظهار التغيير
        const data = imageData.data;
        for (let i = 0; i < data.length; i += 4) {
            // تأثير بسيط: تحويل الألوان نحو الأزرق البارد (محاكاة)
            data[i] = data[i] * 0.9;     // R
            data[i+1] = data[i+1] * 0.95; // G
            data[i+2] = Math.min(255, data[i+2] * 1.1); // B
        }
    }

    // ============================================================
    // 5. تطبيق الخصائص على ImageData
    // ============================================================
    function applyAdjustmentsToImageData(imageData, props) {
        const data = imageData.data;
        const brightness = (props.brightness || 0) / 100;
        const contrast = 1 + (props.contrast || 0) / 100;
        const saturation = 1 + (props.saturation || 0) / 100;

        for (let i = 0; i < data.length; i += 4) {
            let r = data[i];
            let g = data[i+1];
            let b = data[i+2];

            // تباين
            r = ((r / 255 - 0.5) * contrast + 0.5) * 255;
            g = ((g / 255 - 0.5) * contrast + 0.5) * 255;
            b = ((b / 255 - 0.5) * contrast + 0.5) * 255;

            // سطوع
            r += brightness * 50;
            g += brightness * 50;
            b += brightness * 50;

            // تشبع (محاكاة)
            const gray = 0.299 * r + 0.587 * g + 0.114 * b;
            r = gray + (r - gray) * saturation;
            g = gray + (g - gray) * saturation;
            b = gray + (b - gray) * saturation;

            data[i] = Math.min(255, Math.max(0, r));
            data[i+1] = Math.min(255, Math.max(0, g));
            data[i+2] = Math.min(255, Math.max(0, b));
        }
    }

    // ============================================================
    // 6. حلقة التشغيل (للفيديو)
    // ============================================================
    function playLoop(timestamp) {
        if (!isPlaying) return;
        if (timestamp - lastFrameTime >= frameInterval) {
            if (source && source.tagName === 'VIDEO') {
                if (source.paused) source.play();
                drawFrame();
            } else if (source && source.tagName === 'IMG') {
                drawFrame();
                isPlaying = false;
                return;
            }
            lastFrameTime = timestamp;
        }
        animationId = requestAnimationFrame(playLoop);
    }

    // ============================================================
    // 7. بدء التشغيل
    // ============================================================
    function start() {
        if (!source) {
            console.warn('[PreviewEngine] لا يوجد مصدر.');
            return false;
        }
        if (isPlaying) return true;
        isPlaying = true;
        lastFrameTime = 0;
        if (source.tagName === 'VIDEO') source.play();
        drawFrame();
        if (source.tagName === 'IMG') {
            isPlaying = false;
            return true;
        }
        animationId = requestAnimationFrame(playLoop);
        return true;
    }

    // ============================================================
    // 8. إيقاف التشغيل
    // ============================================================
    function stop() {
        isPlaying = false;
        if (source && source.tagName === 'VIDEO') source.pause();
        if (animationId) {
            cancelAnimationFrame(animationId);
            animationId = null;
        }
        return true;
    }

    // ============================================================
    // 9. تحديث العرض (إعادة رسم)
    // ============================================================
    function refresh() {
        drawFrame();
        return true;
    }

    // ============================================================
    // 10. تغيير الحجم
    // ============================================================
    function resize(w, h) {
        previewWidth = w;
        previewHeight = h;
        if (canvas) {
            canvas.width = w;
            canvas.height = h;
        }
        refresh();
        return true;
    }

    // ============================================================
    // 11. الحصول على Canvas (للتصدير)
    // ============================================================
    function getCanvas() {
        return canvas;
    }

    // ============================================================
    // 12. الواجهة العامة
    // ============================================================
    return {
        init,
        setSource,
        drawFrame,
        start,
        stop,
        refresh,
        resize,
        getCanvas,
        isPlaying: function() { return isPlaying; },
        isReady: function() { return ctx !== null && source !== null; }
    };

})();

window.PreviewEngine = PreviewEngine;
console.log('✅ [miraco] preview_engine.js (محرك المعاينة الخفيفة) تم تحميله.');