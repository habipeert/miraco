// ================================================================
// miraco - engine/compositing/overlay_manager.js
// الوظيفة: إدارة التراكيب (صور/فيديوهات فوق الفيديو الرئيسي)
// مع تحكم في الشفافية، الموضع، الحجم، والدوران.
// ================================================================

const OverlayManager = (function() {
    'use strict';

    let overlays = [];
    let nextId = 1;

    /**
     * إضافة تركيب جديد
     * @param {CanvasImageSource} source - مصدر الصورة/الفيديو
     * @param {Object} options - إعدادات التركيب
     * @returns {number} - معرف التركيب
     */
    function addOverlay(source, options = {}) {
        const overlay = {
            id: nextId++,
            source: source,
            x: options.x || 0,
            y: options.y || 0,
            width: options.width || 200,
            height: options.height || 200,
            opacity: options.opacity !== undefined ? options.opacity : 0.8,
            rotation: options.rotation || 0,
            scale: options.scale || 1,
            blendMode: options.blendMode || 'normal', // normal, multiply, screen, overlay
            visible: true,
            zIndex: options.zIndex || 0
        };
        overlays.push(overlay);
        console.log(`🖼️ [OverlayManager] تم إضافة تركيب #${overlay.id}`);
        return overlay.id;
    }

    /**
     * إزالة تركيب
     */
    function removeOverlay(id) {
        overlays = overlays.filter(o => o.id !== id);
        console.log(`🗑️ [OverlayManager] تم حذف التركيب #${id}`);
    }

    /**
     * تحديث إعدادات تركيب
     */
    function updateOverlay(id, updates) {
        const overlay = overlays.find(o => o.id === id);
        if (!overlay) return false;
        Object.assign(overlay, updates);
        console.log(`🔄 [OverlayManager] تم تحديث التركيب #${id}`);
        return true;
    }

    /**
     * الحصول على جميع التراكيب النشطة
     */
    function getActiveOverlays() {
        return overlays.filter(o => o.visible);
    }

    /**
     * رسم جميع التراكيب على Canvas
     * @param {CanvasRenderingContext2D} ctx - سياق الرسم
     * @param {number} canvasWidth - عرض Canvas الهدف
     * @param {number} canvasHeight - ارتفاع Canvas الهدف
     */
    function renderAll(ctx, canvasWidth, canvasHeight) {
        const active = getActiveOverlays();
        if (active.length === 0) return;

        // ترتيب حسب Z-Index
        active.sort((a, b) => a.zIndex - b.zIndex);

        for (let overlay of active) {
            ctx.save();

            // تطبيق الشفافية
            ctx.globalAlpha = overlay.opacity;

            // تطبيق الموضع والتدوير
            const cx = overlay.x + overlay.width / 2;
            const cy = overlay.y + overlay.height / 2;
            ctx.translate(cx, cy);
            ctx.rotate(overlay.rotation * Math.PI / 180);
            ctx.scale(overlay.scale, overlay.scale);

            // رسم المصدر
            const w = overlay.width;
            const h = overlay.height;
            ctx.drawImage(overlay.source, -w / 2, -h / 2, w, h);

            ctx.restore();
        }
    }

    /**
     * تطبيق مزج الألوان (Blend Mode) على Canvas
     */
    function applyBlendMode(ctx, mode) {
        switch(mode) {
            case 'multiply': ctx.globalCompositeOperation = 'multiply'; break;
            case 'screen': ctx.globalCompositeOperation = 'screen'; break;
            case 'overlay': ctx.globalCompositeOperation = 'overlay'; break;
            default: ctx.globalCompositeOperation = 'source-over'; break;
        }
    }

    /**
     * تنظيف جميع التراكيب
     */
    function clearAll() {
        overlays = [];
        nextId = 1;
        console.log('🧹 [OverlayManager] تم حذف جميع التراكيب.');
    }

    // ===== الواجهة العامة =====
    return {
        addOverlay: addOverlay,
        removeOverlay: removeOverlay,
        updateOverlay: updateOverlay,
        getActiveOverlays: getActiveOverlays,
        renderAll: renderAll,
        applyBlendMode: applyBlendMode,
        clearAll: clearAll
    };
})();

window.OverlayManager = OverlayManager;

console.log('✅ [miraco] overlay_manager.js تم تحميله.');