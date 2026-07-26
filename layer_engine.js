/**
 * layer_engine.js - محرك العدسات البصرية المسبقة (المعدل لدعم filterManager)
 */

const LayerEngine = (function() {
    'use strict';

    // ============================================================
    // 1. إعدادات عامة
    // ============================================================
    let preRenderedLayers = {
        base: null,
        contrast: null,
        vibrance: null,
        sharpness: null,
        grain: null,
        glint: null
    };
    let isLoaded = false;
    let currentQuality = '4K';
    let currentPath = 'assets/4k/';

    const LAYER_FILES = [
        'layer_base.png',
        'layer_contrast.png',
        'layer_vibrance.png',
        'layer_sharpness.png',
        'layer_grain.png',
        'layer_glint.png'
    ];
    const LAYER_KEYS = ['base', 'contrast', 'vibrance', 'sharpness', 'grain', 'glint'];

    const QUALITY_PATH_MAP = {
        '720p': 'assets/720p/',
        '1080p': 'assets/1080p/',
        '2K': 'assets/2k/',
        '4K': 'assets/4k/'
    };

    // ============================================================
    // 2. تحميل الطبقات المسبقة
    // ============================================================
    function loadPreRenderedLayers(quality) {
        const path = QUALITY_PATH_MAP[quality] || 'assets/4k/';
        currentQuality = quality;
        currentPath = path;

        console.log(`[LayerEngine] جارٍ تحميل الطبقات الأساسية من: ${path}`);

        return new Promise((resolve) => {
            let loaded = 0;
            const total = LAYER_FILES.length;
            preRenderedLayers = { base: null, contrast: null, vibrance: null, sharpness: null, grain: null, glint: null };
            isLoaded = false;

            LAYER_FILES.forEach((file, index) => {
                const img = new Image();
                img.crossOrigin = 'anonymous';
                img.onload = function() {
                    preRenderedLayers[LAYER_KEYS[index]] = img;
                    loaded++;
                    if (loaded === total) {
                        isLoaded = true;
                        console.log(`[LayerEngine] ✅ تم تحميل الطبقات الأساسية للجودة ${quality}.`);
                        resolve(true);
                    }
                };
                img.onerror = function() {
                    console.warn(`[LayerEngine] ⚠️ فشل تحميل الطبقة: ${file}`);
                    loaded++;
                    if (loaded === total) {
                        isLoaded = true;
                        resolve(false);
                    }
                };
                img.src = path + file;
            });
        });
    }

    // ============================================================
    // 3. دالة مساعدة لتطبيق الفلتر الشفاف (من filterManager)
    // ============================================================
    function applyFilterOverlay(ctx, width, height) {
        if (!window.filterManager) return false;
        const selectedFilter = window.StateManager ? StateManager.get('selectedFilter') : null;
        if (!selectedFilter || !selectedFilter.overlayPath) return false;

        // تحميل صورة الفلتر وتطبيقها
        const filterImg = new Image();
        filterImg.crossOrigin = 'anonymous';
        let isLoaded = false;

        // نستخدم Promise لتحديد متى يكتمل التحميل
        return new Promise((resolve) => {
            filterImg.onload = function() {
                ctx.save();
                ctx.globalAlpha = selectedFilter.defaultOpacity || 0.85;
                ctx.globalCompositeOperation = selectedFilter.defaultBlendMode || 'screen';
                ctx.drawImage(filterImg, 0, 0, width, height);
                ctx.restore();
                console.log(`[LayerEngine] ✅ تم تطبيق الفلتر: ${selectedFilter.name}`);
                resolve(true);
            };
            filterImg.onerror = function() {
                console.warn(`[LayerEngine] ⚠️ فشل تحميل الفلتر: ${selectedFilter.overlayPath}`);
                resolve(false);
            };
            filterImg.src = selectedFilter.overlayPath;
        });
    }

    // ============================================================
    // 4. الدالة الرئيسية: تركيب الطبقات + الفلتر الشفاف
    // ============================================================
    function compositeWithPreRenderedLayers(canvas, width, height) {
        if (!canvas) {
            console.error('[LayerEngine] Canvas غير موجود.');
            return false;
        }

        if (!isLoaded) {
            console.warn('[LayerEngine] الطبقات غير محملة. استخدم loadPreRenderedLayers() أولاً.');
            return false;
        }

        const ctx = canvas.getContext('2d');
        const w = width || canvas.width || 1920;
        const h = height || canvas.height || 1080;
        canvas.width = w;
        canvas.height = h;

        ctx.clearRect(0, 0, w, h);

        // 1. الطبقة الأساسية
        if (preRenderedLayers.base) {
            ctx.drawImage(preRenderedLayers.base, 0, 0, w, h);
        }

        // 2. التباين (multiply)
        if (preRenderedLayers.contrast) {
            ctx.globalCompositeOperation = 'multiply';
            ctx.globalAlpha = 0.35;
            ctx.drawImage(preRenderedLayers.contrast, 0, 0, w, h);
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = 1.0;
        }

        // 3. التشبع (overlay)
        if (preRenderedLayers.vibrance) {
            ctx.globalCompositeOperation = 'overlay';
            ctx.globalAlpha = 0.22;
            ctx.drawImage(preRenderedLayers.vibrance, 0, 0, w, h);
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = 1.0;
        }

        // 4. الحدة (soft-light)
        if (preRenderedLayers.sharpness) {
            ctx.globalCompositeOperation = 'soft-light';
            ctx.globalAlpha = 0.65;
            ctx.drawImage(preRenderedLayers.sharpness, 0, 0, w, h);
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = 1.0;
        }

        // 5. الحبيبات (soft-light)
        if (preRenderedLayers.grain) {
            ctx.globalCompositeOperation = 'soft-light';
            ctx.globalAlpha = 0.08;
            ctx.drawImage(preRenderedLayers.grain, 0, 0, w, h);
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = 1.0;
        }

        // 6. البريق (screen)
        if (preRenderedLayers.glint) {
            ctx.globalCompositeOperation = 'screen';
            ctx.globalAlpha = 0.04;
            ctx.drawImage(preRenderedLayers.glint, 0, 0, w, h);
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = 1.0;
        }

        // 🔥 7. تطبيق الفلتر الشفاف (من filterManager)
        applyFilterOverlay(ctx, w, h);

        return true;
    }

    // ============================================================
    // 5. دوال مساعدة
    // ============================================================
    function getPreRenderedLayer(key) {
        return preRenderedLayers[key] || null;
    }

    function isPreRenderedReady() {
        return isLoaded;
    }

    function getCurrentQuality() {
        return currentQuality;
    }

    function getCurrentPath() {
        return currentPath;
    }

    // ============================================================
    // 6. ربط StateManager
    // ============================================================
    function bindStateManager() {
        if (window.StateManager) {
            StateManager.addListener(function(event, data) {
                if (event === 'quality') {
                    loadPreRenderedLayers(data);
                }
            });
            const quality = StateManager.getQuality();
            if (quality) {
                loadPreRenderedLayers(quality);
            }
            console.log('[LayerEngine] ✅ ربط StateManager.');
        }
    }

    // ============================================================
    // 7. دالة احتياطية
    // ============================================================
    function composite(canvas, width, height) {
        return compositeWithPreRenderedLayers(canvas, width, height);
    }

    // ============================================================
    // 8. الواجهة العامة
    // ============================================================
    return {
        loadPreRenderedLayers,
        compositeWithPreRenderedLayers,
        composite,
        getPreRenderedLayer,
        isPreRenderedReady,
        getCurrentQuality,
        getCurrentPath,
        bindStateManager,
        setSettings: function() {},
        getSettings: function() { return {}; },
        isReady: isPreRenderedReady
    };

})();

window.LayerEngine = LayerEngine;

// ============================================================
// تهيئة تلقائية
// ============================================================
if (window.StateManager) {
    LayerEngine.bindStateManager();
} else {
    LayerEngine.loadPreRenderedLayers('4K');
}

console.log('✅ [miraco] layer_engine.js (المعدل لدعم filterManager) تم تحميله.');