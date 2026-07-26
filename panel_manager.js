// ================================================================
// miraco - panel_manager.js (المعدل للربط مع AdjustmentProcessor و CanvasRenderer)
// ================================================================

const PanelManager = (function() {
    'use strict';

    var panelElement = null;
    var contentElement = null;
    var currentPanel = null;

    // ===== تهيئة المدير =====
    function init(panelElementId, contentElementId) {
        panelElement = document.getElementById(panelElementId);
        contentElement = document.getElementById(contentElementId);
        if (!panelElement || !contentElement) {
            console.error('❌ [PanelManager] عناصر اللوحة غير موجودة.');
            return false;
        }
        console.log('✅ [PanelManager] تم التهيئة.');
        return true;
    }

    // ===== محتوى لوحة الظبط (مع أشرطة تمرير حقيقية) =====
    function getAdjustContent() {
        var props = window.AdjustmentProcessor ? AdjustmentProcessor.getProperties() : {};
        var html = '<h3>⚙️ خصائص الظبط</h3>';

        // === الخصائص من -100 إلى 100 ===
        html += '<div style="margin-top:10px; border-top:1px solid #333333; padding-top:10px;">';
        var range100 = ['brightness', 'contrast', 'saturation', 'vibrance', 'temperature', 'tint', 'shadows', 'highlights', 'blacks', 'whites', 'exposure'];
        for (var i = 0; i < range100.length; i++) {
            var key = range100[i];
            if (props[key]) {
                var p = props[key];
                var val = AdjustmentProcessor.getValue(key);
                html += '<div class="ctrl-group">' +
                        '<label>' + p.label + ' <span class="value" id="val-' + key + '">' + val + '</span></label>' +
                        '<input type="range" min="' + p.min + '" max="' + p.max + '" value="' + val + '" ' +
                        'oninput="PanelManager.updateProperty(\'' + key + '\', parseInt(this.value)); ' +
                        'document.getElementById(\'val-' + key + '\').textContent = this.value;">' +
                        '</div>';
            }
        }
        html += '</div>';

        // === الخصائص من 0 إلى 100 ===
        html += '<div style="margin-top:10px; border-top:1px solid #333333; padding-top:10px;">';
        var range0to100 = ['sharpness', 'clarity', 'blur', 'grain', 'vignette', 'bakedLight', 'softShadows', 'motionBlur', 'parallax', 'noiseReduction'];
        for (var j = 0; j < range0to100.length; j++) {
            var key2 = range0to100[j];
            if (props[key2]) {
                var p2 = props[key2];
                var val2 = AdjustmentProcessor.getValue(key2);
                html += '<div class="ctrl-group">' +
                        '<label>' + p2.label + ' <span class="value" id="val-' + key2 + '">' + val2 + '</span></label>' +
                        '<input type="range" min="' + p2.min + '" max="' + p2.max + '" value="' + val2 + '" ' +
                        'oninput="PanelManager.updateProperty(\'' + key2 + '\', parseInt(this.value)); ' +
                        'document.getElementById(\'val-' + key2 + '\').textContent = this.value;">' +
                        '</div>';
            }
        }
        html += '</div>';

        // === أزرار التحكم ===
        html += '<button class="btn-outline-white-small" style="width:100%; border-color:#c9a84c; color:#c9a84c; margin-top:15px;" ' +
                'onclick="PanelManager.applyAdjustments();">✅ تطبيق الظبط</button>' +
                '<button class="btn-outline-white-small" style="width:100%; margin-top:5px;" ' +
                'onclick="PanelManager.resetAdjustments();">🔄 إعادة ضبط</button>';

        return html;
    }

    // ===== محتوى لوحة نسبة العرض =====
    function getRatioContent() {
        var ratios = ['16:9', '9:16', '1:1', '4:3', '3:4', '2.35:1', '1.85:1', '2:1', '5.8'];
        var html = '<h3>📐 نسبة العرض إلى الارتفاع</h3><div class="badge-grid">';
        for (var i = 0; i < ratios.length; i++) {
            var r = ratios[i];
            var isActive = (r === '16:9') ? ' style="border-color:#ffffff;"' : '';
            html += '<span onclick="PanelManager.setRatio(\'' + r + '\')" ' + isActive + '>' + r + '</span>';
        }
        html += '</div>';
        return html;
    }

    // ===== محتوى لوحة الفلاتر =====
    function getFiltersContent() {
        var filters = ['طبيعي', 'سينمائي', 'أسود وأبيض', 'دافئ', 'بارد', 'سيبيا', 'نيون', 'فينتج', 'حالم', 'مشمس'];
        var html = '<h3>🎨 الفلاتر</h3><div class="badge-grid">';
        for (var i = 0; i < filters.length; i++) {
            var f = filters[i];
            var isActive = (f === 'طبيعي') ? ' style="border-color:#ffffff;"' : '';
            html += '<span onclick="PanelManager.applyFilter(\'' + f + '\')" ' + isActive + '>' + f + '</span>';
        }
        html += '</div><button class="btn-outline-white-small" style="width:100%; margin-top:15px;" onclick="alert(\'تحميل LUT مخصص\')">➕ تحميل LUT مخصص</button>';
        return html;
    }

    // ===== محتوى لوحة الخلفية =====
    function getBackgroundContent() {
        var html = '<h3>🌌 الخلفية</h3>' +
                '<div class="import-area" onclick="document.getElementById(\'bgImageInput\').click()">' +
                '<span>🖼️</span><p>استيراد صورة خلفية</p>' +
                '<input type="file" id="bgImageInput" class="file-input" accept="image/*">' +
                '</div>' +
                '<div class="ctrl-group"><label>لون الخلفية</label>' +
                '<input type="color" value="#000000" style="width:100%; height:40px; background:transparent; border:1px solid #333333;"></div>' +
                '<div class="ctrl-group"><label>الضبابية <span class="value" id="bgBlurVal">0%</span></label>' +
                '<input type="range" min="0" max="100" value="0" oninput="document.getElementById(\'bgBlurVal\').textContent = this.value + \'%\';"></div>' +
                '<div class="badge-grid" style="margin-top:10px;">' +
                '<span onclick="alert(\'خلفية سوداء\')">خلفية سوداء</span>' +
                '<span onclick="alert(\'تدرج رمادي\')">تدرج رمادي</span>' +
                '<span onclick="alert(\'خلفية بيضاء\')">خلفية بيضاء</span>' +
                '</div>' +
                '<button class="btn-outline-white-small" style="width:100%; border-color:#c9a84c; color:#c9a84c; margin-top:15px;" onclick="PanelManager.applyBackground()">✅ تطبيق الخلفية</button>';
        return html;
    }

    // ===== محتوى لوحة النص =====
    function getTextContent() {
        return '<h3>🅰️ النصوص والعناوين</h3>' +
                '<div class="ctrl-group"><label>إضافة نص جديد</label><input type="text" id="newTextInput" placeholder="اكتب النص هنا..." style="width:100%; background:#0a0a0a; border:1px solid #333333; padding:8px; color:#ffffff;"></div>' +
                '<button class="btn-outline-white-small" style="width:100%; border-color:#c9a84c; color:#c9a84c;" onclick="PanelManager.addText()">➕ إضافة نص</button>' +
                '<div class="badge-grid" style="margin-top:10px;"><span onclick="alert(\'عنوان رئيسي\')">عنوان رئيسي</span><span onclick="alert(\'ترجمة\')">ترجمة</span><span onclick="alert(\'شعار\')">شعار</span></div>';
    }

    // ===== محتوى لوحة الصوت =====
    function getAudioContent() {
        return '<h3>🎵 الصوت والمؤثرات</h3>' +
                '<button class="btn-outline-white-small" style="width:100%; border-color:#c9a84c; color:#c9a84c;" onclick="PanelManager.loadAudio()">📤 رفع ملف صوتي</button>' +
                '<div class="ctrl-group"><label>مستوى الصوت <span class="value">100%</span></label>' +
                '<input type="range" min="0" max="100" value="100" oninput="this.nextElementSibling.textContent = this.value + \'%\';"></div>' +
                '<div class="badge-grid" style="margin-top:10px;"><span onclick="alert(\'موسيقى تصويرية\')">موسيقى تصويرية</span><span onclick="alert(\'مؤثرات\')">مؤثرات</span><span onclick="alert(\'تعليق صوتي\')">تعليق صوتي</span></div>';
    }

    // ===== دوال التحكم في الخصائص =====
    function updateProperty(key, value) {
        if (window.AdjustmentProcessor) {
            AdjustmentProcessor.setValue(key, value);
            // تحديث Canvas فوراً
            if (window.CanvasRenderer) {
                CanvasRenderer.refresh();
            }
        }
    }

    function applyAdjustments() {
        if (window.AdjustmentProcessor) {
            AdjustmentProcessor.apply();
            if (window.CanvasRenderer) {
                CanvasRenderer.refresh();
            }
            alert('✅ تم تطبيق الظبط على الفيديو.');
        }
    }

    function resetAdjustments() {
        if (window.AdjustmentProcessor) {
            AdjustmentProcessor.reset();
            if (window.CanvasRenderer) {
                CanvasRenderer.refresh();
            }
            alert('🔄 تم إعادة ضبط جميع الخصائص.');
        }
    }

    // ===== دوال الفلاتر =====
    function applyFilter(name) {
        if (window.CanvasRenderer) {
            CanvasRenderer.setFilter(name);
            alert('✅ تم تطبيق فلتر: ' + name);
        } else {
            alert('⚠️ CanvasRenderer غير متاح.');
        }
    }

    // ===== دوال النصوص =====
    function addText() {
        var input = document.getElementById('newTextInput');
        if (!input) return;
        var text = input.value.trim();
        if (!text) {
            alert('⚠️ يرجى كتابة النص أولاً.');
            return;
        }
        if (window.TextOverlay) {
            var id = TextOverlay.addText({
                text: text,
                x: 50,
                y: 50,
                fontSize: 40,
                color: '#ffffff',
                shadow: true
            });
            alert('✅ تم إضافة النص #' + id);
            if (window.CanvasRenderer) {
                CanvasRenderer.refresh();
            }
            input.value = '';
        } else {
            alert('⚠️ TextOverlay غير متاح.');
        }
    }

    // ===== دوال الصوت =====
    function loadAudio() {
        if (window.AudioMixer) {
            var input = document.createElement('input');
            input.type = 'file';
            input.accept = 'audio/*';
            input.onchange = function(e) {
                var file = this.files[0];
                if (file) {
                    AudioMixer.init();
                    AudioMixer.loadAudio(file, 'main_audio').then(function() {
                        AudioMixer.playAudio('main_audio', 0, 0.7);
                        alert('✅ تم تشغيل الصوت: ' + file.name);
                    }).catch(function(err) {
                        alert('⚠️ فشل تحميل الصوت: ' + err);
                    });
                }
            };
            input.click();
        } else {
            alert('⚠️ AudioMixer غير متاح.');
        }
    }

    // ===== دوال الخلفية =====
    function applyBackground() {
        if (window.BackgroundChanger && window.CanvasRenderer) {
            // محاكاة تطبيق الخلفية
            alert('✅ تم تطبيق الخلفية (سيتم ربطها مع BackgroundChanger لاحقاً)');
            if (window.CanvasRenderer) {
                CanvasRenderer.refresh();
            }
        } else {
            alert('⚠️ BackgroundChanger غير متاح.');
        }
    }

    // ===== دوال نسبة العرض =====
    function setRatio(ratio) {
        alert('📐 تم تغيير النسبة إلى: ' + ratio + ' (سيتم ربطها مع CanvasRenderer لاحقاً)');
    }

    // ===== فتح لوحة =====
    function openPanel(type) {
        if (!panelElement || !contentElement) {
            console.warn('⚠️ [PanelManager] لم يتم تهيئة المدير.');
            return;
        }

        if (currentPanel === type && panelElement.classList.contains('open')) {
            closePanel();
            return;
        }

        var content = '';
        switch(type) {
            case 'adjust': content = getAdjustContent(); break;
            case 'ratio': content = getRatioContent(); break;
            case 'filters': content = getFiltersContent(); break;
            case 'bg': content = getBackgroundContent(); break;
            case 'text': content = getTextContent(); break;
            case 'audio': content = getAudioContent(); break;
            default:
                console.warn('⚠️ [PanelManager] نوع لوحة غير معروف: ' + type);
                return;
        }

        contentElement.innerHTML = content;
        panelElement.classList.add('open');
        currentPanel = type;
        console.log('📂 [PanelManager] تم فتح اللوحة: ' + type);
    }

    function closePanel() {
        if (panelElement) {
            panelElement.classList.remove('open');
            currentPanel = null;
            console.log('📂 [PanelManager] تم إغلاق اللوحة.');
        }
    }

    function isOpen() {
        return panelElement ? panelElement.classList.contains('open') : false;
    }

    function getCurrentPanel() {
        return currentPanel;
    }

    function togglePanel(type) {
        if (isOpen() && currentPanel === type) {
            closePanel();
        } else {
            openPanel(type);
        }
    }

    // ===== الواجهة العامة =====
    return {
        init: init,
        openPanel: openPanel,
        closePanel: closePanel,
        isOpen: isOpen,
        getCurrentPanel: getCurrentPanel,
        togglePanel: togglePanel,
        // دوال التحكم
        updateProperty: updateProperty,
        applyAdjustments: applyAdjustments,
        resetAdjustments: resetAdjustments,
        applyFilter: applyFilter,
        addText: addText,
        loadAudio: loadAudio,
        applyBackground: applyBackground,
        setRatio: setRatio
    };
})();

window.PanelManager = PanelManager;

console.log('✅ [miraco] panel_manager.js (المعدل) تم تحميله.');