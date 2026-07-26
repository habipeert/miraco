const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// 1. مسارات الفلاتر الحقيقية حسب هيكلة مشروعك
const BASE_EXPORTED = path.join(__dirname, 'assets', 'exported_filters');
const BLEND_DIR = path.join(BASE_EXPORTED, 'blend_system');
const OVERLAYS_DIR = path.join(BASE_EXPORTED, 'overlays');

// 2. مسارات الهدف داخل مجلد public الخاص بـ Firebase
const PUBLIC_BLEND_DIR = path.join(__dirname, 'public', 'assets', 'exported_filters', 'blend_system');
const PUBLIC_OVERLAYS_DIR = path.join(__dirname, 'public', 'assets', 'exported_filters', 'overlays');

const BATCH_SIZE = 50;

// دالة مساعدة لنسخ المجلدات والمحتويات
function copyFolderRecursiveSync(source, target) {
    if (!fs.existsSync(target)) {
        fs.mkdirSync(target, { recursive: true });
    }
    if (fs.lstatSync(source).isDirectory()) {
        const files = fs.readdirSync(source);
        files.forEach((file) => {
            const curSource = path.join(source, file);
            if (fs.lstatSync(curSource).isDirectory()) {
                copyFolderRecursiveSync(curSource, path.join(target, file));
            } else {
                fs.copyFileSync(curSource, path.join(target, file));
            }
        });
    }
}

async function startDeployment() {
    try {
        console.log("🔍 الفحص والتأكد من المسارات...");

        // التأكد من وجود مجلد الفلاتر الرئيسي
        if (!fs.existsSync(OVERLAYS_DIR)) {
            console.error(`❌ لم يتم العثور على مجلد الفلاتر في المسار:\n${OVERLAYS_DIR}`);
            return;
        }

        // إنشاء المجلدات المطلوبة في public
        if (!fs.existsSync(PUBLIC_OVERLAYS_DIR)) {
            fs.mkdirSync(PUBLIC_OVERLAYS_DIR, { recursive: true });
        }

        // --- الخطوة الأولى: نقل مجلد blend_system أولاً ---
        if (fs.existsSync(BLEND_DIR)) {
            console.log("\n📦 [الدفعة الخاصة] جاري تجهيز ونقل مجلد blend_system...");
            copyFolderRecursiveSync(BLEND_DIR, PUBLIC_BLEND_DIR);
            console.log("⬆️  جاري رفع blend_system إلى Firebase...");
            execSync('npx firebase deploy --only hosting', { stdio: 'inherit' });
            console.log("✅ تم رفع مجلد blend_system بنجاح!");
        }

        // --- الخطوة الثانية: تقسيم ورفع الـ 650 فلتر في overlays ---
        const overlayFiles = fs.readdirSync(OVERLAYS_DIR);
        const totalFiles = overlayFiles.length;
        const totalParts = Math.ceil(totalFiles / BATCH_SIZE);

        console.log(`\n📦 إجمالي فلاتر overlays: ${totalFiles} فلتر.`);
        console.log(`🚀 سيتم تقسيم رفع overlays إلى ${totalParts} جزءاً...`);

        for (let i = 0; i < totalFiles; i += BATCH_SIZE) {
            const partNumber = Math.floor(i / BATCH_SIZE) + 1;
            const currentBatch = overlayFiles.slice(i, i + BATCH_SIZE);

            console.log(`\n--------------------------------------------------`);
            console.log(`📂 [الجزء ${partNumber} من ${totalParts}] جاري نسخ ${currentBatch.length} فلتر من overlays...`);

            for (const file of currentBatch) {
                const srcFile = path.join(OVERLAYS_DIR, file);
                const destFile = path.join(PUBLIC_OVERLAYS_DIR, file);
                
                if (fs.lstatSync(srcFile).isFile()) {
                    fs.copyFileSync(srcFile, destFile);
                } else if (fs.lstatSync(srcFile).isDirectory()) {
                    copyFolderRecursiveSync(srcFile, destFile);
                }
            }

            console.log(`⬆️  جاري رفع الجزء ${partNumber} إلى Firebase...`);
            execSync('npx firebase deploy --only hosting', { stdio: 'inherit' });
            console.log(`✅ تم رفع الجزء ${partNumber} بنجاح!`);
        }

        console.log(`\n🎉 اكتمل رفع جميع المجلدات والفلاتر بنجاح 100%!`);

    } catch (error) {
        console.error(`\n❌ حدث خطأ أثناء العملية:`, error.message);
    }
}

startDeployment();