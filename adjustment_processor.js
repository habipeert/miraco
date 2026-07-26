// ================================================================
// miraco - adjustment_processor.js (المعدل مع ربط CanvasRenderer)
// ================================================================

const AdjustmentProcessor = (function() {
    'use strict';

    let onApplyCallback = null;

    // ===== استيراد المعالجات =====
    var PositiveProcessor = window.PositiveProcessor || null;
    var DualProcessor = window.DualProcessor || null;

    // ===== الحصول على جميع الخصائص =====
    function getProperties() {
        var result = {};
        if (PositiveProcessor) {
            Object.assign(result, PositiveProcessor.getProperties());
        }
        if (DualProcessor) {
            Object.assign(result, DualProcessor.getProperties());
        }
        return result;
    }

    function getProperty(key) {
        if (PositiveProcessor && PositiveProcessor.getProperty(key)) {
            return PositiveProcessor.getProperty(key);
        }
        if (DualProcessor && DualProcessor.getProperty(key)) {
            return DualProcessor.getProperty(key);
        }
        return null;
    }

    function getValue(key) {
        if (PositiveProcessor && PositiveProcessor.getValue(key) !== null) {
            return PositiveProcessor.getValue(key);
        }
        if (DualProcessor && DualProcessor.getValue(key) !== null) {
            return DualProcessor.getValue(key);
        }
        return null;
    }

    function getAllValues() {
        var result = {};
        if (PositiveProcessor) {
            Object.assign(result, PositiveProcessor.getAllValues());
        }
        if (DualProcessor) {
            Object.assign(result, DualProcessor.getAllValues());
        }
        return result;
    }

    function setValue(key, value) {
        if (PositiveProcessor && PositiveProcessor.getProperty(key)) {
            return PositiveProcessor.setValue(key, value);
        }
        if (DualProcessor && DualProcessor.getProperty(key)) {
            return DualProcessor.setValue(key, value);
        }
        console.warn('⚠️ [AdjustmentProcessor] خاصية غير معروفة:', key);
        return false;
    }

    function setValues(values) {
        var changed = false;
        for (var key in values) {
            if (setValue(key, values[key])) {
                changed = true;
            }
        }
        return changed;
    }

    function apply() {
        var posValues = PositiveProcessor ? PositiveProcessor.apply() : {};
        var dualValues = DualProcessor ? DualProcessor.apply() : {};
        var allValues = {};
        Object.assign(allValues, posValues);
        Object.assign(allValues, dualValues);
        console.log('🔧 [AdjustmentProcessor] تطبيق جميع الخصائص:', allValues);
        if (typeof onApplyCallback === 'function') {
            onApplyCallback(allValues);
        }
        return allValues;
    }

    function reset() {
        var posChanged = PositiveProcessor ? PositiveProcessor.reset() : false;
        var dualChanged = DualProcessor ? DualProcessor.reset() : false;
        return posChanged || dualChanged;
    }

    function subscribe(listener) {
        if (typeof listener !== 'function') return;
        var unsub1 = PositiveProcessor ? PositiveProcessor.subscribe(listener) : null;
        var unsub2 = DualProcessor ? DualProcessor.subscribe(listener) : null;
        return function() {
            if (unsub1) unsub1();
            if (unsub2) unsub2();
        };
    }

    function setApplyCallback(callback) {
        if (typeof callback === 'function') {
            onApplyCallback = callback;
            // تطبيق فوري للقيم الحالية عند الربط
            var currentValues = getAllValues();
            if (Object.keys(currentValues).length > 0) {
                callback(currentValues);
            }
        }
    }

    function getRange(key) {
        if (PositiveProcessor && PositiveProcessor.getRange(key)) {
            return PositiveProcessor.getRange(key);
        }
        if (DualProcessor && DualProcessor.getRange(key)) {
            return DualProcessor.getRange(key);
        }
        return null;
    }

    function getEffectDescription(key, value) {
        if (PositiveProcessor && PositiveProcessor.getEffectDescription(key, value)) {
            return PositiveProcessor.getEffectDescription(key, value);
        }
        if (DualProcessor && DualProcessor.getEffectDescription(key, value)) {
            return DualProcessor.getEffectDescription(key, value);
        }
        return 'خاصية غير معروفة';
    }

    // ===== الواجهة العامة =====
    return {
        getProperties: getProperties,
        getProperty: getProperty,
        getValue: getValue,
        getAllValues: getAllValues,
        setValue: setValue,
        setValues: setValues,
        apply: apply,
        reset: reset,
        subscribe: subscribe,
        setApplyCallback: setApplyCallback,
        getRange: getRange,
        getEffectDescription: getEffectDescription
    };
})();

window.AdjustmentProcessor = AdjustmentProcessor;

console.log('✅ [miraco] adjustment_processor.js (المعدل) تم تحميله.');