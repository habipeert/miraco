// ================================================================
// miraco - templates_loader.js
// الوظيفة: ربط واجهة templates.html مع منطق التطبيق
// ================================================================

(function() {
    'use strict';

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initTemplates);
    } else {
        initTemplates();
    }

    function initTemplates() {
        console.log('📦 [miraco] templates_loader: تهيئة واجهة القوالب...');

        // ربط جميع بطاقات القوالب
        const templateCards = document.querySelectorAll('.template-card');
        templateCards.forEach(card => {
            const templateName = card.dataset.template;
            const applyBtn = card.querySelector('.apply-badge');

            card.addEventListener('click', function(e) {
                if (e.target.classList.contains('apply-badge')) return;
                if (templateName) {
                    applyTemplate(templateName);
                }
            });

            if (applyBtn) {
                applyBtn.removeAttribute('onclick');
                applyBtn.addEventListener('click', function(e) {
                    e.stopPropagation();
                    if (templateName) {
                        applyTemplate(templateName);
                    }
                });
            }
        });

        // دالة تطبيق القالب
        function applyTemplate(templateName) {
            console.log(`📁 [miraco] تطبيق القالب: ${templateName}`);

            const templateSettings = {
                travel: {
                    name: 'سفر ومغامرات',
                    description: 'إضاءة دافئة، حركة بطيئة',
                    settings: { temperature: 30, contrast: 10, vibrance: 20, bakedLight: 80 }
                },
                drama: {
                    name: 'دراما سينمائية',
                    description: 'تباين عالٍ، ظلال ناعمة',
                    settings: { contrast: 40, shadows: -20, highlights: 20, softShadows: 80 }
                },
                action: {
                    name: 'أكشن وخيال',
                    description: 'ألوان مشبعة، حركة سريعة',
                    settings: { saturation: 30, vibrance: 40, sharpness: 70, motionBlur: 30 }
                },
                nature: {
                    name: 'طبيعة وثائقية',
                    description: 'ألوان محايدة، تفاصيل دقيقة',
                    settings: { saturation: -10, clarity: 30, sharpness: 50, grain: 10 }
                },
                wedding: {
                    name: 'حفلات زفاف',
                    description: 'ألوان ناعمة، إضاءة ذهبية',
                    settings: { temperature: 20, saturation: 5, highlights: 15, vignette: 30 }
                },
                gaming: {
                    name: 'ألعاب فيديو',
                    description: 'تباين عالٍ، ألوان حيوية',
                    settings: { contrast: 30, saturation: 25, vibrance: 30, sharpness: 60 }
                }
            };

            const template = templateSettings[templateName];
            if (!template) {
                alert(`❌ القالب "${templateName}" غير موجود.`);
                return;
            }

            alert(`✅ تم تطبيق قالب "${template.name}": ${template.description}`);

            const settings = template.settings;
            let appliedCount = 0;
            for (let key in settings) {
                if (AdjustmentProcessor.setValue(key, settings[key])) {
                    appliedCount++;
                }
            }
            console.log(`📋 [miraco] تم تطبيق ${appliedCount} إعداد من قالب "${template.name}"`);

            StateManager.updateState({
                currentQuality: '1080p'
            });

            console.log(`🔧 [miraco] الإعدادات جاهزة. اضغط "تطبيق الظبط" في لوحة الظبط لتفعيلها.`);
        }

        console.log('✅ [miraco] templates_loader: تم التهيئة الكاملة.');
    }
})();