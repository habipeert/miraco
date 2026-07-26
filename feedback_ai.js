// ================================================================
// miraco - feedback_ai.js
// الوظيفة: تحليل النصوص وتصنيفها وإعطاء رد تلقائي
// ================================================================

const FeedbackAI = (function() {
    'use strict';

    const KEYWORDS = {
        technical: {
            words: ['خطأ', 'مشكلة', 'لا يعمل', 'تعطل', 'توقف', 'شاشة سوداء', 'تجميد', 'بطء', 'تأخر', 'تطبيق', 'واجهة'],
            response: 'نأسف للإزعاج. سيتم فحص المشكلة التقنية التي ذكرتها وإصلاحها في أقرب وقت. يرجى تحديث التطبيق والمحاولة مرة أخرى.'
        },
        bug: {
            words: ['خلل', 'bug', 'غلطة', 'خطأ برمجي', 'تظهر', 'تختفي', 'رسالة خطأ', 'تعطل مفاجئ'],
            response: 'شكراً لك على الإبلاغ عن هذا الخلل. سنقوم بدراسته وإصدار تحديث لحله قريباً.'
        },
        feature: {
            words: ['اقتراح', 'ميزة', 'إضافة', 'تحسين', 'أتمنى', 'أفضل', 'يمكن إضافة', 'لو أضفت', 'مفيد'],
            response: 'شكراً لك على اقتراحك القيم. سندرسه مع فريق التطوير وسنعمل على إضافته في الإصدارات القادمة إن أمكن.'
        },
        account: {
            words: ['حساب', 'تسجيل', 'دخول', 'كلمة مرور', 'نسيت', 'تسجيل الدخول', 'تسجيل خروج', 'بريد إلكتروني'],
            response: 'سيتم التواصل معك عبر البريد الإلكتروني لحل مشكلة الحساب. يرجى التأكد من إدخال بريدك الإلكتروني بشكل صحيح.'
        },
        general: {
            words: ['استفسار', 'سؤال', 'كيف', 'لماذا', 'متى', 'هل', 'أين', 'ما هو', 'أحتاج مساعدة'],
            response: 'شكراً لتواصلك معنا. سيتم الرد على استفسارك في أقرب وقت من قبل فريق الدعم.'
        }
    };

    function analyze(text) {
        if (!text || typeof text !== 'string') {
            return {
                category: 'general',
                response: 'لم يتم التعرف على النص. يرجى كتابة رسالة واضحة.',
                confidence: 0
            };
        }

        const lowerText = text.toLowerCase();
        let bestCategory = 'general';
        let bestScore = 0;
        let bestResponse = KEYWORDS.general.response;

        for (const [category, data] of Object.entries(KEYWORDS)) {
            let score = 0;
            for (const word of data.words) {
                if (lowerText.includes(word)) {
                    score++;
                }
            }
            const firstWords = lowerText.split(' ').slice(0, 5).join(' ');
            for (const word of data.words) {
                if (firstWords.includes(word)) {
                    score += 2;
                }
            }
            if (score > bestScore) {
                bestScore = score;
                bestCategory = category;
                bestResponse = data.response;
            }
        }

        if (bestScore < 2) {
            bestCategory = 'general';
            bestResponse = KEYWORDS.general.response;
        }

        const categoryNames = {
            technical: 'مشكلة تقنية',
            bug: 'خلل برمجي (Bug)',
            feature: 'اقتراح ميزة',
            account: 'مشكلة في الحساب',
            general: 'استفسار عام'
        };

        return {
            category: categoryNames[bestCategory] || 'عام',
            response: bestResponse,
            confidence: Math.min(bestScore / 5, 1)
        };
    }

    function generateAutoReply(analysisResult, userName) {
        const greeting = userName ? 'مرحباً ' + userName + '، ' : 'مرحباً، ';
        return greeting + analysisResult.response;
    }

    return {
        analyze: analyze,
        generateAutoReply: generateAutoReply
    };
})();

window.FeedbackAI = FeedbackAI;

console.log('✅ [miraco] feedback_ai.js تم تحميله.');