// ================================================================
// miraco - assistant_vision_ai.js
// الوظيفة: تحليل بصري للإطار الحالي وتوليد نصائح تعليمية للمستخدم
// (لا يغير الإعدادات بنفسه، بل يوجه المستخدم)
// ================================================================

const AssistantVisionAI = (function() {
    'use strict';

    /**
     * تحليل الإطار واستخراج الإحصائيات البصرية
     * @param {ImageData} imageData - بيانات الإطار الحالي
     * @returns {Object} - إحصائيات وتحليل
     */
    function analyze(imageData) {
        const data = imageData.data;
        const width = imageData.width;
        const height = imageData.height;
        const totalPixels = width * height;

        let sumR = 0, sumG = 0, sumB = 0;
        let minR = 255, maxR = 0;
        let minG = 255, maxG = 0;
        let minB = 255, maxB = 0;

        // حساب المتوسط والمدى
        for (let i = 0; i < data.length; i += 4) {
            const r = data[i], g = data[i + 1], b = data[i + 2];
            sumR += r; sumG += g; sumB += b;
            if (r < minR) minR = r; if (r > maxR) maxR = r;
            if (g < minG) minG = g; if (g > maxG) maxG = g;
            if (b < minB) minB = b; if (b > maxB) maxB = b;
        }

        const avgR = sumR / totalPixels;
        const avgG = sumG / totalPixels;
        const avgB = sumB / totalPixels;
        const avgLuminance = (avgR + avgG + avgB) / 3;

        // حساب التباين التقريبي
        const contrast = (maxR + maxG + maxB - minR - minG - minB) / 3;

        // تحليل الحدة (تقدير تقريبي عبر تدرج الحواف)
        let edgeSum = 0;
        for (let y = 1; y < height - 1; y++) {
            for (let x = 1; x < width - 1; x++) {
                const idx = (y * width + x) * 4;
                const idxTop = ((y - 1) * width + x) * 4;
                const idxBottom = ((y + 1) * width + x) * 4;
                const idxLeft = (y * width + (x - 1)) * 4;
                const idxRight = (y * width + (x + 1)) * 4;
                const gradX = data[idxRight] - data[idxLeft];
                const gradY = data[idxBottom] - data[idxTop];
                edgeSum += Math.sqrt(gradX * gradX + gradY * gradY);
            }
        }
        const avgEdge = edgeSum / (width * height);

        // ===== توليد النصائح بناءً على الإحصائيات =====
        const advice = [];

        // نصائح الإضاءة
        if (avgLuminance < 60) {
            advice.push('🌙 اللقطة معتمة جداً. جرب رفع قيمة "السطوع" أو فتح "الظلال" لإظهار التفاصيل المخفية.');
        } else if (avgLuminance > 200) {
            advice.push('☀️ اللقطة مضيئة جداً. قلل من "السطوع" أو اخفض "اللحظات البارزة" لتجنب فقدان التفاصيل.');
        } else if (avgLuminance >= 60 && avgLuminance <= 130) {
            advice.push('💡 الإضاءة جيدة ومتوازنة. يمكنك تحسينها بإضافة لمسة من "درجة الحرارة" الدافئة لإضفاء دفء.');
        }

        // نصائح التباين
        if (contrast < 80) {
            advice.push('📊 التباين منخفض، الصورة تبدو مسطحة. ارفع "التباين" أو "الوضوح" لإضافة عمق للمشهد.');
        } else if (contrast > 200) {
            advice.push('⚡ التباين مرتفع جداً. قلل من "التباين" قليلاً لتجنب فقدان التفاصيل في المناطق شديدة الإضاءة والظلمة.');
        } else {
            advice.push('🎯 التباين متوازن. يمكنك إضافة "تضليل الصورة" (Vignette) لتوجيه الأنظار إلى مركز المشهد.');
        }

        // نصائح الحدة
        if (avgEdge < 15) {
            advice.push('🔍 الصورة غير حادة. ارفع "الحدة" (Sharpness) لجعل الحواف أكثر وضوحاً.');
        } else if (avgEdge > 40) {
            advice.push('📌 الصورة حادة جداً. خفف من "الحدة" قليلاً لتجنب ظهور هالات بيضاء حول التفاصيل.');
        } else {
            advice.push('✨ الحدة طبيعية. يمكنك إضافة لمسة من "المُحبب" (Grain) لإضفاء طابع سينمائي.');
        }

        // نصائح الألوان
        if (avgR > avgB + 20 && avgG > avgB + 10) {
            advice.push('🌅 الألوان دافئة جداً. قلل من "درجة الحرارة" قليلاً (إلى الجانب البارد) لموازنة المشهد.');
        } else if (avgB > avgR + 20) {
            advice.push('❄️ الألوان باردة جداً. ارفع "درجة الحرارة" (إلى الجانب الدافئ) لإضفاء إحساس بالدفء.');
        }

        // نصائح إضافية حسب نوع المشهد (تقدير تقريبي)
        if (avgLuminance < 100 && contrast > 120) {
            advice.push('🌃 يبدو أنك في مشهد ليلي أو داكن. حاول رفع "الظلال" و "الألوان الغامقة" لإظهار التفاصيل.');
        }

        // نصائح عامة للإبداع
        advice.push('💡 نصيحة إبداعية: يمكنك تجربة تأثير "ضباب الحركة" إذا كان هناك حركة سريعة في المشهد لجعلها أكثر سلاسة.');
        advice.push('🎬 اقتراح سينمائي: إضافة فلتر "سينمائي" مع "تضليل الصورة" يعطي إحساساً احترافياً فورياً.');

        return {
            statistics: {
                averageLuminance: Math.round(avgLuminance),
                contrast: Math.round(contrast),
                sharpness: Math.round(avgEdge * 2),
                colorTemperature: avgR > avgB ? 'دافئ' : 'بارد',
                red: Math.round(avgR),
                green: Math.round(avgG),
                blue: Math.round(avgB)
            },
            advice: advice.slice(0, 5) // نرجع أفضل 5 نصائح فقط لتجنب الإرباك
        };
    }

    // ===== الواجهة العامة =====
    return {
        analyze: analyze
    };
})();

window.AssistantVisionAI = AssistantVisionAI;

console.log('✅ [miraco] assistant_vision_ai.js تم تحميله.');