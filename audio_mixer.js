// ================================================================
// miraco - audio_mixer.js
// الوظيفة: دمج الصوت والمؤثرات الصوتية مع الفيديو
// ================================================================

const AudioMixer = (function() {
    'use strict';

    let audioContext = null;
    let audioBuffers = {};
    let isInitialized = false;

    /**
     * تهيئة الـ Audio Context
     */
    function init() {
        if (isInitialized) return true;
        try {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
            isInitialized = true;
            console.log('🎵 [AudioMixer] تم تهيئة الصوت.');
            return true;
        } catch (e) {
            console.error('❌ [AudioMixer] فشل تهيئة الصوت:', e);
            return false;
        }
    }

    /**
     * تحميل ملف صوتي (MP3, WAV, إلخ)
     * @param {File} file - ملف الصوت
     * @param {string} id - معرف الصوت (للاستخدام لاحقاً)
     * @returns {Promise}
     */
    function loadAudio(file, id) {
        return new Promise(function(resolve, reject) {
            if (!init()) {
                reject(new Error('فشل تهيئة الصوت.'));
                return;
            }

            const reader = new FileReader();
            reader.onload = function(e) {
                const arrayBuffer = e.target.result;
                audioContext.decodeAudioData(arrayBuffer, function(buffer) {
                    audioBuffers[id] = buffer;
                    console.log(`✅ [AudioMixer] تم تحميل الصوت: ${file.name} (ID: ${id})`);
                    resolve(buffer);
                }, function(err) {
                    reject(err);
                });
            };
            reader.onerror = function(err) {
                reject(err);
            };
            reader.readAsArrayBuffer(file);
        });
    }

    /**
     * تشغيل صوت معين
     * @param {string} id - معرف الصوت المحمّل
     * @param {number} startTime - وقت البداية بالثواني
     * @param {number} volume - مستوى الصوت (0-1)
     * @param {boolean} loop - هل يتكرر؟
     * @returns {AudioBufferSourceNode} - مصدر الصوت
     */
    function playAudio(id, startTime = 0, volume = 0.8, loop = false) {
        if (!audioBuffers[id]) {
            console.warn(`⚠️ [AudioMixer] الصوت ${id} غير موجود. قم بتحميله أولاً.`);
            return null;
        }

        if (!init()) return null;

        const source = audioContext.createBufferSource();
        source.buffer = audioBuffers[id];
        source.loop = loop;

        const gainNode = audioContext.createGain();
        gainNode.gain.value = volume;

        source.connect(gainNode);
        gainNode.connect(audioContext.destination);

        const offsetTime = Math.max(0, startTime);
        source.start(0, offsetTime);

        console.log(`🎵 [AudioMixer] تشغيل الصوت ${id} (حجم: ${volume})`);
        return source;
    }

    /**
     * إنشاء مؤثر صوتي (نبض، طنين، إلخ)
     * @param {string} type - نوع المؤثر (sine, square, sawtooth, triangle)
     * @param {number} frequency - التردد
     * @param {number} duration - المدة بالثواني
     * @param {number} volume - مستوى الصوت
     * @returns {OscillatorNode}
     */
    function createSoundEffect(type = 'sine', frequency = 440, duration = 1, volume = 0.3) {
        if (!init()) return null;

        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.type = type;
        oscillator.frequency.value = frequency;

        gainNode.gain.value = volume;
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.start();
        oscillator.stop(audioContext.currentTime + duration);

        console.log(`🎵 [AudioMixer] تشغيل مؤثر صوتي: ${type} (${frequency}Hz)`);
        return oscillator;
    }

    /**
     * دمج صوتين معاً (خلط)
     */
    function mixAudio(source1, source2, volume1 = 0.5, volume2 = 0.5) {
        // هذه محاكاة، في الواقع سيتم استخدام AudioContext.createChannelMerger
        console.log('🎛️ [AudioMixer] دمج الصوتين (محاكاة)');
        return {
            source1: source1,
            source2: source2,
            volume1: volume1,
            volume2: volume2
        };
    }

    /**
     * إيقاف جميع الأصوات
     */
    function stopAll() {
        if (audioContext && audioContext.state === 'running') {
            audioContext.close().then(function() {
                audioContext = null;
                isInitialized = false;
                console.log('⏹️ [AudioMixer] تم إيقاف جميع الأصوات.');
            });
        }
    }

    /**
     * الحصول على حالة الصوت
     */
    function getState() {
        return {
            isInitialized: isInitialized,
            loadedCount: Object.keys(audioBuffers).length
        };
    }

    // ===== الواجهة العامة =====
    return {
        init: init,
        loadAudio: loadAudio,
        playAudio: playAudio,
        createSoundEffect: createSoundEffect,
        mixAudio: mixAudio,
        stopAll: stopAll,
        getState: getState
    };
})();

window.AudioMixer = AudioMixer;

console.log('✅ [miraco] audio_mixer.js تم تحميله.');