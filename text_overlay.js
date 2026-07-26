// ================================================================
// miraco - text_overlay.js
// الوظيفة: إضافة نصوص وعناوين فوق الفيديو
// ================================================================

const TextOverlay = (function() {
    'use strict';

    let textItems = [];
    let nextId = 1;

    /**
     * إضافة نص إلى الفيديو
     * @param {Object} options - إعدادات النص
     * @returns {number} - معرف النص
     */
    function addText(options) {
        const item = {
            id: nextId++,
            text: options.text || 'نص جديد',
            x: options.x || 50,
            y: options.y || 50,
            fontSize: options.fontSize || 32,
            fontFamily: options.fontFamily || 'Arial',
            color: options.color || '#ffffff',
            backgroundColor: options.backgroundColor || 'rgba(0,0,0,0)',
            bold: options.bold || false,
            italic: options.italic || false,
            shadow: options.shadow || false,
            opacity: options.opacity !== undefined ? options.opacity : 1,
            rotation: options.rotation || 0,
            startTime: options.startTime || 0,
            endTime: options.endTime || 999999,
            isActive: true
        };
        textItems.push(item);
        console.log(`📝 [TextOverlay] تم إضافة نص #${item.id}: "${item.text}"`);
        return item.id;
    }

    /**
     * إزالة نص
     */
    function removeText(id) {
        textItems = textItems.filter(function(t) { return t.id !== id; });
        console.log(`🗑️ [TextOverlay] تم حذف النص #${id}`);
    }

    /**
     * تحديث نص
     */
    function updateText(id, updates) {
        const item = textItems.find(function(t) { return t.id === id; });
        if (!item) return false;
        Object.assign(item, updates);
        console.log(`🔄 [TextOverlay] تم تحديث النص #${id}`);
        return true;
    }

    /**
     * رسم جميع النصوص على Canvas
     * @param {CanvasRenderingContext2D} ctx - سياق الرسم
     * @param {number} currentTime - الوقت الحالي بالثواني
     * @param {number} canvasWidth - عرض Canvas
     * @param {number} canvasHeight - ارتفاع Canvas
     */
    function renderAll(ctx, currentTime, canvasWidth, canvasHeight) {
        const active = textItems.filter(function(t) {
            return t.isActive && currentTime >= t.startTime && currentTime <= t.endTime;
        });

        if (active.length === 0) return;

        for (let item of active) {
            ctx.save();

            // الشفافية
            ctx.globalAlpha = item.opacity;

            // الإعدادات الأساسية
            ctx.font = (item.bold ? 'bold ' : '') + (item.italic ? 'italic ' : '') +
                item.fontSize + 'px ' + item.fontFamily;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            // الموضع مع التدوير
            const cx = (item.x / 100) * canvasWidth;
            const cy = (item.y / 100) * canvasHeight;
            ctx.translate(cx, cy);
            ctx.rotate(item.rotation * Math.PI / 180);

            // الظل (إذا كان مفعلاً)
            if (item.shadow) {
                ctx.shadowColor = 'rgba(0,0,0,0.5)';
                ctx.shadowBlur = 10;
                ctx.shadowOffsetX = 2;
                ctx.shadowOffsetY = 2;
            }

            // الخلفية (إذا كانت محددة)
            if (item.backgroundColor && item.backgroundColor !== 'rgba(0,0,0,0)') {
                const metrics = ctx.measureText(item.text);
                const w = metrics.width + 20;
                const h = item.fontSize + 20;
                ctx.fillStyle = item.backgroundColor;
                ctx.fillRect(-w / 2, -h / 2, w, h);
            }

            // النص
            ctx.fillStyle = item.color;
            ctx.fillText(item.text, 0, 0);

            ctx.restore();
        }
    }

    /**
     * الحصول على جميع النصوص
     */
    function getAll() {
        return [...textItems];
    }

    /**
     * مسح جميع النصوص
     */
    function clearAll() {
        textItems = [];
        nextId = 1;
        console.log('🧹 [TextOverlay] تم حذف جميع النصوص.');
    }

    // ===== الواجهة العامة =====
    return {
        addText: addText,
        removeText: removeText,
        updateText: updateText,
        renderAll: renderAll,
        getAll: getAll,
        clearAll: clearAll
    };
})();

window.TextOverlay = TextOverlay;

console.log('✅ [miraco] text_overlay.js تم تحميله.');