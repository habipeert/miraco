// ================================================================
// miraco - engine/editing/timeline_editor.js
// الوظيفة: تحرير المقطع الزمني (تقسيم، تغيير سرعة، سلوموشن)
// ================================================================

const TimelineEditor = (function() {
    'use strict';

    // ===== إدارة المقاطع (Clips) =====
    let clips = [];
    let nextClipId = 1;
    let currentTimeline = [];

    /**
     * إضافة مقطع جديد
     */
    function addClip(source, startTime = 0, duration = 5, speed = 1.0) {
        const clip = {
            id: nextClipId++,
            source: source,
            startTime: startTime,
            duration: duration,
            speed: speed,
            originalDuration: duration / speed, // المدة الفعلية للمصدر
            isActive: true
        };
        clips.push(clip);
        rebuildTimeline();
        console.log(`✂️ [TimelineEditor] تم إضافة مقطع #${clip.id} (سرعة: ${speed}x)`);
        return clip.id;
    }

    /**
     * تقسيم مقطع عند وقت معين
     * @param {number} clipId - معرف المقطع
     * @param {number} splitTime - الوقت (بالثواني) داخل المقطع
     * @returns {Array} - المقطعين الجديدين
     */
    function splitClip(clipId, splitTime) {
        const clipIndex = clips.findIndex(c => c.id === clipId);
        if (clipIndex === -1) return null;

        const clip = clips[clipIndex];
        if (splitTime <= 0 || splitTime >= clip.duration) {
            console.warn('⚠️ [TimelineEditor] وقت التقسيم غير صحيح.');
            return null;
        }

        // حساب الوقت الفعلي في المصدر
        const sourceSplitTime = splitTime / clip.speed;

        // إنشاء المقطع الأول (من البداية إلى وقت التقسيم)
        const clipA = {
            id: nextClipId++,
            source: clip.source,
            startTime: clip.startTime,
            duration: splitTime,
            speed: clip.speed,
            originalDuration: sourceSplitTime,
            isActive: true
        };

        // إنشاء المقطع الثاني (من وقت التقسيم إلى النهاية)
        const clipB = {
            id: nextClipId++,
            source: clip.source,
            startTime: clip.startTime + sourceSplitTime,
            duration: clip.duration - splitTime,
            speed: clip.speed,
            originalDuration: (clip.duration - splitTime) / clip.speed,
            isActive: true
        };

        // استبدال المقطع القديم بالمقطعين الجديدين
        clips.splice(clipIndex, 1, clipA, clipB);
        rebuildTimeline();

        console.log(`✂️ [TimelineEditor] تم تقسيم المقطع #${clipId} إلى #${clipA.id} و #${clipB.id}`);
        return [clipA, clipB];
    }

    /**
     * تغيير سرعة المقطع (السلوموشن أو التسريع)
     */
    function setClipSpeed(clipId, newSpeed) {
        const clip = clips.find(c => c.id === clipId);
        if (!clip) return false;

        // تحديث المدة بناءً على السرعة الجديدة
        const oldDuration = clip.duration;
        clip.speed = Math.max(0.1, Math.min(10, newSpeed)); // سرعة من 0.1x إلى 10x
        clip.duration = clip.originalDuration * clip.speed;

        console.log(`⚡ [TimelineEditor] تغيير سرعة المقطع #${clipId} إلى ${clip.speed}x (المدة: ${clip.duration.toFixed(2)} ثانية)`);
        rebuildTimeline();
        return true;
    }

    /**
     * تطبيق تأثير السلوموشن التلقائي (تحديد منطقة معينة)
     * @param {number} clipId - معرف المقطع
     * @param {number} startPercent - بداية التأثير (0-100)
     * @param {number} endPercent - نهاية التأثير (0-100)
     * @param {number} slowFactor - عامل الإبطاء (0.1 - 0.9)
     */
    function applySlowMotion(clipId, startPercent, endPercent, slowFactor = 0.3) {
        const clip = clips.find(c => c.id === clipId);
        if (!clip) return false;

        // هذه محاكاة للسلوموشن: تقسيم المقطع إلى 3 أجزاء (عادي - بطيء - عادي)
        const duration = clip.duration;
        const startTime = (startPercent / 100) * duration;
        const endTime = (endPercent / 100) * duration;
        const midDuration = endTime - startTime;

        if (midDuration <= 0) return false;

        // 1. الجزء الأول (عادي)
        const part1 = {
            id: nextClipId++,
            source: clip.source,
            startTime: clip.startTime,
            duration: startTime,
            speed: clip.speed,
            originalDuration: startTime / clip.speed,
            isActive: true
        };

        // 2. الجزء الأوسط (بطيء - سلوموشن)
        const part2 = {
            id: nextClipId++,
            source: clip.source,
            startTime: clip.startTime + (startTime / clip.speed),
            duration: midDuration * slowFactor,
            speed: clip.speed / slowFactor, // السرعة تقل
            originalDuration: midDuration / clip.speed,
            isActive: true
        };

        // 3. الجزء الأخير (عادي)
        const part3 = {
            id: nextClipId++,
            source: clip.source,
            startTime: clip.startTime + (startTime / clip.speed) + (midDuration / clip.speed),
            duration: duration - endTime,
            speed: clip.speed,
            originalDuration: (duration - endTime) / clip.speed,
            isActive: true
        };

        // استبدال المقطع القديم بالأجزاء الثلاثة
        const index = clips.indexOf(clip);
        clips.splice(index, 1, part1, part2, part3);
        rebuildTimeline();

        console.log(`🐢 [TimelineEditor] تم تطبيق السلوموشن على المقطع #${clipId} (عامل: ${slowFactor}x)`);
        return [part1, part2, part3];
    }

    /**
     * إعادة بناء الجدول الزمني الكلي
     */
    function rebuildTimeline() {
        currentTimeline = [];
        let currentTime = 0;
        for (let clip of clips) {
            if (!clip.isActive) continue;
            // في الواقع، هنا سيتم حساب الإطارات بناءً على السرعة
            currentTimeline.push({
                ...clip,
                globalStart: currentTime,
                globalEnd: currentTime + clip.duration
            });
            currentTime += clip.duration;
        }
        console.log(`🔄 [TimelineEditor] تم إعادة بناء الجدول الزمني (${currentTimeline.length} مقطع)`);
    }

    /**
     * الحصول على الجدول الزمني الحالي
     */
    function getTimeline() {
        return [...currentTimeline];
    }

    /**
     * إزالة مقطع
     */
    function removeClip(clipId) {
        clips = clips.filter(c => c.id !== clipId);
        rebuildTimeline();
        console.log(`🗑️ [TimelineEditor] تم حذف المقطع #${clipId}`);
    }

    // ===== الواجهة العامة =====
    return {
        addClip: addClip,
        splitClip: splitClip,
        setClipSpeed: setClipSpeed,
        applySlowMotion: applySlowMotion,
        removeClip: removeClip,
        getTimeline: getTimeline,
        rebuildTimeline: rebuildTimeline
    };
})();

window.TimelineEditor = TimelineEditor;

console.log('✅ [miraco] timeline_editor.js تم تحميله.');