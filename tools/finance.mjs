// أداة قسم التوجيه المالي والإداري: بتحدّث نوافذ الباب (finance.json) كل ساعتين.
// قاعدة أساسية: مفيش اختراع محتوى. المستجدات بتتفلتر من news.json اللي البوابة بتجمعه من مصادر مقروءة،
// والمصادر الرسمية لكل باب بتتفحص وبيتسجل حالتها (مقروء / محجوب للقراءة الآلية / مقفول).
import { readFile, writeFile } from 'node:fs/promises';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const MAX_AGE_DAYS = 14;
const PER_BAB = 3;

const KEYWORDS = {
  decisions: ['قرار', 'نشرة', 'نشرات', 'كتاب دوري', 'تعليمات', 'لائحة', 'وزاري'],
  fees: ['رسوم', 'مصروفات', 'سداد', 'قسط', 'أقساط', 'تحصيل', 'إيصال'],
  pay: ['حافز', 'حوافز', 'مرتب', 'رواتب', 'بدل', 'إجازة', 'إجازات', 'حصص', 'أجر'],
  custody: ['عهدة', 'عهد', 'مخزن', 'مخازن', 'جرد', 'استهلاك', 'أصناف'],
  fund: ['صندوق', 'حسابات', 'توريد', 'إيراد', 'خزينة', 'مشروعات'],
  procurement: ['مشتريات', 'مناقصة', 'مناقصات', 'ممارسة', 'عقد', 'مورد'],
  visits: ['تفتيش', 'زيارة', 'زيارات', 'توجيه مالي', 'متابعة'],
  legal: ['نيابة', 'تحقيق', 'تحقيقات', 'مخالفة', 'مخالفات', 'جزاء', 'شكوى'],
  forms: ['نموذج', 'نماذج', 'استمارة', 'استمارات', 'ملف', 'إكسل'],
  governance: ['حوكمة', 'لجنة', 'لجان', 'مخاطر', 'صلاحيات']
};

const norm = (s) => String(s || '').replace(/[إأآا]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();

async function readJson(path, fallback) {
  try { return JSON.parse(await readFile(path, 'utf8')); } catch { return fallback; }
}

async function head(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 15000);
  try {
    const r = await fetch(url, { headers: { 'user-agent': UA, 'accept-language': 'ar,en;q=0.8' }, redirect: 'follow', signal: ctrl.signal });
    return { status: r.status >= 200 && r.status < 400 ? 'ok' : (r.status === 403 ? 'blocked' : 'dead'), code: r.status };
  } catch (e) {
    return { status: 'dead', code: 0, error: String(e.message || e) };
  } finally { clearTimeout(t); }
}

function pickUpdates(items, words) {
  const now = Date.now();
  const w = words.map(norm);
  const out = [];
  for (const it of items) {
    const title = norm(it.title || '');
    if (!title || !w.some((k) => title.includes(k))) continue;
    const ts = it.date ? Date.parse(it.date) : NaN;
    if (!isNaN(ts) && (now - ts) / 86400000 > MAX_AGE_DAYS) continue;
    if (out.some((x) => x.url === it.url)) continue;
    out.push({ t: it.title, url: it.url, date: it.date || null, src: it.source || '' });
    if (out.length >= PER_BAB) break;
  }
  return out;
}

const finance = await readJson('finance.json', null);
if (!finance || !Array.isArray(finance.babs)) {
  console.error('finance.json مش موجود أو شكله غلط');
  process.exit(1);
}
const news = await readJson('news.json', { items: [] });
const items = Array.isArray(news.items) ? news.items : [];

// 1) نوافذ المستجدات لكل باب
for (const b of finance.babs) {
  const words = KEYWORDS[b.id] || [];
  b.updates = words.length ? pickUpdates(items, words) : [];
}

// 2) فحص المصادر الرسمية (لينكات البوابات بس، مش لينكات البوابة الداخلية)
const urls = [...new Set(finance.babs.flatMap((b) => (b.links || []).map((l) => l.url))
  .filter((u) => /^https?:/.test(u)))];
const status = [];
for (const u of urls) {
  const r = await head(u);
  const note = r.status === 'ok' ? 'مقروء' : (r.status === 'blocked' ? 'بيرفض القراءة الآلية (بيتفتح من المتصفح)' : 'مش بيفتح من السيرفر');
  status.push({ url: u, status: r.status, code: r.code, note, checkedAt: new Date().toISOString() });
}
finance.sourceStatus = status;
finance.generatedAt = new Date().toISOString();
finance.version = (finance.version || 1);

const before = JSON.stringify({ b: (await readJson('finance.json', {})).babs, s: (await readJson('finance.json', {})).sourceStatus });
const after = JSON.stringify({ b: finance.babs, s: finance.sourceStatus });
if (before === after) {
  console.log('مفيش تغيير في نوافذ الأبواب');
  process.exit(0);
}
await writeFile('finance.json', JSON.stringify(finance, null, 2) + '\n', 'utf8');
const total = finance.babs.reduce((n, b) => n + (b.updates ? b.updates.length : 0), 0);
console.log(`اتحدثت نوافذ ${finance.babs.length} باب، ومستجدات ${total}، ومصادر ${status.length}`);
