/**
 * ============================================================
 * knowledge_routing_engine.js - نظام التوجيه الذكي للمعالجة
 * 
 * الفلسفة: لا نعيد ترميز الفيديو مطلقاً، بل نستخدم قوالب جاهزة
 * و Stream Copy لتسليم الفيديو في أقل من 0.3 ثانية.
 * ============================================================
 */

const KnowledgeRoutingEngine = (function() {
    'use strict';

    // ============================================================
    // 1. قاعدة المعرفة (Knowledge Base)
    // ============================================================
    const KNOWLEDGE_BASE = {
        // القوالب المجهزة مسبقاً (جاهزة للـ Stream Copy)
        templates: {
            'cinematic_cool_01': {
                preset_id: 'cinematic_cool_01',
                base_template: 'template_4k_cool.mp4',
                description: 'سينمائي بارد',
                lut: 'cool_arctic.cube',
                audio_track: 'music_library/calm_02.aac',
                export_mode: 'stream_copy',
                estimated_time: 0.15 // ثانية
            },
            'cinematic_warm_01': {
                preset_id: 'cinematic_warm_01',
                base_template: 'template_4k_warm.mp4',
                description: 'سينمائي دافئ',
                lut: 'warm_sunset.cube',
                audio_track: 'music_library/calm_01.aac',
                export_mode: 'stream_copy',
                estimated_time: 0.18
            },
            'portrait_soft_01': {
                preset_id: 'portrait_soft_01',
                base_template: 'template_4k_portrait.mp4',
                description: 'بورتريه ناعم',
                lut: 'soft_portrait.cube',
                audio_track: 'music_library/soft_01.aac',
                export_mode: 'stream_copy',
                estimated_time: 0.20
            },
            'vintage_classic_01': {
                preset_id: 'vintage_classic_01',
                base_template: 'template_4k_vintage.mp4',
                description: 'كلاسيكي قديم',
                lut: 'vintage_classic.cube',
                audio_track: 'music_library/vintage_01.aac',
                export_mode: 'stream_copy',
                estimated_time: 0.22
            }
        },

        // الفلاتر المخصصة (تحتاج إلى ترميز حي - Live Encoding)
        custom_filters: {
            'brightness': { type: 'adjustment', cost: 0.8 },
            'contrast': { type: 'adjustment', cost: 0.9 },
            'saturation': { type: 'adjustment', cost: 0.7 },
            'temperature': { type: 'adjustment', cost: 0.6 }
        },

        // خريطة التحويل: اختيار المستخدم ←→ قالب جاهز
        preset_mapping: {
            '4K_cool': 'cinematic_cool_01',
            '4K_warm': 'cinematic_warm_01',
            '4K_portrait': 'portrait_soft_01',
            '4K_vintage': 'vintage_classic_01'
        }
    };

    // ============================================================
    // 2. ذاكرة التخزين المؤقت للقوالب (RAMDisk Simulation)
    // ============================================================
    let ramDiskCache = {};

    function loadTemplatesToRAM(quality = '4K') {
        // محاكاة تحميل القوالب إلى RAMDisk (في الواقع، تُحمّل مسبقاً)
        console.log('[KnowledgeRouting] تحميل القوالب الجاهزة إلى RAMDisk...');
        for (const [key, template] of Object.entries(KNOWLEDGE_BASE.templates)) {
            ramDiskCache[key] = {
                path: `/ramdisk/${template.base_template}`,
                size: '~250MB',
                loaded: true
            };
        }
        console.log('[KnowledgeRouting] ✅ تم تحميل القوالب إلى RAMDisk.');
        return ramDiskCache;
    }

    // ============================================================
    // 3. محرك التوجيه الرئيسي (Routing Logic)
    // ============================================================
    function routeRequest(userConfig) {
        console.log('[KnowledgeRouting] استقبال طلب المستخدم:', userConfig);

        // الخطوة 1: تحديد القالب المطابق
        const presetKey = userConfig.preset_id || 'cinematic_cool_01';
        const template = KNOWLEDGE_BASE.templates[presetKey];

        // الخطوة 2: التحقق من وجود القالب في RAMDisk
        const isInRAM = ramDiskCache[presetKey] && ramDiskCache[presetKey].loaded;

        // الخطوة 3: اتخاذ القرار (Fast Path vs Custom Path)
        let decision = {
            preset_id: presetKey,
            template: template,
            isInRAM: isInRAM,
            export_mode: template.export_mode || 'stream_copy',
            estimated_time: template.estimated_time || 0.3,
            command: null,
            audio_track: template.audio_track || null,
            lut: template.lut || null
        };

        // ============================================================
        // 3.1 المسار السريع (Fast Path - Stream Copy)
        // ============================================================
        if (isInRAM && template.export_mode === 'stream_copy') {
            // بناء أمر FFmpeg لـ Stream Copy (سريع جداً)
            let cmd = `ffmpeg -i /ramdisk/${template.base_template}`;
            
            // إضافة الصوت إذا كان موجوداً
            if (userConfig.audio_track || template.audio_track) {
                const audio = userConfig.audio_track || template.audio_track;
                cmd += ` -i ${audio}`;
                cmd += ` -c:v copy -c:a aac`;
            } else {
                cmd += ` -c copy`; // نسخ كل شيء دون تغيير
            }
            
            // إضافة المدة الزمنية (مقاطع قصيرة)
            if (userConfig.duration) {
                cmd += ` -t ${userConfig.duration}`;
            }
            
            cmd += ` output_${Date.now()}.mp4`;
            
            decision.command = cmd;
            decision.estimated_time = template.estimated_time || 0.15;
            decision.export_mode = 'stream_copy';
            
            console.log('[KnowledgeRouting] ✅ المسار السريع (Stream Copy) - الزمن المتوقع: ~0.2 ثانية');
            console.log(`[KnowledgeRouting] الأمر: ${cmd}`);
            
            return decision;
        }

        // ============================================================
        // 3.2 المسار المخصص (Custom Path - Live Encoding)
        // ============================================================
        else {
            // الحالة: القالب غير موجود في RAM أو المستخدم يريد تعديلات مخصصة
            console.log('[KnowledgeRouting] ⚠️ المسار المخصص (Live Encoding) - سيستغرق وقتاً أطول.');
            
            // بناء أمر FFmpeg مع ترميز حي
            let cmd = `ffmpeg -i ${userConfig.input_video || 'source.mp4'}`;
            
            // تطبيق الفلاتر (LUT، تعديلات الألوان، إلخ)
            if (userConfig.applied_lut) {
                cmd += ` -vf "lut3d=${userConfig.applied_lut}"`;
            }
            
            if (userConfig.color_adjustments) {
                const adj = userConfig.color_adjustments;
                let filter = '';
                if (adj.brightness !== undefined) filter += ` brightness=${adj.brightness/100 + 1}`;
                if (adj.contrast !== undefined) filter += ` contrast=${adj.contrast/100 + 1}`;
                if (adj.saturation !== undefined) filter += ` saturation=${adj.saturation/100 + 1}`;
                if (filter) {
                    cmd += ` -vf "${filter.trim()}"`;
                }
            }
            
            // إضافة الصوت
            if (userConfig.audio_track) {
                cmd += ` -i ${userConfig.audio_track} -c:v libx264 -c:a aac`;
            } else {
                cmd += ` -c:v libx264 -c:a aac`;
            }
            
            cmd += ` output_${Date.now()}.mp4`;
            
            decision.command = cmd;
            decision.estimated_time = 2.5; // ثوانٍ (ترميز حي)
            decision.export_mode = 'live_encoding';
            
            console.log(`[KnowledgeRouting] الأمر المخصص: ${cmd}`);
            
            return decision;
        }
    }

    // ============================================================
    // 4. تنفيذ الأمر (محاكاة أو حقيقي)
    // ============================================================
    function executeCommand(decision) {
        return new Promise(function(resolve) {
            console.log('[KnowledgeRouting] بدء تنفيذ الأمر:', decision.command);
            
            // محاكاة وقت التنفيذ
            const estimatedTime = decision.estimated_time || 0.3;
            const timeMs = estimatedTime * 1000;
            
            setTimeout(function() {
                console.log(`[KnowledgeRouting] ✅ تم التنفيذ خلال ${estimatedTime} ثانية.`);
                resolve({
                    success: true,
                    output: `output_${Date.now()}.mp4`,
                    time: estimatedTime,
                    mode: decision.export_mode
                });
            }, timeMs);
        });
    }

    // ============================================================
    // 5. واجهة المستخدم للحصول على القوالب المتاحة
    // ============================================================
    function getAvailableTemplates() {
        const result = [];
        for (const [key, template] of Object.entries(KNOWLEDGE_BASE.templates)) {
            result.push({
                id: key,
                name: template.description,
                preset_id: template.preset_id,
                lut: template.lut,
                audio: template.audio_track,
                estimated_time: template.estimated_time,
                isInRAM: ramDiskCache[key] ? ramDiskCache[key].loaded : false
            });
        }
        return result;
    }

    // ============================================================
    // 6. تهيئة النظام (تحميل القوالب)
    // ============================================================
    function initialize() {
        console.log('[KnowledgeRouting] تهيئة نظام التوجيه الذكي...');
        loadTemplatesToRAM('4K');
        console.log('[KnowledgeRouting] ✅ النظام جاهز.');
        return true;
    }

    // ============================================================
    // 7. الواجهة العامة (API)
    // ============================================================
    return {
        initialize,
        routeRequest,
        executeCommand,
        getAvailableTemplates,
        loadTemplatesToRAM,
        getKnowledgeBase: function() { return KNOWLEDGE_BASE; }
    };

})();

window.KnowledgeRoutingEngine = KnowledgeRoutingEngine;

console.log('✅ [miraco] knowledge_routing_engine.js (نظام التوجيه الذكي) تم تحميله.');