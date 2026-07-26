// ================================================================
// miraco - engine/precompute/Frame_Calculator.js
// الوظيفة: حساب عدد الإطارات (Frames) في المشروع بناءً على المدخلات
// يدعم: فيديوهات، صور، دمج عدة مصادر، حساب المدة الكلية
// ================================================================

const FrameCalculator = (function() {
    'use strict';

    // ===== الإعدادات الافتراضية =====
    const DEFAULT_FPS = 30; // 30 إطار في الثانية (افتراضي، يمكن تغييره)

    // ===== 1. حساب إطارات فيديو =====
    // تُستخدم لاستخراج عدد الإطارات من ملف فيديو (معرفة المدة)
    function calculateVideoFrames(videoFile, fps = DEFAULT_FPS) {
        return new Promise((resolve, reject) => {
            if (!videoFile) {
                reject('ملف الفيديو غير موجود.');
                return;
            }

            // إنشاء عنصر فيديو مؤقت لقراءة المدة
            const video = document.createElement('video');
            const url = URL.createObjectURL(videoFile);
            video.src = url;

            video.onloadedmetadata = function() {
                const duration = video.duration; // المدة بالثواني
                const totalFrames = Math.round(duration * fps);
                console.log(`🎬 [FrameCalculator] فيديو: ${videoFile.name}, المدة: ${duration.toFixed(2)} ثانية, الإطارات: ${totalFrames} (FPS: ${fps})`);
                
                // تنظيف الذاكرة
                URL.revokeObjectURL(url);
                video.remove();
                
                resolve({
                    type: 'video',
                    name: videoFile.name,
                    duration: duration,
                    fps: fps,
                    totalFrames: totalFrames
                });
            };

            video.onerror = function() {
                reject('فشل تحميل الفيديو أو قراءة مدته.');
                URL.revokeObjectURL(url);
                video.remove();
            };

            // إذا لم يتم تحميل البيانات خلال 5 ثوانٍ، نعتبره فشلاً
            setTimeout(() => {
                if (!video.duration) {
                    reject('انتهت مهلة تحميل الفيديو.');
                    URL.revokeObjectURL(url);
                    video.remove();
                }
            }, 5000);
        });
    }

    // ===== 2. حساب إطارات صورة =====
    // الصورة الثابتة لها مدة محددة (مثلاً: 2 ثانية) ثم تتحول إلى إطارات
    function calculateImageFrames(imageFile, durationInSeconds = 2, fps = DEFAULT_FPS) {
        if (!imageFile) {
            console.warn('⚠️ [FrameCalculator] ملف الصورة غير موجود.');
            return null;
        }

        const totalFrames = Math.round(durationInSeconds * fps);
        console.log(`🖼️ [FrameCalculator] صورة: ${imageFile.name}, المدة: ${durationInSeconds} ثانية, الإطارات: ${totalFrames} (FPS: ${fps})`);

        return {
            type: 'image',
            name: imageFile.name,
            duration: durationInSeconds,
            fps: fps,
            totalFrames: totalFrames
        };
    }

    // ===== 3. بناء الجدول الزمني (دمج مصادر متعددة) =====
    // يأخذ قائمة من المصادر (فيديوهات، صور) ويرتبها في تسلسل زمني واحد
    function buildTimeline(sources, fps = DEFAULT_FPS) {
        if (!Array.isArray(sources) || sources.length === 0) {
            console.warn('⚠️ [FrameCalculator] لا توجد مصادر لبناء الجدول الزمني.');
            return {
                totalFrames: 0,
                totalDuration: 0,
                items: [],
                fps: fps
            };
        }

        let totalDuration = 0;
        let totalFrames = 0;
        const timelineItems = [];

        sources.forEach((source, index) => {
            let item = null;

            // إذا كان المصدر فيديو (يحتوي على ملف فيديو)
            if (source.type === 'video' && source.file) {
                // هنا يجب أن يكون لدينا البيانات محسوبة مسبقاً (نفترض أننا نحسبها قبل الدمج)
                // أو نستخدم دالة calculateVideoFrames داخل Promise
                // لكن للتبسيط، نفترض أن المصدر يحتوي على `totalFrames` و `duration`
                item = {
                    id: index + 1,
                    type: 'video',
                    name: source.name || `فيديو ${index + 1}`,
                    startTime: totalDuration,
                    duration: source.duration || 2,
                    totalFrames: source.totalFrames || Math.round((source.duration || 2) * fps),
                    file: source.file
                };
            } 
            // إذا كان المصدر صورة
            else if (source.type === 'image' && source.file) {
                const duration = source.duration || 2; // مدة الصورة الافتراضية 2 ثانية
                const frames = Math.round(duration * fps);
                item = {
                    id: index + 1,
                    type: 'image',
                    name: source.name || `صورة ${index + 1}`,
                    startTime: totalDuration,
                    duration: duration,
                    totalFrames: frames,
                    file: source.file
                };
            } 
            // بيانات مباشرة (إذا تم حسابها مسبقاً)
            else if (source.totalFrames && source.duration) {
                item = {
                    id: index + 1,
                    type: source.type || 'unknown',
                    name: source.name || `مصدر ${index + 1}`,
                    startTime: totalDuration,
                    duration: source.duration,
                    totalFrames: source.totalFrames,
                    file: source.file || null
                };
            } else {
                console.warn(`⚠️ [FrameCalculator] مصدر غير معروف أو غير مكتمل في الفهرس ${index}`);
                return;
            }

            timelineItems.push(item);
            totalDuration += item.duration;
            totalFrames += item.totalFrames;
        });

        console.log(`📊 [FrameCalculator] الجدول الزمني النهائي: ${timelineItems.length} مصدر, ${totalFrames} إطار, ${totalDuration.toFixed(2)} ثانية`);

        return {
            totalFrames: totalFrames,
            totalDuration: totalDuration,
            fps: fps,
            items: timelineItems
        };
    }

    // ===== 4. حساب إطارات المشروع الكامل (مع الجودات) =====
    // يُستخدم لتحديد عدد الإطارات التي ستعالج عند التصدير بجودة معينة
    function calculateProjectFrames(projectData, targetQuality = '1080p') {
        // الـ Upscaling لا يغير عدد الإطارات، بل يغير أبعاد البكسل.
        // لكننا نحتاج إلى معرفة عدد الإطارات لتقسيم العمل على PrecomputeManager.
        const fps = projectData.fps || DEFAULT_FPS;
        let totalFrames = 0;

        if (projectData.timeline) {
            totalFrames = projectData.timeline.totalFrames;
        } else if (projectData.videoFile) {
            // إذا كان مشروعاً بسيطاً (فيديو واحد)
            // نستخدم دالة حساب الفيديو (لكنها تحتاج إلى Promise، لذا نتعامل معها بشكل متزامن هنا)
            // في الواقع سنستخدم calculateVideoFrames بشكل غير متزامن.
            console.warn('⚠️ [FrameCalculator] مشروع بدون جدول زمني، استخدم calculateVideoFrames أو buildTimeline أولاً.');
            return 0;
        }

        console.log(`📐 [FrameCalculator] إجمالي الإطارات للمشروع (جودة ${targetQuality}): ${totalFrames} إطار`);
        return totalFrames;
    }

    // ===== 5. معالج مركزي لتحديد إطارات المدخلات (للملفات المرفوعة) =====
    // هذا هو الملف الرئيسي الذي ستستدعيه من `editor_loader.js` أو `creator_loader.js` عند رفع الملفات
    async function processInputs(inputs, fps = DEFAULT_FPS) {
        // inputs: قائمة من { type: 'video' | 'image', file: File, duration?: number }
        if (!inputs || inputs.length === 0) {
            return { error: 'لا توجد مدخلات لمعالجتها.' };
        }

        const processedItems = [];

        for (let input of inputs) {
            if (input.type === 'video') {
                try {
                    const result = await calculateVideoFrames(input.file, fps);
                    processedItems.push({
                        ...result,
                        originalDuration: input.duration || result.duration
                    });
                } catch (err) {
                    console.error(`❌ [FrameCalculator] فشل معالجة الفيديو: ${input.file.name}`, err);
                    processedItems.push({
                        type: 'video',
                        name: input.file.name,
                        error: err,
                        totalFrames: 0,
                        duration: 0
                    });
                }
            } else if (input.type === 'image') {
                const duration = input.duration || 2; // مدة الصورة الافتراضية
                const result = calculateImageFrames(input.file, duration, fps);
                if (result) {
                    processedItems.push(result);
                }
            } else {
                console.warn(`⚠️ [FrameCalculator] نوع غير معروف: ${input.type}`);
            }
        }

        // بناء الجدول الزمني من العناصر المعالجة
        const timeline = buildTimeline(processedItems, fps);
        
        return {
            items: processedItems,
            timeline: timeline,
            totalFrames: timeline.totalFrames,
            totalDuration: timeline.totalDuration,
            fps: fps
        };
    }

    // ===== الواجهة العامة =====
    return {
        // دوال أساسية
        calculateVideoFrames: calculateVideoFrames,
        calculateImageFrames: calculateImageFrames,
        buildTimeline: buildTimeline,
        calculateProjectFrames: calculateProjectFrames,
        processInputs: processInputs,

        // الحصول على الـ FPS الافتراضي
        getDefaultFps: function() {
            return DEFAULT_FPS;
        },

        // تغيير الـ FPS (إذا احتاج المستخدم)
        setDefaultFps: function(newFps) {
            if (newFps >= 15 && newFps <= 120) {
                console.log(`🔄 [FrameCalculator] تغيير FPS إلى: ${newFps}`);
                // لا يمكن تغيير الثابت مباشرة، لكن يمكن تحديثه في كائن داخلي إذا أردنا
                // لكننا نفضل إرجاع القيمة الجديدة للاستخدام.
                return newFps;
            }
            console.warn(`⚠️ [FrameCalculator] FPS غير صالح: ${newFps}. استخدم قيمة بين 15 و 120.`);
            return DEFAULT_FPS;
        }
    };
})();

// جعل FrameCalculator متاحاً على window
window.FrameCalculator = FrameCalculator;

console.log('✅ [miraco] Frame_Calculator.js (حاسب الإطارات) تم تحميله.');