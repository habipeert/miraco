/**
 * user_auth.js - نظام المصادقة للمستخدمين العاديين
 * يعتمد على Firebase Authentication
 */

const UserAuth = (function() {
    'use strict';

    // ============================================================
    // 1. تسجيل الدخول
    // ============================================================
    async function login(email, password) {
        try {
            if (!firebase || !firebase.auth) {
                return { success: false, message: 'النظام غير جاهز.' };
            }

            const userCredential = await firebase.auth().signInWithEmailAndPassword(email, password);
            const user = userCredential.user;

            // حفظ اسم المستخدم (إذا كان موجوداً في الـ DisplayName)
            if (user.displayName) {
                localStorage.setItem('miraco_user_name', user.displayName);
            }

            console.log('✅ تم تسجيل الدخول بنجاح:', user.email);
            return { success: true, user: user };
        } catch (error) {
            console.error('❌ خطأ في تسجيل الدخول:', error);
            let message = '⚠️ فشل تسجيل الدخول.';
            if (error.code === 'auth/user-not-found') {
                message = '⚠️ المستخدم غير موجود. تأكد من البريد الإلكتروني.';
            } else if (error.code === 'auth/wrong-password') {
                message = '⚠️ كلمة المرور غير صحيحة.';
            } else if (error.code === 'auth/too-many-requests') {
                message = '⚠️ تم إرسال العديد من الطلبات. انتظر قليلاً.';
            }
            return { success: false, message: message };
        }
    }

    // ============================================================
    // 2. إنشاء حساب جديد
    // ============================================================
    async function createUser(email, password, displayName) {
        try {
            if (!firebase || !firebase.auth) {
                return { success: false, message: 'النظام غير جاهز.' };
            }

            const userCredential = await firebase.auth().createUserWithEmailAndPassword(email, password);
            const user = userCredential.user;

            // تحديث الاسم
            if (displayName && user.updateProfile) {
                await user.updateProfile({ displayName: displayName });
            }

            // حفظ الاسم في LocalStorage
            localStorage.setItem('miraco_user_name', displayName || email);

            console.log('✅ تم إنشاء الحساب بنجاح:', email);
            return { success: true, user: user };
        } catch (error) {
            console.error('❌ خطأ في إنشاء الحساب:', error);
            let message = '⚠️ فشل إنشاء الحساب.';
            if (error.code === 'auth/email-already-in-use') {
                message = '⚠️ هذا البريد مستخدم بالفعل.';
            } else if (error.code === 'auth/weak-password') {
                message = '⚠️ كلمة المرور ضعيفة جداً. استخدم 6 أحرف على الأقل.';
            }
            return { success: false, message: message };
        }
    }

    // ============================================================
    // 3. تسجيل الخروج
    // ============================================================
    async function logout() {
        try {
            await firebase.auth().signOut();
            localStorage.removeItem('miraco_user_name');
            console.log('✅ تم تسجيل الخروج.');
            return { success: true };
        } catch (error) {
            console.error('❌ خطأ في تسجيل الخروج:', error);
            return { success: false, message: error.message };
        }
    }

    // ============================================================
    // 4. التحقق من حالة تسجيل الدخول
    // ============================================================
    function checkAuth() {
        return new Promise((resolve) => {
            if (!firebase || !firebase.auth) {
                resolve({ loggedIn: false });
                return;
            }

            const unsubscribe = firebase.auth().onAuthStateChanged((user) => {
                unsubscribe();
                if (user) {
                    resolve({ loggedIn: true, user: user });
                } else {
                    resolve({ loggedIn: false });
                }
            });
        });
    }

    // ============================================================
    // 5. الحصول على اسم المستخدم الحالي
    // ============================================================
    function getCurrentUserName() {
        return localStorage.getItem('miraco_user_name') || 'مستخدم';
    }

    // ============================================================
    // 6. الواجهة العامة
    // ============================================================
    return {
        login,
        createUser,
        logout,
        checkAuth,
        getCurrentUserName
    };

})();

window.UserAuth = UserAuth;
console.log('✅ [miraco] user_auth.js (مصادقة المستخدمين) تم تحميله.');