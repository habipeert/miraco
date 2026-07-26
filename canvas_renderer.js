/**
 * canvas_renderer.js - محرك عرض Canvas (المعدل بالكامل)
 */

const CanvasRenderer = (function() {
    'use strict';

    let canvas = null;
    let ctx = null;
    let source = null;
    let isPlaying = false;
    let animationId = null;
    let fps = 30;
    let frameInterval = 1000 / 30;
    let lastFrameTime = 0;
    let width = 1280;
    let height = 720;

    function init(targetCanvas) {
        canvas = targetCanvas;
        if (!canvas) {
            console.error('[CanvasRenderer] Canvas غير موجود.');
            return false;
        }
        ctx = canvas.getContext('2d');
        width = canvas.width || 1280;
        height = canvas.height || 720;
        console.log('[CanvasRenderer] تم التهيئة بنجاح.');
        return true;
    }

    function setSource(media) {
        source = media;
        if (source) {
            if (source.tagName === 'IMG') {
                width = source.naturalWidth || source.width;
                height = source.naturalHeight || source.height;
            } else if (source.tagName === 'VIDEO') {
                width = source.videoWidth || 1280;
                height = source.videoHeight || 720;
            }
            canvas.width = width;
            canvas.height = height;
            refresh();
        }
        return true;
    }

    function draw() {
        if (!ctx || !source) return;
        ctx.drawImage(source, 0, 0, width, height);
        if (window.LayerEngine && LayerEngine.isPreRenderedReady()) {
            LayerEngine.composite(canvas, width, height);
        }
    }

    function playLoop(timestamp) {
        if (!isPlaying) return;
        if (timestamp - lastFrameTime >= frameInterval) {
            if (source && source.tagName === 'VIDEO') {
                if (source.paused) source.play();
                draw();
            } else if (source && source.tagName === 'IMG') {
                draw();
                isPlaying = false;
                return;
            }
            lastFrameTime = timestamp;
        }
        animationId = requestAnimationFrame(playLoop);
    }

    function start() {
        if (!source) {
            console.warn('[CanvasRenderer] لا يوجد مصدر للعرض.');
            return false;
        }
        if (isPlaying) return true;
        isPlaying = true;
        lastFrameTime = 0;
        if (source.tagName === 'VIDEO') {
            source.play();
        }
        draw();
        if (source.tagName === 'IMG') {
            isPlaying = false;
            return true;
        }
        animationId = requestAnimationFrame(playLoop);
        return true;
    }

    function stop() {
        isPlaying = false;
        if (source && source.tagName === 'VIDEO') {
            source.pause();
        }
        if (animationId) {
            cancelAnimationFrame(animationId);
            animationId = null;
        }
        return true;
    }

    function refresh() {
        draw();
        return true;
    }

    function resize(w, h) {
        width = w;
        height = h;
        if (canvas) {
            canvas.width = width;
            canvas.height = height;
        }
        refresh();
        return true;
    }

    function getCanvas() {
        return canvas;
    }

    function getSource() {
        return source;
    }

    function isReady() {
        return ctx !== null && source !== null;
    }

    return {
        init,
        setSource,
        resize,
        draw,
        start,
        stop,
        refresh,
        getCanvas,
        getSource,
        isReady,
        isPlaying: function() { return isPlaying; }
    };

})();

window.CanvasRenderer = CanvasRenderer;
console.log('✅ [miraco] canvas_renderer.js تم تحميله.');