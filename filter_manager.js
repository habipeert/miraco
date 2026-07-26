/**
 * 🎬 filter_manager.js
 * المدير المركزي لإدارة واستدعاء كافة الفلاتر الـ 650
 */

// 1. تعريف المسارات الأساسية للنظام
const BASE_PATH = './assets/exported_filters';
const OVERLAYS_PATH = `${BASE_PATH}/overlays`;
const BLEND_LAYER_PATH = `${BASE_PATH}/blend_system/universal_light_blend.png`;

// 2. تصنيف النطاقات والفئات لجميع الـ 650 فلتر
const FILTER_CATEGORIES = [
  { min: 1,   max: 100, category: 'Warm & Cinematic',    tag: 'دافئ وسينمائي' },
  { min: 101, max: 200, category: 'Cool & Cyberpunk',     tag: 'بارد وسايبربانك' },
  { min: 201, max: 300, category: 'Vintage & Retro',      tag: 'كلاسيكي ورترو' },
  { min: 301, max: 400, category: 'Vibrant & Neon',       tag: 'حيوي ونيون' },
  { min: 401, max: 500, category: 'Pastel & Soft Mood',   tag: 'باستيل وهادئ' },
  { min: 501, max: 600, category: 'Dark & Dramatic',      tag: 'داكن ودرامي' },
  { min: 601, max: 650, category: 'Masterpiece Collection', tag: 'المجموعة الختامية' }
];

// 3. كلاس مدير الفلاتر الشامل
class FilterManager {
  constructor() {
    this.totalCount = 650;
    this.universalBlendLayer = BLEND_LAYER_PATH;
    this.registry = this._generateRegistry();
  }

  /**
   * بناء سجل البيانات لـ 650 فلتر وتعيين المسارات الدقيقة لكل فلتر
   */
  _generateRegistry() {
    const filters = {};

    for (let id = 1; id <= this.totalCount; id++) {
      // تحديد الفئة بناءً على رقم الفلتر
      const categoryMatch = FILTER_CATEGORIES.find(c => id >= c.min && id <= c.max) || {
        category: 'General',
        tag: 'عام'
      };

      filters[id] = {
        id: id,
        name: `Filter_${id}`,
        // المسار المباشر لطبقة الفلتر الشفافة داخل مجلد assets
        overlayPath: `${OVERLAYS_PATH}/overlay_${id}.png`,
        // المسار المباشر لطبقة التفاعل الضوئي الموحدة
        blendLayerPath: this.universalBlendLayer,
        category: categoryMatch.category,
        categoryTag: categoryMatch.tag,
        // إعدادات الدمج الافتراضية للواجهة
        defaultBlendMode: 'screen',
        defaultOpacity: 0.85
      };
    }

    return filters;
  }

  // -------------------------------------------------------------
  // ⚙️ وظائف الاستدعاء والاستعلام (API)
  // -------------------------------------------------------------

  /**
   * الحصول على مسار فلتر محدد مباشرة بركمه (1 - 650)
   * @param {number|string} filterId 
   */
  getFilterPath(filterId) {
    const id = Number(filterId);
    if (this.registry[id]) {
      return this.registry[id].overlayPath;
    }
    console.warn(`⚠️ [filter_manager]: الفلتر رقم (${filterId}) غير موجود. المدى المتاح من 1 إلى 650.`);
    return null;
  }

  /**
   * جلب كائن الفلتر الكامل بما يحتويه من إعدادات ومسارات
   * @param {number|string} filterId 
   */
  getFilterById(filterId) {
    const id = Number(filterId);
    if (this.registry[id]) {
      return this.registry[id];
    }
    console.warn(`⚠️ [filter_manager]: الفلتر رقم (${filterId}) غير موجود.`);
    return null;
  }

  /**
   * جلب قائمة بكل الفلاتر الـ 650 دفعة واحدة
   */
  getAllFilters() {
    return Object.values(this.registry);
  }

  /**
   * جلب الفلاتر التابعة لفئة معينة
   * @param {string} categoryName 
   */
  getFiltersByCategory(categoryName) {
    return Object.values(this.registry).filter(
      item => item.category.toLowerCase() === categoryName.toLowerCase()
    );
  }

  /**
   * جلب نطاق معين من الفلاتر (مثلاً من 601 إلى 650)
   * @param {number} startId 
   * @param {number} endId 
   */
  getFiltersRange(startId, endId) {
    return Object.values(this.registry).filter(
      item => item.id >= startId && item.id <= endId
    );
  }

  /**
   * مسار طبقة الإضاءة والتفاعل الموحدة
   */
  getUniversalBlendPath() {
    return this.universalBlendLayer;
  }
}

// تصدير كائن أحادي جاهز للاستخدام مباشرة في كود منصتك
export const filterManager = new FilterManager();
export default filterManager;