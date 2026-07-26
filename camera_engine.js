/**
 * camera_engine.js - محرك التحكم بالكاميرا (يدوي + أوامر نصية)
 * يدعم: السحب بالماوس، التكبير، التدوير، الأوامر النصية (مثل "حرك الكاميرا يميناً")
 */

const CameraEngine = (function() {
    'use strict';

    let canvas = null;
    let isDragging = false;
    let dragStartX = 0, dragStartY = 0;
    let startX = 0, startY = 0;

    // ============================================================
    // 1. تهيئة المحرك وربط أحداث الفأرة
    // ============================================================
    function init(targetCanvas) {
        canvas = targetCanvas;
        if (!canvas) {
            console.warn('[CameraEngine] Canvas غير موجود.');
            return false;
        }

        // ربط أحداث الفأرة للتحريك اليدوي
        canvas.addEventListener('mousedown', onMouseDown);
        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);
        canvas.addEventListener('wheel', onWheel, { passive: false });
        canvas.addEventListener('touchstart', onTouchStart, { passive: false });
        canvas.addEventListener('touchmove', onTouchMove, { passive: false });
        canvas.addEventListener('touchend', onTouchEnd, { passive: false });

        console.log('[CameraEngine] تم التهيئة مع ربط أحداث الفأرة واللمس.');
        return true;
    }

    // ============================================================
    // 2. أحداث الفأرة (سحب يدوي)
    // ============================================================
    function onMouseDown(e) {
        if (e.button !== 0) return; // زر الفأرة الأيسر فقط
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        
        const state = window.StateManager ? StateManager.getCamera() : { x: 0, y: 0 };
        isDragging = true;
        dragStartX = (e.clientX - rect.left) * scaleX;
        dragStartY = (e.clientY - rect.top) * scaleY;
        startX = state.x || 0;
        startY = state.y || 0;
        
        if (window.StateManager) {
            StateManager.set('camera.isDragging', true);
            StateManager.set('camera.dragStartX', dragStartX);
            StateManager.set('camera.dragStartY', dragStartY);
            StateManager.set('camera.startX', startX);
            StateManager.set('camera.startY', startY);
        }
    }

    function onMouseMove(e) {
        if (!isDragging) return;
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        
        const currentX = (e.clientX - rect.left) * scaleX;
        const currentY = (e.clientY - rect.top) * scaleY;
        
        const dx = currentX - dragStartX;
        const dy = currentY - dragStartY;
        
        const newX = startX + dx;
        const newY = startY + dy;
        
        if (window.StateManager) {
            StateManager.setCamera({ x: newX, y: newY });
        }
        applyCameraTransform();
    }

    function onMouseUp(e) {
        if (isDragging) {
            isDragging = false;
            if (window.StateManager) {
                StateManager.set('camera.isDragging', false);
            }
        }
    }

    // ============================================================
    // 3. حدث التكبير (العجلة)
    // ============================================================
    function onWheel(e) {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -0.1 : 0.1;
        const state = window.StateManager ? StateManager.getCamera() : { zoom: 1.0 };
        let newZoom = (state.zoom || 1.0) + delta;
        newZoom = Math.min(3.0, Math.max(0.3, newZoom)); // حد التكبير بين 0.3 و 3.0
        
        if (window.StateManager) {
            StateManager.setCamera({ zoom: newZoom });
        }
        applyCameraTransform();
    }

    // ============================================================
    // 4. أحداث اللمس (للأجهزة اللوحية والهواتف)
    // ============================================================
    let touchStartX = 0, touchStartY = 0;
    let touchStartZoom = 1.0;
    let touchStartPinch = 0;

    function onTouchStart(e) {
        e.preventDefault();
        const touches = e.touches;
        if (touches.length === 1) {
            const touch = touches[0];
            const rect = canvas.getBoundingClientRect();
            const scaleX = canvas.width / rect.width;
            const scaleY = canvas.height / rect.height;
            const state = window.StateManager ? StateManager.getCamera() : { x: 0, y: 0 };
            isDragging = true;
            dragStartX = (touch.clientX - rect.left) * scaleX;
            dragStartY = (touch.clientY - rect.top) * scaleY;
            startX = state.x || 0;
            startY = state.y || 0;
            if (window.StateManager) {
                StateManager.set('camera.isDragging', true);
                StateManager.set('camera.dragStartX', dragStartX);
                StateManager.set('camera.dragStartY', dragStartY);
                StateManager.set('camera.startX', startX);
                StateManager.set('camera.startY', startY);
            }
        } else if (touches.length === 2) {
            // Pinch to zoom
            const t1 = touches[0];
            const t2 = touches[1];
            const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
            touchStartPinch = dist;
            const state = window.StateManager ? StateManager.getCamera() : { zoom: 1.0 };
            touchStartZoom = state.zoom || 1.0;
        }
    }

    function onTouchMove(e) {
        e.preventDefault();
        const touches = e.touches;
        if (touches.length === 1 && isDragging) {
            const touch = touches[0];
            const rect = canvas.getBoundingClientRect();
            const scaleX = canvas.width / rect.width;
            const scaleY = canvas.height / rect.height;
            const currentX = (touch.clientX - rect.left) * scaleX;
            const currentY = (touch.clientY - rect.top) * scaleY;
            const dx = currentX - dragStartX;
            const dy = currentY - dragStartY;
            const newX = startX + dx;
            const newY = startY + dy;
            if (window.StateManager) {
                StateManager.setCamera({ x: newX, y: newY });
            }
            applyCameraTransform();
        } else if (touches.length === 2) {
            const t1 = touches[0];
            const t2 = touches[1];
            const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
            const delta = dist / touchStartPinch;
            let newZoom = touchStartZoom * delta;
            newZoom = Math.min(3.0, Math.max(0.3, newZoom));
            if (window.StateManager) {
                StateManager.setCamera({ zoom: newZoom });
            }
            applyCameraTransform();
        }
    }

    function onTouchEnd(e) {
        isDragging = false;
        if (window.StateManager) {
            StateManager.set('camera.isDragging', false);
        }
    }

    // ============================================================
    // 5. تطبيق إعدادات الكاميرا على Canvas
    // ============================================================
    function applyCameraTransform() {
        if (!canvas) return;
        const state = window.StateManager ? StateManager.getCamera() : { x: 0, y: 0, zoom: 1.0, rotation: 0 };
        const ctx = canvas.getContext('2d');
        
        // حفظ الحالة الحالية
        ctx.save();
        
        // مسح التحويلات السابقة
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        
        // تطبيق التحويلات الجديدة (سنطبقها في canvas_renderer عند الرسم)
        // هنا نمرر الإعدادات فقط، وسيتم تطبيقها في canvas_renderer
        ctx.restore();
        
        // نعيد الرسم
        if (window.CanvasRenderer) {
            CanvasRenderer.refresh();
        }
    }

    // ============================================================
    // 6. الأوامر النصية (للمحرك التفاعلي)
    // ============================================================
    function parseCommand(text) {
        const lower = text.toLowerCase();
        const state = window.StateManager ? StateManager.getCamera() : { x: 0, y: 0, zoom: 1.0, rotation: 0 };
        let newX = state.x || 0;
        let newY = state.y || 0;
        let newZoom = state.zoom || 1.0;
        let newRotation = state.rotation || 0;
        let recognized = false;

        if (lower.includes('يمين') || lower.includes('right')) {
            newX += 50;
            recognized = true;
        }
        if (lower.includes('يسار') || lower.includes('left')) {
            newX -= 50;
            recognized = true;
        }
        if (lower.includes('أعلى') || lower.includes('up')) {
            newY -= 50;
            recognized = true;
        }
        if (lower.includes('أسفل') || lower.includes('down')) {
            newY += 50;
            recognized = true;
        }
        if (lower.includes('تكبير') || lower.includes('zoom in')) {
            newZoom = Math.min(3.0, newZoom + 0.2);
            recognized = true;
        }
        if (lower.includes('تصغير') || lower.includes('zoom out')) {
            newZoom = Math.max(0.3, newZoom - 0.2);
            recognized = true;
        }
        if (lower.includes('تدوير') || lower.includes('rotate')) {
            const angle = parseFloat(lower.match(/\d+/)?.[0]) || 15;
            if (lower.includes('يمين') || lower.includes('right')) {
                newRotation += angle;
            } else {
                newRotation -= angle;
            }
            recognized = true;
        }
        if (lower.includes('إعادة ضبط') || lower.includes('reset')) {
            newX = 0;
            newY = 0;
            newZoom = 1.0;
            newRotation = 0;
            recognized = true;
        }

        if (recognized) {
            if (window.StateManager) {
                StateManager.setCamera({ x: newX, y: newY, zoom: newZoom, rotation: newRotation });
            }
            applyCameraTransform();
            return { success: true, message: 'تم تطبيق الأمر: ' + text };
        }
        return { success: false, message: 'أمر غير معروف: ' + text };
    }

    // ============================================================
    // 7. إعادة ضبط الكاميرا
    // ============================================================
    function reset() {
        if (window.StateManager) {
            StateManager.resetCamera();
        }
        applyCameraTransform();
        return { success: true, message: 'تم إعادة ضبط الكاميرا' };
    }

    // ============================================================
    // 8. الحصول على مصفوفة التحويل الحالية (للاستخدام في التصدير)
    // ============================================================
    function getTransformMatrix() {
        const state = window.StateManager ? StateManager.getCamera() : { x: 0, y: 0, zoom: 1.0, rotation: 0 };
        return {
            tx: state.x || 0,
            ty: state.y || 0,
            scale: state.zoom || 1.0,
            rotate: (state.rotation || 0) * Math.PI / 180
        };
    }

    // ============================================================
    // 9. الواجهة العامة (API)
    // ============================================================
    return {
        init,
        applyCameraTransform,
        parseCommand,
        reset,
        getTransformMatrix,
        getState: function() { return window.StateManager ? StateManager.getCamera() : { x: 0, y: 0, zoom: 1.0, rotation: 0 }; }
    };

})();

window.CameraEngine = CameraEngine;
console.log('✅ [miraco] camera_engine.js (محرك الكاميرا) تم تحميله.');