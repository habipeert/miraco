// ================================================================
// miraco - editor_loader.js (المعدل بالكامل)
// ================================================================

(function() {
    'use strict';

    function initEditor() {
        console.log('📦 [editor_loader] تهيئة المحرر...');

        const canvas = document.getElementById('mainEditorCanvas') || document.getElementById('editorCanvas');
        const viewport = document.getElementById('viewportArea') || document.getElementById('viewport');
        const placeholder = document.getElementById('viewportPlaceholder');
        const playBtn = document.getElementById('btnPlay');

        if (!canvas) {
            console.error('❌ Canvas غير موجود.');
            return;
        }

        // ============================================================
        // 1. تعطيل زر التشغيل افتراضياً
        // ============================================================
        if (playBtn) {
            playBtn.disabled = true;
            playBtn.style.opacity = '0.4';
            console.log('⏸️ زر التشغيل معطل افتراضياً.');
        }

        // ============================================================
        // 2. تهيئة CanvasRenderer
        // ============================================================
        if (window.CanvasRenderer) {
            CanvasRenderer.init(canvas);
            console.log('✅ CanvasRenderer تم تهيئته.');
        }

        // ============================================================
        // 3. تهيئة LayerEngine
        // ============================================================
        if (window.LayerEngine) {
            if (window.StateManager) {
                LayerEngine.bindStateManager();
            }
            console.log('✅ LayerEngine مرتبط.');
        }

        // ============================================================
        // 4. ربط AdjustmentProcessor
        // ============================================================
        if (window.AdjustmentProcessor && window.CanvasRenderer) {
            AdjustmentProcessor.setApplyCallback(function(values) {
                if (window.CanvasRenderer) CanvasRenderer.refresh();
                if (window.StateManager) StateManager.setProperties(values);
            });
            if (window.StateManager) {
                const props = StateManager.getAllProperties();
                for (const [key, value] of Object.entries(props)) {
                    AdjustmentProcessor.setValue(key, value);
                }
            }
            AdjustmentProcessor.apply();
            console.log('✅ AdjustmentProcessor مرتبط.');
        }

        // ============================================================
        // 5. مستمعات StateManager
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
                if (event === 'quality') {
                    console.log('📤 تغيير الجودة إلى:', data);
                }
            });

            const savedQuality = StateManager.getQuality() || '4K';
            document.querySelectorAll('.btn-quality, .quality-badges span').forEach(function(el) {
                if (el.dataset.quality === savedQuality) {
                    el.classList.add('active');
                } else {
                    el.classList.remove('active');
                }
            });
            if (window.ExportManager) ExportManager.setQuality(savedQuality);
            console.log('✅ StateManager مرتبط.');
        }

        // ============================================================
        // 6. تعبئة قائمة الفلاتر
        // ============================================================
        function populateFilterList() {
            const select = document.getElementById('filterSelect');
            if (!select || !window.filterManager) return;

            const allFilters = window.filterManager.getAllFilters();
            const categories = {};
            allFilters.forEach(f => {
                if (!categories[f.category]) categories[f.category] = [];
                categories[f.category].push(f);
            });

            select.innerHTML = '<option value="">اختر فلتراً (650 فلتر)</option>';
            for (const [category, filters] of Object.entries(categories)) {
                const optGroup = document.createElement('optgroup');
                optGroup.label = category;
                filters.forEach(f => {
                    const opt = document.createElement('option');
                    opt.value = f.id;
                    opt.textContent = `${f.name} (${f.categoryTag})`;
                    optGroup.appendChild(opt);
                });
                select.appendChild(optGroup);
            }

            if (window.StateManager) {
                const savedFilter = StateManager.get('selectedFilter');
                if (savedFilter && savedFilter.id) {
                    select.value = savedFilter.id;
                }
            }

            select.addEventListener('change', function() {
                const filterId = parseInt(this.value);
                if (filterId && window.filterManager) {
                    const filterData = window.filterManager.getFilterById(filterId);
                    if (filterData) {
                        if (window.StateManager) {
                            StateManager.set('selectedFilter', filterData);
                        }
                        if (window.CanvasRenderer) {
                            CanvasRenderer.refresh();
                        }
                        console.log('🎨 تم تطبيق الفلتر:', filterData.name);
                    }
                } else {
                    if (window.StateManager) {
                        StateManager.set('selectedFilter', null);
                    }
                    if (window.CanvasRenderer) {
                        CanvasRenderer.refresh();
                    }
                }
            });
        }

        setTimeout(populateFilterList, 500);

        // ============================================================
        // 7. زر الاستيراد (المعدل بالكامل)
        // ============================================================
        const importBtn = document.getElementById('importBtn');
        if (importBtn) {
            importBtn.addEventListener('click', function() {
                const input = document.createElement('input');
                input.type = 'file';
                input.accept = 'image/*,video/*';
                input.onchange = function() {
                    const file = this.files[0];
                    if (!file) return;

                    const blobUrl = URL.createObjectURL(file);
                    if (placeholder) placeholder.style.display = 'none';

                    const loadMedia = function(media, duration) {
                        // تفعيل زر التشغيل
                        if (playBtn) {
                            playBtn.disabled = false;
                            playBtn.style.opacity = '1';
                            playBtn.style.cursor = 'pointer';
                            console.log('✅ تم تفعيل زر التشغيل.');
                        }

                        // عرض الوسائط
                        if (window.CanvasRenderer) {
                            CanvasRenderer.setSource(media);
                            CanvasRenderer.start();
                        }

                        // تحميل الطبقات
                        const quality = window.StateManager ? StateManager.getQuality() : '4K';
                        if (window.LayerEngine) {
                            LayerEngine.loadPreRenderedLayers(quality).then(() => {
                                if (window.CanvasRenderer) {
                                    CanvasRenderer.refresh();
                                }
                            });
                        }

                        if (window.StateManager) {
                            StateManager.set('sourceMedia', media);
                            StateManager.set('totalDuration', duration);
                        }

                        // تحديث شريط التايم لاين
                        const markerTicks = document.getElementById('markerTicks');
                        if (markerTicks) {
                            markerTicks.innerHTML = '';
                            const step = Math.max(1, Math.floor(duration / 8));
                            for (let i = 0; i <= duration; i += step) {
                                const span = document.createElement('span');
                                span.textContent = `00:${i.toString().padStart(2, '0')}`;
                                markerTicks.appendChild(span);
                            }
                        }

                        // تحديث عداد الوقت
                        const timeDisplay = document.getElementById('timeCounterDisplay');
                        const totSec = Math.floor(duration).toString().padStart(2, '0');
                        if (timeDisplay) {
                            timeDisplay.textContent = `00:00 / 00:${totSec}`;
                        }

                        // تحديث المتغير العام للمدة
                        window._maxDuration = duration;
                        maxDuration = duration;

                        console.log('✅ تم تحميل الوسائط (المدة:', duration, 'ثانية)');
                    };

                    if (file.type.startsWith('image/')) {
                        const img = new Image();
                        img.onload = function() {
                            // ضبط أبعاد Canvas
                            canvas.width = img.width;
                            canvas.height = img.height;
                            if (window.CanvasRenderer) {
                                CanvasRenderer.resize(img.width, img.height);
                            }
                            loadMedia(img, 5);
                        };
                        img.src = blobUrl;
                    } else if (file.type.startsWith('video/')) {
                        const vid = document.createElement('video');
                        vid.src = blobUrl;
                        vid.muted = true;
                        vid.loop = true;

                        vid.onloadedmetadata = function() {
                            const duration = vid.duration || 30;
                            console.log('📹 مدة الفيديو الفعلية:', duration, 'ثانية');
                            window._maxDuration = duration;
                            // تحديث المدة في الواجهة
                            const markerTicks = document.getElementById('markerTicks');
                            if (markerTicks) {
                                markerTicks.innerHTML = '';
                                const step = Math.max(1, Math.floor(duration / 8));
                                for (let i = 0; i <= duration; i += step) {
                                    const span = document.createElement('span');
                                    span.textContent = `00:${i.toString().padStart(2, '0')}`;
                                    markerTicks.appendChild(span);
                                }
                            }
                            loadMedia(vid, duration);
                        };

                        vid.onloadeddata = function() {
                            const w = vid.videoWidth || 1920;
                            const h = vid.videoHeight || 1080;
                            canvas.width = w;
                            canvas.height = h;
                            if (window.CanvasRenderer) {
                                CanvasRenderer.resize(w, h);
                                CanvasRenderer.setSource(vid);
                                CanvasRenderer.start();
                            }
                            console.log('📐 أبعاد الفيديو:', w, 'x', h);
                        };

                        vid.load();
                    }
                };
                input.click();
            });
        }

        // ============================================================
        // 8. أزرار الجودة (مع شريط تحميل)
        // ============================================================
        document.querySelectorAll('.btn-quality, .quality-badges span').forEach(function(el) {
            el.addEventListener('click', function() {
                const quality = this.dataset.quality;
                if (!quality) return;
                document.querySelectorAll('.btn-quality, .quality-badges span').forEach(function(b) {
                    b.classList.remove('active');
                });
                this.classList.add('active');

                if (window.StateManager) {
                    StateManager.setQuality(quality);
                }
                if (window.ExportManager) {
                    ExportManager.setQuality(quality);
                }

                // محاكاة شريط تحميل
                const qualityInfo = document.getElementById('qualityInfo');
                if (qualityInfo) {
                    qualityInfo.textContent = `⏳ تحميل ${quality}... 0%`;
                }

                let progress = 0;
                const interval = setInterval(() => {
                    progress += 10;
                    if (qualityInfo) {
                        qualityInfo.textContent = `⏳ تحميل ${quality}... ${progress}%`;
                    }
                    if (progress >= 100) {
                        clearInterval(interval);
                        if (qualityInfo) {
                            qualityInfo.textContent = `📤 ${quality}`;
                        }
                        if (window.LayerEngine) {
                            LayerEngine.loadPreRenderedLayers(quality).then(() => {
                                if (window.CanvasRenderer) {
                                    CanvasRenderer.refresh();
                                }
                            });
                        }
                        // إظهار خطوط الطبقات
                        const tracks = document.querySelectorAll('.track-content-lane');
                        tracks.forEach((track, index) => {
                            if (index > 1) {
                                track.style.border = '1px solid #00c2ff';
                            }
                        });
                        console.log('✅ تم تحميل الجودة:', quality);
                    }
                }, 200);
            });
        });

        // ============================================================
        // 9. زر التصدير
        // ============================================================
        const exportBtn = document.getElementById('exportBtn');
        if (exportBtn) {
            exportBtn.addEventListener('click', function() {
                const quality = window.StateManager ? StateManager.getQuality() : '4K';
                if (window.LayerEngine && !LayerEngine.isPreRenderedReady()) {
                    alert('⚠️ جارٍ تحميل الطبقات... انتظر لحظة ثم حاول مجدداً.');
                    LayerEngine.loadPreRenderedLayers(quality).then(() => {
                        if (LayerEngine.isPreRenderedReady()) {
                            alert('✅ الطبقات جاهزة الآن.');
                        }
                    });
                    return;
                }

                if (window.ExportManager) {
                    const options = window.StateManager ? StateManager.getExportOptions() : {};
                    ExportManager.startExport(options);
                } else {
                    alert('📤 تصدير المشروع');
                }
            });
        }

        // ============================================================
        // 10. زر إعادة ضبط الكاميرا
        // ============================================================
        const resetCamBtn = document.getElementById('resetCameraBtn');
        if (resetCamBtn && window.CameraEngine) {
            resetCamBtn.addEventListener('click', function() {
                CameraEngine.reset();
                if (window.CanvasRenderer) CanvasRenderer.refresh();
            });
        }

        // ============================================================
        // 11. ضبط حجم Canvas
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

        console.log('✅ [editor_loader] التهيئة الكاملة.');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initEditor);
    } else {
        setTimeout(initEditor, 100);
    }

})();

console.log('✅ [miraco] editor_loader.js تم تحميله.');