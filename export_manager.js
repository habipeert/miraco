/**
 * export_manager.js - مدير التصدير النهائي (المعدل لدعم filterManager)
 */

const ExportManager = (function() {
    'use strict';

    let isExporting = false;
    let currentQuality = '1080p';

    // ============================================================
    // 1. دوال الجودة
    // ============================================================
    function setQuality(quality) {
        const valid = ['720p', '1080p', '2K', '4K'];
        if (valid.includes(quality)) {
            currentQuality = quality;
            console.log('[ExportManager] جودة مختارة:', quality);
            return true;
        }
        return false;
    }

    function getQuality() {
        return currentQuality;
    }

    // ============================================================
    // 2. دالة مساعدة لتطبيق الفلتر الشفاف (من filterManager)
    // ============================================================
    function applyFilterOverlay(ctx, width, height) {
        if (!window.filterManager) return false;
        const selectedFilter = window.StateManager ? StateManager.get('selectedFilter') : null;
        if (!selectedFilter || !selectedFilter.overlayPath) return false;

        const filterImg = new Image();
        filterImg.crossOrigin = 'anonymous';
        return new Promise((resolve) => {
            filterImg.onload = function() {
                ctx.save();
                ctx.globalAlpha = selectedFilter.defaultOpacity || 0.85;
                ctx.globalCompositeOperation = selectedFilter.defaultBlendMode || 'screen';
                ctx.drawImage(filterImg, 0, 0, width, height);
                ctx.restore();
                console.log(`[ExportManager] ✅ تم تطبيق الفلتر: ${selectedFilter.name}`);
                resolve(true);
            };
            filterImg.onerror = function() {
                console.warn(`[ExportManager] ⚠️ فشل تحميل الفلتر: ${selectedFilter.overlayPath}`);
                resolve(false);
            };
            filterImg.src = selectedFilter.overlayPath;
        });
    }

    // ============================================================
    // 3. التأكد من جاهزية الطبقات
    // ============================================================
    function ensureLayersReady(quality) {
        return new Promise((resolve) => {
            if (window.LayerEngine && LayerEngine.isPreRenderedReady()) {
                console.log('[ExportManager] ✅ الطبقات جاهزة.');
                resolve(true);
                return;
            }

            console.log('[ExportManager] ⚠️ الطبقات غير جاهزة، جارٍ التحميل...');

            if (window.LayerEngine) {
                LayerEngine.loadPreRenderedLayers(quality).then((success) => {
                    if (success && LayerEngine.isPreRenderedReady()) {
                        console.log('[ExportManager] ✅ تم تحميل الطبقات.');
                        resolve(true);
                    } else {
                        console.warn('[ExportManager] ❌ فشل تحميل الطبقات.');
                        resolve(false);
                    }
                }).catch(() => {
                    console.warn('[ExportManager] ❌ خطأ في تحميل الطبقات.');
                    resolve(false);
                });
            } else {
                console.warn('[ExportManager] ❌ LayerEngine غير موجود.');
                resolve(false);
            }
        });
    }

    // ============================================================
    // 4. التصدير الرئيسي
    // ============================================================
    function startExport(options, sourceData = null) {
        if (isExporting) {
            alert('⚠️ عملية تصدير جارية حالياً.');
            return Promise.resolve(false);
        }

        isExporting = true;
        console.log('[ExportManager] بدء التصدير مع الطبقات والفلاتر...');

        const state = window.StateManager ? StateManager.getState() : {};
        const quality = state.quality || '1080p';
        const exportOptions = state.exportOptions || {};
        const duration = state.totalDuration || 10;

        // التحقق من الإعلانات (اختصار)
        let adRequired = 0;
        if (quality === '4K') adRequired = 6;
        else if (quality === '2K') adRequired = 3;
        else if (quality === '1080p') adRequired = 2;
        else if (quality === '720p') adRequired = 1;
        if (exportOptions.removeWatermark) adRequired += 1;
        if (exportOptions.interactive) adRequired += 5;

        const performExport = (resolve) => {
            ensureLayersReady(quality).then(async (layersReady) => {
                if (!layersReady) {
                    alert('⚠️ فشل تحميل الطبقات. سيتم التصدير بدونها.');
                }

                const canvas = document.getElementById('mainEditorCanvas') || document.getElementById('editorCanvas');
                if (!canvas) {
                    alert('⚠️ لم يتم العثور على Canvas للتصدير.');
                    isExporting = false;
                    resolve(false);
                    return;
                }

                // إنشاء Canvas مؤقت للتصدير
                const exportCanvas = document.createElement('canvas');
                const width = canvas.width || 1920;
                const height = canvas.height || 1080;
                exportCanvas.width = width;
                exportCanvas.height = height;
                const ctx = exportCanvas.getContext('2d');

                // رسم المصدر الحالي
                const source = window.CanvasRenderer ? CanvasRenderer.getSource() : null;
                if (source) {
                    ctx.drawImage(source, 0, 0, width, height);
                } else {
                    ctx.drawImage(canvas, 0, 0, width, height);
                }

                // تطبيق الطبقات (إن كانت جاهزة)
                if (layersReady && window.LayerEngine) {
                    LayerEngine.compositeWithPreRenderedLayers(exportCanvas, width, height);
                    console.log('[ExportManager] ✅ تم تطبيق الطبقات على التصدير.');
                } else {
                    console.warn('[ExportManager] ⚠️ لم يتم تطبيق الطبقات.');
                }

                // 🔥 تطبيق الفلتر الشفاف (من filterManager)
                await applyFilterOverlay(ctx, width, height);

                // تصدير الفيديو
                if (window.VideoExporter) {
                    const fps = 30;
                    VideoExporter.exportVideo(
                        exportCanvas,
                        duration,
                        fps,
                        quality,
                        function(progress) {
                            console.log(`[ExportManager] تقدم التصدير: ${Math.round(progress)}%`);
                        },
                        function(blob) {
                            isExporting = false;
                            const filename = `miraco_export_${quality}_${Date.now()}.mp4`;
                            VideoExporter.downloadVideo(blob, filename);
                            alert(`✅ تم تصدير الفيديو بجودة ${quality} مع الطبقات والفلاتر!`);
                            resolve(true);
                        },
                        function(err) {
                            isExporting = false;
                            alert('❌ فشل التصدير: ' + err);
                            resolve(false);
                        }
                    );
                } else {
                    alert(`📤 تم التصدير بجودة ${quality} (محاكاة).`);
                    isExporting = false;
                    resolve(true);
                }
            });
        };

        // التعامل مع الإعلانات
        if (window.AdManager && adRequired > 0) {
            const goals = [];
            if (quality === '4K') goals.push('4K');
            if (exportOptions.removeWatermark) goals.push('remove_watermark');
            if (exportOptions.interactive) goals.push('interactive_engine');

            return new Promise((resolve) => {
                AdManager.requestGoals(goals, (success) => {
                    if (success) {
                        performExport(resolve);
                    } else {
                        alert('⚠️ يجب مشاهدة الإعلانات المطلوبة للتصدير.');
                        isExporting = false;
                        resolve(false);
                    }
                });
            });
        } else {
            return new Promise((resolve) => {
                performExport(resolve);
            });
        }
    }

    // ============================================================
    // 5. دالة خاصة بـ Creator
    // ============================================================
    function exportFromCreator(images, objects, options) {
        if (images && images.length > 0 && window.LayerEngine) {
            const quality = window.StateManager ? StateManager.getQuality() : '4K';
            LayerEngine.loadPreRenderedLayers(quality);
        }
        return startExport(options);
    }

    // ============================================================
    // 6. دوال حالة التصدير
    // ============================================================
    function isExportingNow() {
        return isExporting;
    }

    // ============================================================
    // 7. الواجهة العامة
    // ============================================================
    return {
        setQuality,
        getQuality,
        startExport,
        exportFromCreator,
        isExporting: isExportingNow
    };

})();

window.ExportManager = ExportManager;
console.log('✅ [miraco] export_manager.js (المعدل لدعم filterManager) تم تحميله.');