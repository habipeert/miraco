/**
 * ================================================================
 * ad_manager.js - نظام الإعلانات المتدرج (النسخة النهائية)
 * تم إزالة 8K و 12K، وتعديل 4K إلى 6 إعلانات
 * ================================================================
 */

const AdManager = (function() {
    'use strict';

    // ============================================================
    // 1. إعدادات الجوائز والمكافآت (تم تعديلها)
    // ============================================================

    const REWARDS_CONFIG = {
        // ✅ جودة 4K = 6 إعلانات (بدلاً من 2 سابقاً)
        '4K': {
            adsRequired: 6,
            weeklyLimit: 3,
            label: 'جودة 4K',
            icon: '⭐',
            daysAvailable: [0, 1, 2, 3, 4, 5, 6]
        },
        // ❌ تم إزالة 8K و 12K بالكامل

        // الميزات الإضافية (لم تتغير)
        'interactive_engine': {
            adsRequired: 5,
            weeklyLimit: 4,
            label: 'المحرك التفاعلي',
            icon: '⚡',
            daysAvailable: [0, 1, 2, 3, 4, 5, 6]
        },
        'remove_watermark': {
            adsRequired: 1,
            weeklyLimit: 6,
            label: 'إزالة العلامة المائية (لفيديو واحد)',
            icon: '🚫',
            daysAvailable: [0, 1, 2, 3, 4, 5, 6]
        },
        'templates_download': {
            adsRequired: 2,
            weeklyLimit: 10,
            label: 'تنزيل القوالب الجاهزة',
            icon: '📁',
            daysAvailable: [0, 1, 2, 3, 4, 5, 6]
        },
        'extra_feature_1': {
            adsRequired: 3,
            weeklyLimit: 5,
            label: 'ميزة إضافية 1 (تثبيت الصورة)',
            icon: '🎯',
            daysAvailable: [0, 1, 2, 3, 4, 5, 6]
        },
        'extra_feature_2': {
            adsRequired: 3,
            weeklyLimit: 5,
            label: 'ميزة إضافية 2 (فلاتر احترافية)',
            icon: '🎨',
            daysAvailable: [0, 1, 2, 3, 4, 5, 6]
        }
    };

    // ============================================================
    // 2. حالة المستخدم (تخزن في LocalStorage)
    // ============================================================

    let userState = {
        usage: {},
        weekStart: null,
        bonus: {
            watermarkRemovedVideos: 0,
            interactiveEngineUsed: 0,
            templatesDownloaded: 0,
            extraFeaturesUsed: {}
        }
    };

    // تهيئة الاستخدام لكل المكافآت
    for (const key in REWARDS_CONFIG) {
        userState.usage[key] = 0;
    }

    // ============================================================
    // 3. حالة الجلسة الحالية
    // ============================================================

    let pendingGoals = [];
    let currentGoalIndex = 0;
    let adsWatchedForCurrentGoal = 0;
    let onAllGoalsComplete = null;

    // ============================================================
    // 4. نظام الإعلانات (Round Robin)
    // ============================================================

    let adList = [];
    let currentAdIndex = 0;
    let isAdShowing = false;
    let adTimerInterval = null;
    let adSecondsRemaining = 15;
    let overlay = null;
    let timerSpan = null;
    let closeBtn = null;
    let progressBar = null;
    let videoElement = null;

    // ============================================================
    // 5. دوال مساعدة
    // ============================================================

    function findElements() {
        overlay = document.getElementById('adOverlay');
        timerSpan = document.getElementById('adTimer');
        closeBtn = document.getElementById('adCloseBtn');
        progressBar = document.getElementById('adProgressBar');
        videoElement = document.getElementById('adVideoPlayer');
    }

    function updateUI() {
        if (timerSpan) timerSpan.textContent = adSecondsRemaining;
        if (progressBar) {
            const total = 15;
            const progress = ((total - adSecondsRemaining) / total) * 100;
            progressBar.style.width = Math.min(100, progress) + '%';
        }
        const goalLabel = document.getElementById('adGoalLabel');
        if (goalLabel && pendingGoals.length > 0 && currentGoalIndex < pendingGoals.length) {
            const currentGoal = pendingGoals[currentGoalIndex];
            const config = REWARDS_CONFIG[currentGoal];
            if (config) {
                const totalNeeded = config.adsRequired;
                goalLabel.textContent = `🎯 ${config.icon} ${config.label}: ${adsWatchedForCurrentGoal}/${totalNeeded}`;
            }
        } else if (goalLabel) {
            goalLabel.textContent = '🎯 جميع الأهداف مكتملة!';
        }
    }

    function getWeekStart(date) {
        const d = new Date(date);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        d.setDate(diff);
        d.setHours(0, 0, 0, 0);
        return d.toISOString().split('T')[0];
    }

    function checkWeekReset() {
        const now = new Date();
        const currentWeekStart = getWeekStart(now);
        if (!userState.weekStart || userState.weekStart !== currentWeekStart) {
            for (const key in REWARDS_CONFIG) {
                userState.usage[key] = 0;
            }
            userState.weekStart = currentWeekStart;
            saveState();
            console.log('[AdManager] تم إعادة ضبط العدادات الأسبوعية.');
        }
    }

    function isDayAvailable(goalKey) {
        const config = REWARDS_CONFIG[goalKey];
        if (!config || !config.daysAvailable) return true;
        const today = new Date().getDay();
        return config.daysAvailable.includes(today);
    }

    function saveState() {
        try {
            localStorage.setItem('miraco_ad_state', JSON.stringify(userState));
        } catch (e) {}
    }

    function loadState() {
        try {
            const saved = localStorage.getItem('miraco_ad_state');
            if (saved) {
                const parsed = JSON.parse(saved);
                userState.usage = parsed.usage || {};
                userState.weekStart = parsed.weekStart || null;
                userState.bonus = parsed.bonus || { watermarkRemovedVideos: 0, interactiveEngineUsed: 0, templatesDownloaded: 0, extraFeaturesUsed: {} };
                for (const key in REWARDS_CONFIG) {
                    if (!(key in userState.usage)) userState.usage[key] = 0;
                }
                checkWeekReset();
            }
        } catch (e) {}
    }

    // ============================================================
    // 6. عرض الإعلان التالي (داخلي)
    // ============================================================

    function showNextAd() {
        findElements();
        if (!overlay || adList.length === 0) {
            if (onAllGoalsComplete) onAllGoalsComplete(false);
            return;
        }

        if (currentGoalIndex >= pendingGoals.length) {
            if (onAllGoalsComplete) onAllGoalsComplete(true);
            return;
        }

        const currentGoal = pendingGoals[currentGoalIndex];
        const config = REWARDS_CONFIG[currentGoal];
        if (!config) {
            currentGoalIndex++;
            showNextAd();
            return;
        }

        const used = userState.usage[currentGoal] || 0;
        if (used >= config.weeklyLimit) {
            alert(`⚠️ لقد استنفذت عدد المرات المجانية لـ ${config.label} هذا الأسبوع.`);
            currentGoalIndex++;
            showNextAd();
            return;
        }

        if (!isDayAvailable(currentGoal)) {
            alert(`⚠️ ${config.label} غير متاح اليوم.`);
            currentGoalIndex++;
            showNextAd();
            return;
        }

        const adPath = adList[currentAdIndex];
        currentAdIndex = (currentAdIndex + 1) % adList.length;

        if (videoElement) {
            videoElement.src = adPath;
            videoElement.load();
            videoElement.play().catch(() => {});
        }

        overlay.classList.add('active');
        closeBtn.classList.remove('show');
        isAdShowing = true;
        adSecondsRemaining = 15;
        updateUI();

        clearInterval(adTimerInterval);
        adTimerInterval = setInterval(() => {
            adSecondsRemaining--;
            updateUI();

            if (adSecondsRemaining <= 0) {
                clearInterval(adTimerInterval);
                closeBtn.classList.add('show');
                isAdShowing = false;
                if (videoElement) videoElement.pause();

                adsWatchedForCurrentGoal++;

                if (adsWatchedForCurrentGoal >= config.adsRequired) {
                    userState.usage[currentGoal] = (userState.usage[currentGoal] || 0) + 1;
                    saveState();
                    console.log(`✅ [AdManager] تم تحقيق ${config.label}.`);

                    if (currentGoal === 'remove_watermark') {
                        userState.bonus.watermarkRemovedVideos++;
                    } else if (currentGoal === 'interactive_engine') {
                        userState.bonus.interactiveEngineUsed++;
                    } else if (currentGoal === 'templates_download') {
                        userState.bonus.templatesDownloaded++;
                    } else if (currentGoal === 'extra_feature_1' || currentGoal === 'extra_feature_2') {
                        if (!userState.bonus.extraFeaturesUsed[currentGoal]) {
                            userState.bonus.extraFeaturesUsed[currentGoal] = 0;
                        }
                        userState.bonus.extraFeaturesUsed[currentGoal]++;
                    }
                    saveState();

                    currentGoalIndex++;
                    adsWatchedForCurrentGoal = 0;

                    setTimeout(() => {
                        if (overlay) overlay.classList.remove('active');
                        if (currentGoalIndex < pendingGoals.length) {
                            showNextAd();
                        } else {
                            if (onAllGoalsComplete) onAllGoalsComplete(true);
                        }
                    }, 500);
                } else {
                    setTimeout(() => {
                        if (isAdShowing) return;
                        showNextAd();
                    }, 300);
                }
            }
        }, 1000);
    }

    // ============================================================
    // 7. الواجهة العامة (API)
    // ============================================================

    return {
        registerAds: function(adFiles) {
            if (!Array.isArray(adFiles) || adFiles.length === 0) {
                console.warn('[AdManager] قائمة الإعلانات فارغة.');
                return;
            }
            adList = adFiles;
            currentAdIndex = 0;
            loadState();
            checkWeekReset();
            console.log(`[AdManager] تم تسجيل ${adList.length} إعلان.`);
        },

        requestGoals: function(goals, callback) {
            if (!Array.isArray(goals) || goals.length === 0) {
                if (callback) callback(false);
                return;
            }

            if (isAdShowing) {
                alert('⚠️ يوجد إعلان قيد العرض حالياً.');
                if (callback) callback(false);
                return;
            }

            if (adList.length === 0) {
                alert('⚠️ لا توجد إعلانات مسجلة.');
                if (callback) callback(false);
                return;
            }

            let validGoals = [];
            for (const goal of goals) {
                const config = REWARDS_CONFIG[goal];
                if (!config) {
                    console.warn(`[AdManager] هدف غير معروف: ${goal}`);
                    continue;
                }
                const used = userState.usage[goal] || 0;
                if (used >= config.weeklyLimit) {
                    alert(`⚠️ لقد استنفذت عدد المرات المجانية لـ ${config.label} هذا الأسبوع.`);
                    continue;
                }
                if (!isDayAvailable(goal)) {
                    alert(`⚠️ ${config.label} غير متاح اليوم.`);
                    continue;
                }
                validGoals.push(goal);
            }

            if (validGoals.length === 0) {
                if (callback) callback(false);
                return;
            }

            pendingGoals = validGoals;
            currentGoalIndex = 0;
            adsWatchedForCurrentGoal = 0;
            onAllGoalsComplete = callback;

            const totalAds = validGoals.reduce((sum, g) => sum + REWARDS_CONFIG[g].adsRequired, 0);
            console.log(`[AdManager] بدء الأهداف: ${validGoals.join(', ')} (إجمالي ${totalAds} إعلان)`);

            showNextAd();
        },

        requestQuality: function(quality, callback) {
            this.requestGoals([quality], callback);
        },

        closeAd: function() {
            if (overlay) overlay.classList.remove('active');
            clearInterval(adTimerInterval);
            isAdShowing = false;
            if (videoElement) videoElement.pause();
            if (typeof onAllGoalsComplete === 'function') {
                onAllGoalsComplete(false);
                onAllGoalsComplete = null;
            }
            pendingGoals = [];
            currentGoalIndex = 0;
            adsWatchedForCurrentGoal = 0;
        },

        getUserStatus: function() {
            checkWeekReset();
            const result = {};
            for (const [key, config] of Object.entries(REWARDS_CONFIG)) {
                const used = userState.usage[key] || 0;
                result[key] = {
                    used: used,
                    limit: config.weeklyLimit,
                    remaining: config.weeklyLimit - used,
                    adsRequired: config.adsRequired,
                    label: config.label,
                    icon: config.icon || '🎯',
                    isAvailable: used < config.weeklyLimit && isDayAvailable(key)
                };
            }
            result.bonus = {
                watermarkRemovedVideos: userState.bonus.watermarkRemovedVideos,
                interactiveEngineUsed: userState.bonus.interactiveEngineUsed,
                templatesDownloaded: userState.bonus.templatesDownloaded,
                extraFeaturesUsed: userState.bonus.extraFeaturesUsed || {}
            };
            return result;
        },

        setAdDuration: function(seconds) {
            const clamped = Math.min(20, Math.max(10, seconds));
            console.log(`[AdManager] تم تغيير مدة الإعلان إلى ${clamped} ثانية.`);
        },

        reset: function() {
            for (const key in REWARDS_CONFIG) {
                userState.usage[key] = 0;
            }
            userState.weekStart = null;
            userState.bonus = { watermarkRemovedVideos: 0, interactiveEngineUsed: 0, templatesDownloaded: 0, extraFeaturesUsed: {} };
            saveState();
            isAdShowing = false;
            clearInterval(adTimerInterval);
            if (overlay) overlay.classList.remove('active');
            if (videoElement) videoElement.pause();
            pendingGoals = [];
            currentGoalIndex = 0;
            adsWatchedForCurrentGoal = 0;
            onAllGoalsComplete = null;
            console.log('[AdManager] تم إعادة الضبط بالكامل.');
        },

        getAvailableRewards: function() {
            checkWeekReset();
            const available = [];
            for (const [key, config] of Object.entries(REWARDS_CONFIG)) {
                const used = userState.usage[key] || 0;
                if (used < config.weeklyLimit && isDayAvailable(key)) {
                    available.push({
                        key: key,
                        label: config.label,
                        icon: config.icon,
                        adsRequired: config.adsRequired,
                        remaining: config.weeklyLimit - used
                    });
                }
            }
            return available;
        }
    };
})();

window.AdManager = AdManager;

console.log('✅ [miraco] ad_manager.js (النسخة النهائية مع 4K = 6 إعلانات) تم تحميله.');