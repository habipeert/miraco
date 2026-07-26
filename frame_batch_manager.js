// ================================================================
// miraco - Frame_Batch_Manager.js
// الوظيفة: تطبيق نظام موازن تردد الإطارات (Temporal Time-Slicing)
// يقسم الفيديو إلى دفعات (Batches) بناءً على قدرة الجهاز (30/60/90/120 FPS)
// لضمان عمل الأجهزة الضعيفة على فيديوهات 120 إطاراً دون تجاوز سعة الذاكرة
// ================================================================

const FrameBatchManager = (function() {
    'use strict';

    // ===== 1. كشف قدرات الجهاز الحقيقي (أو المحاكاة) =====
    function detectDeviceCapability() {
        // محاولة قراءة تردد الشاشة الفعلي (أقصى إطارات يمكن عرضها)
        let screenFps = 60; // القيمة الافتراضية الآمنة

        try {
            // استخدام API شاشة المتصفح (إن وجد)
            if (window.screen && window.screen.refreshRate) {
                screenFps = window.screen.refreshRate;
            } else if (window.matchMedia) {
                // اختبار عبر matchMedia لاكتشاف التردد (طريقة غير مباشرة)
                const media = window.matchMedia('(resolution: 120dpi)');
                if (media.matches) screenFps = 120;
                // نترك القيمة الافتراضية 60 كحل آمن
            }
        } catch (e) {
            console.warn('⚠️ [FrameBatchManager] تعذر كشف تردد الشاشة، استخدام القيمة الافتراضية 60.');
        }

        // تقريب التردد إلى القيم المدعومة في نظامنا: 30, 60, 90, 120
        if (screenFps >= 120) return 120;
        if (screenFps >= 90) return 90;
        if (screenFps >= 60) return 60;
        return 30;
    }

    // ===== 2. حساب دفعات التقطيع الزمني بناءً على تردد الجهاز =====
    function calculateBatches(totalFrames, deviceFps) {
        if (totalFrames <= 0) return [];

        let batches = [];
        const targetFps = 120; // المستهدف النهائي

        // تطبيق منطق التقسيم وفقاً للجدول الزمني المحدد في الهندسة المعمارية
        if (deviceFps === 30) {
            // جهاز 30 إطار: 4 دفعات متساوية (30 إطار لكل دفعة)
            const batchSize = 30;
            for (let i = 0; i < totalFrames; i += batchSize) {
                const end = Math.min(i + batchSize, totalFrames);
                batches.push({ start: i, end: end, count: end - i, label: `دفعة ${Math.floor(i/batchSize) + 1}/4` });
            }
        } else if (deviceFps === 60) {
            // جهاز 60 إطار: دفعتان متساويتان (60 إطار لكل دفعة)
            const batchSize = 60;
            for (let i = 0; i < totalFrames; i += batchSize) {
                const end = Math.min(i + batchSize, totalFrames);
                batches.push({ start: i, end: end, count: end - i, label: `دفعة ${Math.floor(i/batchSize) + 1}/2` });
            }
        } else if (deviceFps === 90) {
            // جهاز 90 إطار: دفعة 90 إطار + دفعة 30 إطار
            const firstBatch = Math.min(90, totalFrames);
            batches.push({ start: 0, end: firstBatch, count: firstBatch, label: 'دفعة 1/2 (90)' });
            if (totalFrames > 90) {
                batches.push({ start: 90, end: totalFrames, count: totalFrames - 90, label: 'دفعة 2/2 (30)' });
            }
        } else { // 120 FPS أو أعلى
            // جهاز 120 إطار: دفعة واحدة (كل الإطارات)
            batches.push({ start: 0, end: totalFrames, count: totalFrames, label: 'دفعة واحدة (120)' });
        }

        return batches;
    }

    // ===== 3. حساب الوقت التقديري للمعالجة بناءً على التردد وعدد الإطارات =====
    function getEstimatedProcessingTime(deviceFps, totalFrames) {
        // بناءً على الجدول الزمني المحدد: 30fps = 45 ثانية، 60fps = 35-40 ثانية، 90fps = 30 ثانية، 120fps = 10-15 ثانية
        const baseTimeMap = {
            30: 45,   // 45 ثانية لـ 120 إطاراً (أي ~0.375 ثانية لكل إطار)
            60: 37.5, // متوسط 35-40
            90: 30,   // 30 ثانية
            120: 12.5 // متوسط 10-15
        };

        const baseTimePerFrame = baseTimeMap[deviceFps] / 120;
        return totalFrames * baseTimePerFrame;
    }

    // ===== 4. تنفيذ معالجة الدفعات بالتسلسل (لمنع تجاوز الذاكرة) =====
    function processBatchesSequentially(totalFrames, deviceFps, processFrameCallback, onBatchComplete) {
        return new Promise((resolve, reject) => {
            const batches = calculateBatches(totalFrames, deviceFps);
            if (batches.length === 0) {
                resolve({ status: 'empty', batches: [] });
                return;
            }

            let currentBatchIndex = 0;
            let processedFrames = 0;
            const totalBatches = batches.length;
            const startTime = performance.now();

            function processNextBatch() {
                if (currentBatchIndex >= totalBatches) {
                    // اكتملت جميع الدفعات
                    const totalTime = (performance.now() - startTime) / 1000;
                    resolve({
                        status: 'completed',
                        batches: batches,
                        totalFrames: totalFrames,
                        totalTime: totalTime,
                        deviceFps: deviceFps
                    });
                    return;
                }

                const batch = batches[currentBatchIndex];
                const batchId = currentBatchIndex + 1;
                console.log(`🔄 [FrameBatchManager] بدء معالجة ${batch.label} (الإطارات ${batch.start} إلى ${batch.end})`);

                // محاكاة أو تنفيذ معالجة الإطارات في هذه الدفعة
                // في الواقع، هنا سيتم استدعاء PrecomputeManager أو FrameCompositor
                let framesProcessedInBatch = 0;
                for (let i = batch.start; i < batch.end; i++) {
                    // استدعاء دالة معالجة الإطار الفردي (تمررها من الخارج)
                    if (typeof processFrameCallback === 'function') {
                        processFrameCallback(i, batch);
                    }
                    framesProcessedInBatch++;
                    processedFrames++;
                }

                // بعد الانتهاء من الدفعة، نُعلم المُستمع
                if (typeof onBatchComplete === 'function') {
                    onBatchComplete(batch, batchId, totalBatches, processedFrames, totalFrames);
                }

                console.log(`✅ [FrameBatchManager] اكتملت ${batch.label} (تم معالجة ${framesProcessedInBatch} إطار)`);

                // الانتقال إلى الدفعة التالية (مع تأخير بسيط لتخفيف الحمل)
                currentBatchIndex++;
                setTimeout(processNextBatch, 100);
            }

            // بدء معالجة الدفعة الأولى
            processNextBatch();
        });
    }

    // ===== 5. واجهة عامة لمعالجة الإطارات بالكامل (المدخل الرئيسي) =====
    function processFullVideo(totalFrames, deviceFps, progressCallback) {
        // 1. كشف التردد إذا لم يُمرر
        const fps = deviceFps || detectDeviceCapability();
        console.log(`📊 [FrameBatchManager] تردد الجهاز: ${fps} إطار في الثانية`);

        // 2. حساب الدفعات
        const batches = calculateBatches(totalFrames, fps);
        console.log(`📦 [FrameBatchManager] تم تقسيم ${totalFrames} إطار إلى ${batches.length} دفعة`);

        // 3. حساب الوقت المتوقع
        const estimatedTime = getEstimatedProcessingTime(fps, totalFrames);
        console.log(`⏱️ [FrameBatchManager] الوقت التقديري للمعالجة: ${estimatedTime.toFixed(1)} ثانية`);

        // 4. تحديث واجهة المستخدم بالوقت المتوقع (عبر callback)
        if (typeof progressCallback === 'function') {
            progressCallback({
                status: 'starting',
                totalFrames: totalFrames,
                batches: batches,
                estimatedTime: estimatedTime,
                deviceFps: fps
            });
        }

        // 5. إرجاع معلومات الدفعات والوقت المتوقع (مع إمكانية بدء المعالجة الفعلية لاحقاً)
        return {
            deviceFps: fps,
            batches: batches,
            estimatedTime: estimatedTime,
            totalFrames: totalFrames,
            process: function(onFrame, onBatchDone) {
                return processBatchesSequentially(totalFrames, fps, onFrame, onBatchDone);
            }
        };
    }

    // ===== الواجهة العامة =====
    return {
        detectDeviceCapability: detectDeviceCapability,
        calculateBatches: calculateBatches,
        getEstimatedProcessingTime: getEstimatedProcessingTime,
        processBatchesSequentially: processBatchesSequentially,
        processFullVideo: processFullVideo
    };
})();

window.FrameBatchManager = FrameBatchManager;

console.log('✅ [miraco] Frame_Batch_Manager.js تم تحميله.');