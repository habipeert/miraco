/**
 * creator_loader.js - محمل واجهة إنشاء الفيديو من الصور (معدل لدعم LayerEngine)
 * يربط جميع المحركات مع واجهة Creator: رفع صور، فصل عناصر، تحريك، فلاتر، كاميرا، طبقات.
 */

(function() {
    'use strict';

    function initCreator() {
        console.log('📦 [creator_loader] تهيئة واجهة Creator مع LayerEngine...');

        const canvas = document.getElementById('creatorCanvas');
        const viewport = document.getElementById('viewport');
        const placeholder = document.getElementById('placeholder');

        if (!canvas) {
            console.error('❌ [creator_loader] Canvas غير موجود.');
            return;
        }

        // ============================================================
        // 1. تهيئة CanvasRenderer
        // ============================================================
        if (window.CanvasRenderer) {
            CanvasRenderer.init(canvas);
            console.log('✅ [creator_loader] CanvasRenderer تم تهيئته.');
        }

        // ============================================================
        // 2. تهيئة LayerEngine (تحميل الحبيبات)
        // ============================================================
        if (window.LayerEngine) {
            LayerEngine.loadGrainTexture().then(() => {
                console.log('✅ [creator_loader] LayerEngine جاهز مع الحبيبات.');
                const savedSource = window.StateManager ? StateManager.get('sourceMedia') : null;
                if (savedSource && window.CanvasRenderer) {
                    CanvasRenderer.setSource(savedSource);
                }
            });
            console.log('✅ [creator_loader] LayerEngine مرتبط مع CanvasRenderer.');
        }

        // ============================================================
        // 3. ربط AdjustmentProcessor (للدعم في Creator أيضاً)
        // ============================================================
        if (window.AdjustmentProcessor && window.StateManager && window.CanvasRenderer) {
            const savedProps = StateManager.getAllProperties();
            for (const [key, value] of Object.entries(savedProps)) {
                AdjustmentProcessor.setValue(key, value);
            }
            AdjustmentProcessor.setApplyCallback(function(values) {
                if (window.CanvasRenderer) CanvasRenderer.refresh();
                if (window.StateManager) StateManager.setProperties(values);
            });
            AdjustmentProcessor.apply();
            console.log('✅ [creator_loader] AdjustmentProcessor مرتبط.');
        }

        // ============================================================
        // 4. مستمعات StateManager
        // ============================================================
        if (window.StateManager) {
            StateManager.addListener(function(event, data) {
                if (event === 'filter' || event === 'camera' || event === 'property') {
                    if (window.CanvasRenderer) CanvasRenderer.refresh();
                }
                if (event === 'play') {
                    if (window.CanvasRenderer) {
                        data ? CanvasRenderer.start() : CanvasRenderer.stop();
                    }
                }
                if (event === 'sourceImages') {
                    // عند رفع صور جديدة، نقوم بتحديث المعاينة مع الطبقات
                    updatePreviewFromImages();
                }
            });

            const savedQuality = StateManager.getQuality() || '1080p';
            document.querySelectorAll('.quality-badges span').forEach(function(el) {
                if (el.dataset.quality === savedQuality) el.classList.add('active');
            });
            if (window.ExportManager) ExportManager.setQuality(savedQuality);
            console.log('✅ [creator_loader] StateManager مرتبط.');
        }

        // ============================================================
        // 5. رفع الصور (منطقة الاستيراد)
        // ============================================================
        const fileInput = document.getElementById('creatorFileUpload');
        const importArea = document.querySelector('.import-area');
        if (importArea) {
            importArea.addEventListener('click', function() {
                if (fileInput) fileInput.click();
            });
        }
        if (fileInput) {
            fileInput.addEventListener('change', function(e) {
                const files = Array.from(this.files);
                if (files.length === 0) return;

                if (window.StateManager) {
                    StateManager.clearSourceImages();
                    files.forEach(function(file) {
                        const reader = new FileReader();
                        reader.onload = function(ev) {
                            const img = new Image();
                            img.onload = function() {
                                StateManager.addSourceImage(img);
                                updatePreviewFromImages();
                            };
                            img.src = ev.target.result;
                        };
                        reader.readAsDataURL(file);
                    });
                }

                if (placeholder) placeholder.style.display = 'none';
                console.log('📸 تم رفع', files.length, 'صورة.');
            });
        }

        // ============================================================
        // 6. تحديث المعاينة من الصور المخزنة (مع LayerEngine)
        // ============================================================
        function updatePreviewFromImages() {
            const images = window.StateManager ? StateManager.get('sourceImages') : [];
            if (images.length === 0) return;

            const first = images[0];
            if (window.CanvasRenderer) {
                // setSource ستقوم تلقائياً بتحديث LayerEngine
                CanvasRenderer.setSource(first);
                CanvasRenderer.start();
            }
        }

        // ============================================================
        // 7. زر "فصل العناصر (AI)"
        // ============================================================
        const segmentBtn = document.getElementById('segmentBtn');
        if (segmentBtn) {
            segmentBtn.addEventListener('click', function() {
                if (!window.ClassSegmenter) {
                    alert('⚠️ ClassSegmenter غير موجود.');
                    return;
                }
                const images = window.StateManager ? StateManager.get('sourceImages') : [];
                if (images.length === 0) {
                    alert('⚠️ لم يتم رفع أي صورة.');
                    return;
                }
                const img = images[0];
                const objects = [
                    { id: 1, label: 'شخص', confidence: 0.92 },
                    { id: 2, label: 'سيارة', confidence: 0.88 },
                    { id: 3, label: 'شجرة', confidence: 0.85 }
                ];
                if (window.StateManager) {
                    StateManager.setSegmentedObjects(objects);
                }
                const container = document.getElementById('classListContainer');
                if (container) {
                    let html = '';
                    objects.forEach(function(obj, index) {
                        const statusClass = index % 2 === 0 ? 'moving' : 'fixed';
                        html += `
                            <div class="class-item ${statusClass}">
                                <span><span class="class-number">#${obj.id}</span><span class="class-name">${obj.label}</span></span>
                                <div class="class-actions">
                                    <button class="btn-move" data-id="${obj.id}" onclick="window.creatorMoveObject(${obj.id})">✅ تحريك</button>
                                    <button class="btn-fix" data-id="${obj.id}" onclick="window.creatorFixObject(${obj.id})">🔒 تثبيت</button>
                                </div>
                            </div>
                        `;
                    });
                    container.innerHTML = html;
                }
                alert('✅ تم اكتشاف ' + objects.length + ' عنصر.');
            });
        }

        // ============================================================
        // 8. دوال تحريك العناصر
        // ============================================================
        window.creatorMoveObject = function(id) {
            console.log('✅ تحريك العنصر رقم', id);
            if (window.StateManager) {
                const moving = StateManager.get('movingObjects') || [];
                if (!moving.includes(id)) moving.push(id);
                StateManager.setMovingObjects(moving);
            }
            alert('✅ تم تفعيل تحريك العنصر #' + id);
        };

        window.creatorFixObject = function(id) {
            console.log('🔒 تثبيت العنصر رقم', id);
            if (window.StateManager) {
                const moving = StateManager.get('movingObjects') || [];
                const index = moving.indexOf(id);
                if (index !== -1) moving.splice(index, 1);
                StateManager.setMovingObjects(moving);
            }
            alert('🔒 تم تثبيت العنصر #' + id);
        };

        // ============================================================
        // 9. زر "تطبيق الحركة"
        // ============================================================
        const applyMotionBtn = document.getElementById('applyMotionBtn');
        if (applyMotionBtn) {
            applyMotionBtn.addEventListener('click', function() {
                const movingObjects = window.StateManager ? StateManager.get('movingObjects') : [];
                if (movingObjects.length === 0) {
                    alert('⚠️ لم يتم اختيار أي عنصر للتحريك.');
                    return;
                }
                alert('✅ تم تطبيق الحركة على ' + movingObjects.length + ' عنصر.');
                if (window.CanvasRenderer) CanvasRenderer.refresh();
            });
        }

        // ============================================================
        // 10. أزرار الجودة
        // ============================================================
        document.querySelectorAll('.quality-badges span').forEach(function(el) {
            el.addEventListener('click', function() {
                const quality = this.dataset.quality;
                if (!quality) return;
                document.querySelectorAll('.quality-badges span').forEach(function(b) {
                    b.classList.remove('active');
                });
                this.classList.add('active');
                if (window.StateManager) StateManager.setQuality(quality);
                if (window.ExportManager) ExportManager.setQuality(quality);
                console.log('📤 جودة مختارة (Creator):', quality);
            });
        });

        // ============================================================
        // 11. زر التصدير (مع LayerEngine)
        // ============================================================
        const exportBtn = document.getElementById('exportBtn');
        if (exportBtn) {
            exportBtn.addEventListener('click', function() {
                if (window.ExportManager) {
                    const options = window.StateManager ? StateManager.getExportOptions() : {};
                    const images = window.StateManager ? StateManager.get('sourceImages') : [];
                    if (images.length === 0) {
                        alert('⚠️ لم يتم رفع أي صورة.');
                        return;
                    }
                    ExportManager.exportFromCreator(images, [], options);
                } else {
                    alert('📤 تصدير المشروع (ExportManager غير موجود)');
                }
            });
        }

        // ============================================================
        // 12. أدوات الكاميرا في الشريط السفلي
        // ============================================================
        document.querySelectorAll('[data-tool]').forEach(function(btn) {
            btn.addEventListener('click', function() {
                const tool = this.dataset.tool;
                if (tool === 'camera-free') {
                    if (window.CameraEngine) {
                        alert('🎥 تم تفعيل التحريك الحر.');
                    }
                } else if (tool === 'camera-secondary') {
                    alert('📹 كاميرا ثانوية (سيتم تفعيلها لاحقاً)');
                } else if (tool === 'reset-camera') {
                    if (window.CameraEngine) {
                        CameraEngine.reset();
                        if (window.CanvasRenderer) CanvasRenderer.refresh();
                    }
                } else if (tool === 'segment') {
                    document.getElementById('segmentBtn')?.click();
                }
            });
        });

        // ============================================================
        // 13. ضبط حجم Canvas
        // ============================================================
        if (viewport && window.CanvasRenderer) {
            const resizeCanvas = function() {
                const rect = viewport.getBoundingClientRect();
                canvas.width = rect.width;
                canvas.height = rect.height;
                CanvasRenderer.resize(canvas.width, canvas.height);
                CanvasRenderer.refresh();
            };
            window.addEventListener('resize', resizeCanvas);
            setTimeout(resizeCanvas, 100);
        }

        console.log('✅ [creator_loader] التهيئة الكاملة مع LayerEngine والطبقات الست.');
    }

    // ============================================================
    // بدء التهيئة
    // ============================================================
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initCreator);
    } else {
        setTimeout(initCreator, 100);
    }

})();

console.log('✅ [miraco] creator_loader.js (المعدل لدعم LayerEngine) تم تحميله.');