// ================================================================
// miraco - feedback_manager.js
// الوظيفة: إدارة الشكاوى والملاحظات (حفظ، إرسال، تتبع)
// ================================================================

const FeedbackManager = (function() {
    'use strict';

    const STORAGE_KEY = 'miraco_feedback';
    let feedbackList = [];

    function loadFromStorage() {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            feedbackList = stored ? JSON.parse(stored) : [];
            console.log('📂 [FeedbackManager] تم تحميل ' + feedbackList.length + ' شكوى.');
        } catch (e) {
            console.error('❌ [FeedbackManager] فشل تحميل البيانات:', e);
            feedbackList = [];
        }
        return feedbackList;
    }

    function saveToStorage() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(feedbackList));
            console.log('💾 [FeedbackManager] تم حفظ ' + feedbackList.length + ' شكوى.');
        } catch (e) {
            console.error('❌ [FeedbackManager] فشل حفظ البيانات:', e);
        }
    }

    function save(feedbackData, aiCategory) {
        const entry = {
            id: 'fb_' + Date.now(),
            ...feedbackData,
            aiCategory: aiCategory || 'غير مصنف',
            receivedAt: new Date().toISOString(),
            status: 'pending'
        };
        feedbackList.unshift(entry);
        saveToStorage();
        console.log('✅ [FeedbackManager] تم حفظ شكوى جديدة (ID: ' + entry.id + ')');
        return entry;
    }

    function notifyTeam(feedbackData, aiCategory) {
        console.log('📨 [FeedbackManager] إرسال إشعار لفريق الدعم:');
        console.log('   📌 النوع:', feedbackData.type);
        console.log('   📌 العنوان:', feedbackData.title);
        console.log('   📌 التصنيف الذكي:', aiCategory);
        console.log('   📌 البريد الإلكتروني:', feedbackData.email);
        console.log('   📌 المرفق:', feedbackData.file);

        const pending = JSON.parse(localStorage.getItem('miraco_pending_notifications') || '[]');
        pending.push({
            id: 'notify_' + Date.now(),
            feedbackId: 'fb_' + Date.now(),
            message: 'شكوى جديدة: ' + feedbackData.title,
            timestamp: new Date().toISOString(),
            read: false
        });
        localStorage.setItem('miraco_pending_notifications', JSON.stringify(pending));

        console.log('✅ [FeedbackManager] تم إرسال الإشعار للفريق.');
    }

    function getAll() {
        return [...feedbackList];
    }

    function getById(id) {
        return feedbackList.find(function(item) { return item.id === id; }) || null;
    }

    function updateStatus(id, newStatus) {
        var item = getById(id);
        if (item) {
            item.status = newStatus;
            item.updatedAt = new Date().toISOString();
            saveToStorage();
            console.log('🔄 [FeedbackManager] تحديث حالة الشكوى ' + id + ' إلى "' + newStatus + '"');
            return item;
        }
        return null;
    }

    function deleteFeedback(id) {
        var index = -1;
        for (var i = 0; i < feedbackList.length; i++) {
            if (feedbackList[i].id === id) {
                index = i;
                break;
            }
        }
        if (index !== -1) {
            feedbackList.splice(index, 1);
            saveToStorage();
            console.log('🗑️ [FeedbackManager] تم حذف الشكوى ' + id);
            return true;
        }
        return false;
    }

    function reset() {
        feedbackList = [];
        localStorage.removeItem(STORAGE_KEY);
        console.log('🔄 [FeedbackManager] تم إعادة ضبط جميع البيانات.');
    }

    return {
        load: loadFromStorage,
        save: save,
        notifyTeam: notifyTeam,
        getAll: getAll,
        getById: getById,
        updateStatus: updateStatus,
        delete: deleteFeedback,
        reset: reset
    };
})();

window.FeedbackManager = FeedbackManager;

FeedbackManager.load();

console.log('✅ [miraco] feedback_manager.js تم تحميله.');