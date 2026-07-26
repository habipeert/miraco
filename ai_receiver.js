// ================================================================
// miraco - core: ai_receiver.js
// الوظيفة: المستقبل المركزي للأوامر (بدون AI خارجي، فقط توجيه محلي)
// يستقبل الطلبات، يحللها، ويرسلها إلى المحركات المختصة
// ================================================================

const AIReceiver = (function() {
    'use strict';

    // =============================================================
    // 1. تحليل الأمر (استخراج الفعل، الهدف، القيمة، الرقم)
    // =============================================================
    function parseCommand(text) {
        // استخدام TextEnhancer لتنظيف النص أولاً
        const enhancedResult = TextEnhancer.enhance(text);
        if (enhancedResult.error) {
            return { error: enhancedResult.error };
        }

        const cleaned = enhancedResult.enhanced;
        const words = cleaned.split(' ');
        const action = enhancedResult.action || words[0] || '';
        const target = enhancedResult.target || null;
        const number = enhancedResult.number || null;

        // محاولة استخراج قيمة (مثل: "السطوع 50" -> value: 50)
        let value = null;
        for (let i = 0; i < words.length; i++) {
            const w = words[i];
            if (!isNaN(w) && parseFloat(w) !== 0) {
                value = parseFloat(w);
                break;
            }
        }

        // محاولة استخراج جودة (مثل: "4K", "1080p")
        let quality = null;
        const qualityKeywords = ['720p', '1080p', '4K', '8K', '12K'];
        for (let w of words) {
            if (qualityKeywords.includes(w)) {
                quality = w;
                break;
            }
        }

        // محاولة استخراج عنصر (شخص، سيارة، طائرة، إلخ)
        let element = null;
        const elementKeywords = ['شخص', 'سيارة', 'طائرة', 'سفينة', 'مبنى', 'شجرة'];
        for (let w of words) {
            if (elementKeywords.includes(w)) {
                element = w;
                break;
            }
        }

        // محاولة استخراج الاتجاه (يسار، يمين، أعلى، أسفل)
        let direction = null;
        const directionKeywords = ['يسار', 'يمين', 'أعلى', 'أسفل', 'للأمام', 'للخلف'];
        for (let w of words) {
            if (directionKeywords.includes(w)) {
                direction = w;
                break;
            }
        }

        return {
            original: text,
            cleaned: cleaned,
            action: action,
            target: target,
            number: number,
            value: value,
            quality: quality,
            element: element,
            direction: direction,
            fullData: enhancedResult
        };
    }

    // =============================================================
    // 2. تنفيذ الأمر (توجيهه إلى المحركات المناسبة)
    // =============================================================
    function executeCommand(parsed) {
        console.log('🧠 [AIReceiver] تنفيذ الأمر:', parsed);

        const action = parsed.action;
        const quality = parsed.quality;
        const value = parsed.value;
        const element = parsed.element;
        const number = parsed.number;
        const direction = parsed.direction;

        // =============================================================
        // 2.1 أوامر التصدير (Export)
        // =============================================================
        if (action === 'تصدير' || action === 'Export' || parsed.cleaned.includes('تصدير')) {
            if (quality) {
                // تعيين الجودة أولاً
                StateManager.setQuality(quality);
                ExportManager.setQuality(quality);
                // بدء التصدير
                const state = StateManager.getState();
                ExportManager.startExport({
                    interactive: state.isInteractiveMode || false,
                    removeWatermark: state.isWatermarkRemoved || false
                });
            } else {
                // تصدير بالجودة الحالية
                const state = StateManager.getState();
                ExportManager.startExport({
                    interactive: state.isInteractiveMode || false,
                    removeWatermark: state.isWatermarkRemoved || false
                });
            }
            return;
        }

        // =============================================================
        // 2.2 أوامر التحميل (Upload)
        // =============================================================
        if (action === 'تحميل' || action === 'رفع' || parsed.cleaned.includes('تحميل')) {
            console.log('📂 [AIReceiver] أمر تحميل ملف. سيتم فتح مستعرض الملفات.');
            // محاكاة فتح مستعرض الملفات (سيتم ربطه مع الواجهة لاحقاً)
            alert('📂 سيتم فتح مستعرض الملفات لتحميل الفيديو.');
            return;
        }

        // =============================================================
        // 2.3 أوامر التعديل (Adjustment)
        // =============================================================
        if (action === 'تعديل' || action === 'ظبط' || parsed.cleaned.includes('تعديل')) {
            // البحث عن خاصية معروفة في AdjustmentProcessor
            const props = AdjustmentProcessor.getProperties();
            let found = false;
            for (let key in props) {
                if (parsed.cleaned.includes(props[key].label)) {
                    if (value !== null) {
                        AdjustmentProcessor.setValue(key, value);
                        console.log(`✅ [AIReceiver] تم تعديل ${props[key].label} إلى ${value}`);
                        found = true;
                        break;
                    }
                }
            }
            if (!found) {
                // فتح لوحة الظبط لضبط يدوي
                PanelManager.openPanel('adjust');
            }
            return;
        }

        // =============================================================
        // 2.4 أوامر تحريك العناصر (Motion - للمحرك التفاعلي)
        // =============================================================
        if (action === 'تحريك' || action === 'حرك' || parsed.cleaned.includes('تحريك')) {
            if (element) {
                // تحريك العنصر المحدد
                StateManager.updateState({ selectedElement: element });
                console.log(`🚀 [AIReceiver] تحريك العنصر: ${element} (رقم ${number || 'غير محدد'})`);
                if (direction) {
                    console.log(`   الاتجاه: ${direction}`);
                }
                alert(`🚀 سيتم تحريك "${element}" ${direction ? 'إلى ' + direction : ''}`);
            } else {
                alert('🚀 يرجى تحديد العنصر الذي تريد تحريكه (مثال: حرك السيارة رقم 2 إلى اليسار)');
            }
            return;
        }

        // =============================================================
        // 2.5 أوامر تثبيت العناصر (Fix)
        // =============================================================
        if (action === 'تثبيت' || action === 'ثبت' || parsed.cleaned.includes('تثبيت')) {
            if (element) {
                StateManager.updateState({ selectedElement: element });
                console.log(`🔒 [AIReceiver] تثبيت العنصر: ${element} (رقم ${number || 'غير محدد'})`);
                alert(`🔒 تم تثبيت "${element}"`);
            } else {
                alert('🔒 يرجى تحديد العنصر الذي تريد تثبيته (مثال: ثبت السيارة رقم 3)');
            }
            return;
        }

        // =============================================================
        // 2.6 أوامر المحرك التفاعلي (Interactive Engine)
        // =============================================================
        if (parsed.cleaned.includes('محرك تفاعلي') || parsed.cleaned.includes('المحرك التفاعلي')) {
            const state = StateManager.getState();
            if (state.isInteractiveMode) {
                alert('⚡ المحرك التفاعلي مفعل بالفعل.');
            } else {
                // طلب تفعيل المحرك التفاعلي عبر الإعلانات
                const status = AdManager.getUserStatus();
                const info = status['interactive_engine'];
                if (info && info.isAvailable) {
                    AdManager.requestGoals(['interactive_engine'], function(success) {
                        if (success) {
                            StateManager.setInteractiveMode(true);
                            alert('⚡ تم تفعيل المحرك التفاعلي بنجاح!');
                        } else {
                            alert('❌ لم تكتمل مشاهدة الإعلانات لتفعيل المحرك التفاعلي.');
                        }
                    });
                } else {
                    alert(`⚠️ لقد استنفذت عدد مرات المحرك التفاعلي هذا الأسبوع (الحد الأقصى ${info?.limit || 4}).`);
                }
            }
            return;
        }

        // =============================================================
        // 2.7 أوامر العلامة المائية (Watermark)
        // =============================================================
        if (parsed.cleaned.includes('علامة مائية') || parsed.cleaned.includes('حذف العلامة')) {
            const status = AdManager.getUserStatus();
            const info = status['remove_watermark'];
            if (info && info.isAvailable) {
                AdManager.requestGoals(['remove_watermark'], function(success) {
                    if (success) {
                        StateManager.setWatermarkRemoved(true);
                        alert('🚫 تمت إزالة العلامة المائية لهذا الفيديو!');
                    } else {
                        alert('❌ لم تكتمل مشاهدة الإعلانات لإزالة العلامة المائية.');
                    }
                });
            } else {
                alert(`⚠️ لقد استنفذت عدد مرات إزالة العلامة المائية هذا الأسبوع (الحد الأقصى ${info?.limit || 6}).`);
            }
            return;
        }

        // =============================================================
        // 2.8 أوامر القوالب (Templates)
        // =============================================================
        if (parsed.cleaned.includes('قالب') || parsed.cleaned.includes('تحميل قالب')) {
            // البحث عن اسم قالب في النص
            const templateNames = ['سفر', 'دراما', 'أكشن', 'طبيعة', 'زفاف', 'ألعاب'];
            let foundTemplate = null;
            for (let name of templateNames) {
                if (parsed.cleaned.includes(name)) {
                    foundTemplate = name;
                    break;
                }
            }
            if (foundTemplate) {
                // محاكاة تطبيق القالب (سيتم ربطها مع TemplatesLoader)
                const templateMap = {
                    'سفر': 'travel',
                    'دراما': 'drama',
                    'أكشن': 'action',
                    'طبيعة': 'nature',
                    'زفاف': 'wedding',
                    'ألعاب': 'gaming'
                };
                const key = templateMap[foundTemplate];
                if (key && window.applyTemplate) {
                    window.applyTemplate(key);
                } else {
                    alert(`📁 سيتم تطبيق قالب "${foundTemplate}" (سيتم ربطه مع المحرك لاحقاً)`);
                }
            } else {
                alert('📁 يرجى تحديد اسم القالب (سفر، دراما، أكشن، طبيعة، زفاف، ألعاب)');
            }
            return;
        }

        // =============================================================
        // 2.9 أوامر فتح اللوحات (Panels)
        // =============================================================
        if (parsed.cleaned.includes('ظبط')) {
            PanelManager.openPanel('adjust');
            return;
        }
        if (parsed.cleaned.includes('نسبة العرض') || parsed.cleaned.includes('نسب')) {
            PanelManager.openPanel('ratio');
            return;
        }
        if (parsed.cleaned.includes('فلاتر') || parsed.cleaned.includes('فلتر')) {
            PanelManager.openPanel('filters');
            return;
        }
        if (parsed.cleaned.includes('خلفية') || parsed.cleaned.includes('الخلفية')) {
            PanelManager.openPanel('bg');
            return;
        }
        if (parsed.cleaned.includes('نص') || parsed.cleaned.includes('كتابة')) {
            PanelManager.openPanel('text');
            return;
        }
        if (parsed.cleaned.includes('صوت') || parsed.cleaned.includes('موسيقى')) {
            PanelManager.openPanel('audio');
            return;
        }

        // =============================================================
        // 2.10 أوامر التشغيل/الإيقاف
        // =============================================================
        if (parsed.cleaned.includes('تشغيل')) {
            StateManager.togglePlay();
            return;
        }
        if (parsed.cleaned.includes('إيقاف') || parsed.cleaned.includes('وقف')) {
            StateManager.updateState({ isPlaying: false });
            return;
        }

        // =============================================================
        // 2.11 إذا لم يتم التعرف على الأمر
        // =============================================================
        console.warn('⚠️ [AIReceiver] أمر غير معروف:', parsed.cleaned);
        return { error: 'أمر غير معروف', parsed: parsed };
    }

    // =============================================================
    // 3. الواجهة العامة (API)
    // =============================================================

    return {
        /**
         * استقبال أمر من المستخدم (نصي أو من زر)
         * @param {string} command - النص الخام
         * @returns {object} - نتيجة التنفيذ
         */
        receive: function(command) {
            if (!command || typeof command !== 'string') {
                return { error: 'الأمر فارغ أو غير صالح' };
            }

            console.log(`📥 [AIReceiver] استقبال أمر: "${command}"`);

            // 1. تحليل الأمر
            const parsed = parseCommand(command);
            if (parsed.error) {
                console.error('[AIReceiver] خطأ في التحليل:', parsed.error);
                return parsed;
            }

            // 2. تنفيذ الأمر
            const result = executeCommand(parsed);
            
            // 3. إرجاع النتيجة
            return {
                received: command,
                parsed: parsed,
                result: result || 'تم التنفيذ'
            };
        },

        /**
         * تحليل الأمر فقط (بدون تنفيذ) - للاختبار
         */
        parse: function(command) {
            return parseCommand(command);
        }
    };

})();

// جعل AIReceiver متاحاً على window
window.AIReceiver = AIReceiver;

console.log('✅ [miraco] ai_receiver.js (الموجه المركزي) تم تحميله بنجاح.');