// ================================================================
// miraco - core: text_enhancer.js
// الوظيفة: تحسين الأوامر النصية (تصحيح إملائي بسيط، توحيد الصياغة)
// المعالجة: محلية 100% (بدون أي AI خارجي أو APIs)
// المبدأ: لا نضيف معلومات جديدة، ولا نغير المعنى الأصلي
// ================================================================

const TextEnhancer = (function() {
    'use strict';

    // =============================================================
    // 1. قاموس التصحيح الإملائي (أخطاء الكتابة الشائعة)
    // =============================================================
    const SPELLING_CORRECTIONS = {
        // أخطاء الأحرف والكلمات
        'السياره': 'السيارة',
        'سياره': 'سيارة',
        'الطائره': 'الطائرة',
        'طائره': 'طائرة',
        'السفينه': 'السفينة',
        'سفينه': 'سفينة',
        'الشخص': 'شخص',
        'الاشخاص': 'أشخاص',
        'اليسار': 'يسار',
        'اليمين': 'يمين',
        'الخلف': 'خلف',
        'الامام': 'أمام',
        'تحريك': 'حرك',
        'تثبيت': 'ثبت',
        'ازاله': 'أزل',
        'اضافه': 'أضف',
        'تعديل': 'عدل',
        'تصدير': 'صدّر',
        'تحميل': 'حمّل',
        // تصحيح الأرقام المكتوبة حروفاً
        'واحد': '1',
        'اثنان': '2',
        'ثلاثة': '3',
        'اربعة': '4',
        'خمسة': '5',
        'ستة': '6',
        'سبعة': '7',
        'ثمانية': '8',
        'تسعة': '9',
        'عشرة': '10',
        // أخطاء الجودة
        'كيه': 'K',
        'بي': 'p',
        // أخطاء شائعة في الأدوات
        'فلاتر': 'فلتر',
        'خلفيه': 'خلفية',
        'نص': 'نص',
        'صوت': 'صوت',
        'ظبط': 'ضبط',
    };

    // =============================================================
    // 2. قاموس توحيد الأفعال (لجعل التحليل أسهل)
    // =============================================================
    const ACTION_MAP = {
        'حرك': 'تحريك',
        'حرّك': 'تحريك',
        'انقل': 'تحريك',
        'غير': 'تعديل',
        'عدل': 'تعديل',
        'غيّر': 'تعديل',
        'ثبت': 'تثبيت',
        'جمّد': 'تثبيت',
        'وقف': 'تثبيت',
        'أزل': 'إزالة',
        'احذف': 'إزالة',
        'امسح': 'إزالة',
        'ضف': 'إضافة',
        'ضع': 'إضافة',
        'أضف': 'إضافة',
        'صدّر': 'تصدير',
        'حمّل': 'تحميل',
        'رفع': 'تحميل',
    };

    // =============================================================
    // 3. كلمات مفتاحية للاستخراج
    // =============================================================
    const QUALITY_KEYWORDS = ['720p', '1080p', '4K', '8K', '12K'];
    const ELEMENT_KEYWORDS = ['شخص', 'سيارة', 'طائرة', 'سفينة', 'مبنى', 'شجرة', 'قطة', 'كلب'];
    const DIRECTION_KEYWORDS = ['يسار', 'يمين', 'أعلى', 'أسفل', 'للأمام', 'للخلف', 'يميناً', 'يساراً'];

    // =============================================================
    // 4. دوال مساعدة داخلية
    // =============================================================

    /**
     * تنظيف النص من الأحرف الزائدة والمسافات المتعددة
     */
    function cleanText(text) {
        if (typeof text !== 'string') return '';
        return text
            .replace(/\s+/g, ' ')           // مسافات متعددة -> مسافة واحدة
            .replace(/[^\w\s#:]/g, '')       // إزالة الرموز الخاصة (عدا # و :)
            .replace(/[\u064B-\u0652]/g, '') // إزالة التشكيل (الحركات)
            .trim();
    }

    /**
     * تصحيح الكلمات الفردية باستخدام القاموس
     */
    function correctWord(word) {
        // تجاهل الأرقام
        if (!isNaN(word)) return word;
        // البحث في قاموس التصحيح
        return SPELLING_CORRECTIONS[word] || word;
    }

    /**
     * توحيد الأفعال (تطبيق الـ Action Map)
     */
    function normalizeAction(word) {
        return ACTION_MAP[word] || word;
    }

    /**
     * استخراج الرقم الأول من النص
     */
    function extractNumber(text) {
        const match = text.match(/\b(\d+)\b/);
        return match ? parseInt(match[1]) : null;
    }

    /**
     * استخراج الكلمة المفتاحية (جودة، عنصر، اتجاه) من النص
     */
    function extractKeyword(text, keywordList) {
        for (let word of keywordList) {
            if (text.includes(word)) {
                return word;
            }
        }
        // محاولة البحث بالكلمات المنفصلة
        const words = text.split(' ');
        for (let w of words) {
            for (let keyword of keywordList) {
                if (w === keyword) {
                    return keyword;
                }
            }
        }
        return null;
    }

    // =============================================================
    // 5. الواجهة العامة (API)
    // =============================================================

    return {
        /**
         * تحسين النص (الوظيفة الأساسية)
         * @param {string} rawText - الأمر الخام من المستخدم
         * @returns {object} - الكائن المحسن مع جميع المعلومات المستخرجة
         */
        enhance: function(rawText) {
            // التحقق من صحة المدخلات
            if (!rawText || typeof rawText !== 'string') {
                return {
                    error: 'النص فارغ أو غير صالح',
                    original: rawText || '',
                    cleaned: '',
                    enhanced: '',
                    action: null,
                    target: null,
                    number: null,
                    quality: null,
                    element: null,
                    direction: null,
                    value: null
                };
            }

            // 1. تنظيف النص
            let cleaned = cleanText(rawText);
            if (!cleaned) {
                return {
                    error: 'النص فارغ بعد التنظيف',
                    original: rawText,
                    cleaned: '',
                    enhanced: '',
                    action: null,
                    target: null,
                    number: null,
                    quality: null,
                    element: null,
                    direction: null,
                    value: null
                };
            }

            // 2. تقسيم إلى كلمات
            let words = cleaned.split(' ');

            // 3. تصحيح كل كلمة
            let correctedWords = words.map(correctWord);

            // 4. توحيد الأفعال
            let normalizedWords = correctedWords.map(normalizeAction);

            // 5. إعادة بناء النص المحسن (مع الاحتفاظ بترتيب الكلمات)
            let enhanced = normalizedWords.join(' ');

            // 6. استخراج المعلومات (دون تغيير المعنى)
            let action = null;
            // البحث عن فعل في الكلمات الطبيعية (أول كلمة غالباً هي الفعل)
            const possibleActions = ['تحريك', 'تثبيت', 'إزالة', 'إضافة', 'تعديل', 'تصدير', 'تحميل'];
            for (let w of normalizedWords) {
                if (possibleActions.includes(w)) {
                    action = w;
                    break;
                }
            }

            // إذا لم يتم العثور على فعل، نحاول استنتاجها من النص الأصلي
            if (!action) {
                const rawLower = rawText.toLowerCase();
                if (rawLower.includes('حرك') || rawLower.includes('انقل')) action = 'تحريك';
                else if (rawLower.includes('ثبت') || rawLower.includes('جمّد')) action = 'تثبيت';
                else if (rawLower.includes('أزل') || rawLower.includes('احذف')) action = 'إزالة';
                else if (rawLower.includes('أضف') || rawLower.includes('ضع')) action = 'إضافة';
                else if (rawLower.includes('عدل') || rawLower.includes('غيّر')) action = 'تعديل';
                else if (rawLower.includes('صدّر') || rawLower.includes('تصدير')) action = 'تصدير';
                else if (rawLower.includes('حمّل') || rawLower.includes('رفع')) action = 'تحميل';
            }

            // 7. استخراج الأرقام
            let number = extractNumber(enhanced);
            if (number === null) {
                number = extractNumber(rawText);
            }

            // 8. استخراج الجودة
            let quality = extractKeyword(enhanced, QUALITY_KEYWORDS);
            if (!quality) {
                quality = extractKeyword(rawText, QUALITY_KEYWORDS);
            }

            // 9. استخراج العنصر
            let element = extractKeyword(enhanced, ELEMENT_KEYWORDS);
            if (!element) {
                element = extractKeyword(rawText, ELEMENT_KEYWORDS);
            }

            // 10. استخراج الاتجاه
            let direction = extractKeyword(enhanced, DIRECTION_KEYWORDS);
            if (!direction) {
                direction = extractKeyword(rawText, DIRECTION_KEYWORDS);
            }

            // 11. استخراج القيمة الرقمية (للتعديلات مثل "السطوع 50")
            let value = null;
            const valueMatch = enhanced.match(/(\d+)\s*(%|pixel|px)?/);
            if (valueMatch) {
                value = parseInt(valueMatch[1]);
            }
            if (value === null) {
                const rawMatch = rawText.match(/(\d+)\s*(%|pixel|px)?/);
                if (rawMatch) {
                    value = parseInt(rawMatch[1]);
                }
            }

            // 12. إعادة الكائن المحسن
            const result = {
                original: rawText,
                cleaned: cleaned,
                enhanced: enhanced,
                action: action,
                target: null,      // يمكن استخراج الهدف لاحقاً إذا أردت (مثل "السيارة" في "حرك السيارة")
                number: number,
                quality: quality,
                element: element,
                direction: direction,
                value: value,
                // بيانات إضافية للتحليل العميق
                rawWords: words,
                correctedWords: correctedWords,
                normalizedWords: normalizedWords
            };

            // محاولة استخراج الهدف (الثاني بعد الفعل)
            if (normalizedWords.length > 1 && action) {
                const actionIndex = normalizedWords.indexOf(action);
                if (actionIndex !== -1 && actionIndex + 1 < normalizedWords.length) {
                    const possibleTarget = normalizedWords[actionIndex + 1];
                    // إذا كان الكلمة التالية ليست رقماً أو كلمة مفتاحية معروفة، نعتبرها هدفاً
                    if (!ELEMENT_KEYWORDS.includes(possibleTarget) && 
                        !DIRECTION_KEYWORDS.includes(possibleTarget) &&
                        !QUALITY_KEYWORDS.includes(possibleTarget) &&
                        isNaN(possibleTarget)) {
                        result.target = possibleTarget;
                    }
                }
            }

            // إذا لم يتم العثور على هدف، نستخدم العنصر كهدف
            if (!result.target && result.element) {
                result.target = result.element;
            }

            console.log('📝 [TextEnhancer] النص المحسن:', result);
            return result;
        },

        /**
         * تصحيح النص فقط (دون استخراج المعلومات)
         */
        correct: function(rawText) {
            if (!rawText || typeof rawText !== 'string') return '';
            const cleaned = cleanText(rawText);
            const words = cleaned.split(' ').map(correctWord);
            return words.join(' ');
        },

        /**
         * توحيد الفعل فقط (دون باقي التحسينات)
         */
        normalize: function(rawText) {
            if (!rawText || typeof rawText !== 'string') return '';
            const cleaned = cleanText(rawText);
            const words = cleaned.split(' ').map(normalizeAction);
            return words.join(' ');
        }
    };

})();

// جعل TextEnhancer متاحاً على window
window.TextEnhancer = TextEnhancer;

console.log('✅ [miraco] text_enhancer.js (محسن النصوص المحلي) تم تحميله بنجاح.');