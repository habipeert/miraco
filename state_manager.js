/**
 * state_manager.js - إدارة الحالة العامة للنظام (النسخة المعدلة لدعم الطبقات المسبقة)
 */

const StateManager = (function() {
    'use strict';

    // الحالة الافتراضية (تم إضافة preRenderedPath)
    let state = {
        quality: '4K',
        preRenderedPath: 'assets/4k/', // المسار الافتراضي للطبقات المسبقة
        selectedFilter: null,
        camera: { x: 0, y: 0, zoom: 1.0, rotation: 0 },
        properties: {
            brightness: 0, contrast: 0, saturation: 0, sharpness: 50,
            clarity: 0, temperature: 0, highlights: 0, shadows: 0, grain: 0, vignette: 0
        },
        isPreview4K: false,
        isPlaying: false,
        currentTime: 0,
        totalDuration: 0,
        exportOptions: { removeWatermark: false, interactive: false, mediaCreation: false, template: null },
        sourceImages: [],
        segmentedObjects: [],
        movingObjects: []
    };

    let listeners = [];

    // خريطة ربط الجودة بالمسار
    const QUALITY_PATH_MAP = {
        '720p': 'assets/720p/',
        '1080p': 'assets/1080p/',
        '2K': 'assets/2k/',
        '4K': 'assets/4k/'
    };

    // ============================================================
    // دوال عامة
    // ============================================================
    function getState() {
        return { ...state };
    }

    function get(key) {
        return state[key];
    }

    function set(key, value) {
        if (key in state) {
            state[key] = value;
            notifyListeners(key, value);
            save();
            return true;
        }
        return false;
    }

    // ============================================================
    // دوال خاصة بالجودة والمسار
    // ============================================================
    function setQuality(quality) {
        const valid = ['720p', '1080p', '2K', '4K'];
        if (valid.includes(quality)) {
            state.quality = quality;
            // تحديث مسار الطبقات المسبقة تلقائياً
            state.preRenderedPath = QUALITY_PATH_MAP[quality] || 'assets/4k/';
            notifyListeners('quality', quality);
            notifyListeners('preRenderedPath', state.preRenderedPath);
            save();
            return true;
        }
        return false;
    }

    function getQuality() {
        return state.quality;
    }

    function getPreRenderedPath() {
        return state.preRenderedPath;
    }

    // ============================================================
    // دوال الكاميرا (مختصرة)
    // ============================================================
    function getCamera() {
        return { ...state.camera };
    }
    function setCamera(updates) {
        state.camera = { ...state.camera, ...updates };
        notifyListeners('camera', state.camera);
        save();
        return state.camera;
    }
    function resetCamera() {
        state.camera = { x: 0, y: 0, zoom: 1.0, rotation: 0 };
        notifyListeners('camera', state.camera);
        save();
        return state.camera;
    }

    // ============================================================
    // دوال الفلاتر والخصائص (مختصرة)
    // ============================================================
    function setFilter(filterName) {
        state.selectedFilter = filterName;
        notifyListeners('filter', filterName);
        save();
        return filterName;
    }
    function getFilter() {
        return state.selectedFilter;
    }
    function getProperty(key) {
        return state.properties[key] !== undefined ? state.properties[key] : 0;
    }
    function setProperty(key, value) {
        if (key in state.properties) {
            state.properties[key] = Math.min(100, Math.max(-100, value));
            notifyListeners('property', { key, value: state.properties[key] });
            save();
            return true;
        }
        return false;
    }
    function getAllProperties() {
        return { ...state.properties };
    }
    function setProperties(values) {
        let changed = false;
        for (const [key, value] of Object.entries(values)) {
            if (key in state.properties) {
                state.properties[key] = Math.min(100, Math.max(-100, value));
                changed = true;
            }
        }
        if (changed) {
            notifyListeners('properties', state.properties);
            save();
        }
        return changed;
    }

    // ============================================================
    // دوال التشغيل والتصدير (مختصرة)
    // ============================================================
    function togglePlay() {
        state.isPlaying = !state.isPlaying;
        notifyListeners('play', state.isPlaying);
        save();
        return state.isPlaying;
    }
    function setTime(time) {
        state.currentTime = Math.min(time, state.totalDuration);
        notifyListeners('time', state.currentTime);
    }
    function setDuration(duration) {
        state.totalDuration = duration;
        notifyListeners('duration', duration);
    }
    function getExportOptions() {
        return { ...state.exportOptions };
    }
    function setExportOptions(options) {
        state.exportOptions = { ...state.exportOptions, ...options };
        notifyListeners('exportOptions', state.exportOptions);
        save();
    }

    // ============================================================
    // دوال المستمعين (Listeners)
    // ============================================================
    function addListener(callback) {
        if (typeof callback === 'function') {
            listeners.push(callback);
        }
    }
    function removeListener(callback) {
        const index = listeners.indexOf(callback);
        if (index !== -1) listeners.splice(index, 1);
    }
    function notifyListeners(event, data) {
        for (const listener of listeners) {
            try {
                listener(event, data);
            } catch (e) {
                console.warn('[StateManager] خطأ في المستمع:', e);
            }
        }
    }

    // ============================================================
    // حفظ واستعادة الحالة (LocalStorage)
    // ============================================================
    function save() {
        try {
            const data = {
                quality: state.quality,
                preRenderedPath: state.preRenderedPath,
                selectedFilter: state.selectedFilter,
                camera: state.camera,
                properties: state.properties,
                exportOptions: state.exportOptions
            };
            localStorage.setItem('miraco_state', JSON.stringify(data));
        } catch (e) {}
    }

    function load() {
        try {
            const saved = localStorage.getItem('miraco_state');
            if (saved) {
                const data = JSON.parse(saved);
                if (data.quality) {
                    state.quality = data.quality;
                    state.preRenderedPath = QUALITY_PATH_MAP[data.quality] || 'assets/4k/';
                }
                if (data.selectedFilter) state.selectedFilter = data.selectedFilter;
                if (data.camera) state.camera = { ...state.camera, ...data.camera };
                if (data.properties) state.properties = { ...state.properties, ...data.properties };
                if (data.exportOptions) state.exportOptions = { ...state.exportOptions, ...data.exportOptions };
                notifyListeners('load', state);
            }
        } catch (e) {}
    }

    // ============================================================
    // إعادة ضبط الحالة
    // ============================================================
    function reset() {
        state = {
            quality: '4K',
            preRenderedPath: 'assets/4k/',
            selectedFilter: null,
            camera: { x: 0, y: 0, zoom: 1.0, rotation: 0 },
            properties: { brightness: 0, contrast: 0, saturation: 0, sharpness: 50, clarity: 0, temperature: 0, highlights: 0, shadows: 0, grain: 0, vignette: 0 },
            isPreview4K: false,
            isPlaying: false,
            currentTime: 0,
            totalDuration: 0,
            exportOptions: { removeWatermark: false, interactive: false, mediaCreation: false, template: null },
            sourceImages: [],
            segmentedObjects: [],
            movingObjects: []
        };
        notifyListeners('reset', state);
        save();
    }

    // ============================================================
    // الواجهة العامة (API)
    // ============================================================
    return {
        getState,
        get,
        set,
        setQuality,
        getQuality,
        getPreRenderedPath,
        setFilter,
        getFilter,
        getCamera,
        setCamera,
        resetCamera,
        getProperty,
        setProperty,
        setProperties,
        getAllProperties,
        togglePlay,
        setTime,
        setDuration,
        getExportOptions,
        setExportOptions,
        addListener,
        removeListener,
        save,
        load,
        reset
    };

})();

StateManager.load();
window.StateManager = StateManager;
console.log('✅ [miraco] state_manager.js (المعدل لدعم الطبقات المسبقة) تم تحميله.');