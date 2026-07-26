// ================================================================
// miraco - video_exporter.js (المعدل للتصدير الفعلي)
// الوظيفة: تصدير Canvas إلى ملف MP4 حقيقي باستخدام MediaRecorder
// ================================================================

const VideoExporter = (function() {
    'use strict';

    var isExporting = false;
    var exportCancel = false;

    /**
     * تصدير الفيديو الفعلي من Canvas إلى MP4
     * @param {HTMLCanvasElement} canvas - عنصر Canvas المصدر
     * @param {number} duration - مدة الفيديو بالثواني
     * @param {number} fps - عدد الإطارات في الثانية
     * @param {string} quality - الجودة المطلوبة (720p, 1080p, 4K, 8K, 12K)
     * @param {Function} onProgress - دالة لتحديث التقدم
     * @param {Function} onComplete - دالة عند الانتهاء (تستقبل Blob)
     * @param {Function} onError - دالة عند الخطأ
     * @returns {Promise} - وعد مع دالة إلغاء
     */
    function exportVideo(canvas, duration, fps, quality, onProgress, onComplete, onError) {
        return new Promise(function(resolve, reject) {
            if (isExporting) {
                reject(new Error('عملية تصدير جارية بالفعل.'));
                return;
            }

            if (!canvas) {
                reject(new Error('عنصر Canvas غير موجود.'));
                return;
            }

            isExporting = true;
            exportCancel = false;

            // حساب أبعاد الجودة
            var width = 1920, height = 1080;
            if (quality === '720p') { width = 1280; height = 720; }
            else if (quality === '1080p') { width = 1920; height = 1080; }
            else if (quality === '4K') { width = 3840; height = 2160; }
            else if (quality === '8K') { width = 7680; height = 4320; }
            else if (quality === '12K') { width = 12288; height = 6912; }

            // إنشاء Canvas جديد للتصدير بالحجم المطلوب
            var exportCanvas = document.createElement('canvas');
            exportCanvas.width = width;
            exportCanvas.height = height;
            var ctx = exportCanvas.getContext('2d');

            // حساب عدد الإطارات الكلي
            var totalFrames = Math.round(duration * fps);
            var currentFrame = 0;
            var frameInterval = 1000 / fps;

            // إعداد MediaRecorder
            var stream = exportCanvas.captureStream(fps);
            var recorder = new MediaRecorder(stream, {
                mimeType: 'video/mp4',
                videoBitsPerSecond: 8000000
            });

            var chunks = [];

            recorder.ondataavailable = function(e) {
                if (e.data.size > 0) {
                    chunks.push(e.data);
                }
            };

            recorder.onstop = function() {
                var blob = new Blob(chunks, { type: 'video/mp4' });
                chunks = [];
                isExporting = false;
                if (typeof onComplete === 'function') {
                    onComplete(blob);
                }
                resolve(blob);
            };

            recorder.onerror = function(err) {
                isExporting = false;
                if (typeof onError === 'function') {
                    onError(err);
                }
                reject(err);
            };

            // بدء التسجيل
            recorder.start();

            // دالة رسم الإطار التالي
            function drawNextFrame() {
                if (exportCancel) {
                    recorder.stop();
                    reject(new Error('تم إلغاء التصدير.'));
                    return;
                }

                if (currentFrame >= totalFrames) {
                    recorder.stop();
                    return;
                }

                // حساب التقدم
                var progress = (currentFrame / totalFrames) * 100;
                if (typeof onProgress === 'function') {
                    onProgress(progress);
                }

                // رسم الإطار من المصدر الأصلي مع التكبير
                ctx.drawImage(canvas, 0, 0, width, height);

                currentFrame++;
                setTimeout(drawNextFrame, frameInterval);
            }

            // بدء عملية الرسم
            drawNextFrame();

            // إرجاع دالة لإلغاء التصدير
            return {
                cancel: function() {
                    exportCancel = true;
                }
            };
        });
    }

    /**
     * تنزيل الفيديو كملف
     */
    function downloadVideo(blob, filename) {
        filename = filename || 'miraco_export.mp4';
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function() {
            URL.revokeObjectURL(url);
        }, 10000);
    }

    function isExportingNow() {
        return isExporting;
    }

    function cancelExport() {
        exportCancel = true;
    }

    return {
        exportVideo: exportVideo,
        downloadVideo: downloadVideo,
        isExporting: isExportingNow,
        cancel: cancelExport
    };
})();

window.VideoExporter = VideoExporter;

console.log('✅ [miraco] video_exporter.js (المعدل) تم تحميله.');