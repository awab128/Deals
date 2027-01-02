/* Deals site: the list pages (index.html, hot.html, discounts.html) and the deal pages (d/<SKU>.html),
 * in Arabic (site root) and English (en/). The page's <html lang> picks the language.
 *
 * deals.js sets window.__DEALS__ = {meta: {updated, name, tg, x, fb, count, ...}, deals: [deal, ...]}, one deal:
 *   id SKU · s store ('a' Amazon, 'n' Noon) · t title · k product type in Arabic · e emoji · c category (Arabic, the key)
 *   ce category in English · b brand · p price now · w "before" price · ws / we whose "before" price it is (ar / en)
 *   pct % off · sv riyals saved · f price with a code/coupon · fh 'كود' | 'كوبون' · r rating · rc reviews · img / big image
 *   u store link · o when the price was seen · fs deal since (or posted at) · low lowest in N days · lw 'ours' | 'store'
 *   tags [verified, low, fast, official, choice, code, top, event, flash] · ab / abe about-the-product lines (AI) · tl / tle facts lines · cl / cle code lines · cd codes
 *   bq bought this often last month (50+) · hb 1 a household thing · sn the seasons it belongs to (seasons.py)
 *   sc score · post {at, tg, fb} · end ended at · h price history [[unix day, price], ...]
 */
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const EN = document.documentElement.lang === 'en';
  const ROOT = document.body.dataset.root || '';             // back to the site's root (deals.js, assets)
  const LROOT = ROOT + (EN ? 'en/' : '');                    // this language's pages
  const PAGE = document.body.dataset.page;
  const PER = [15, 30, 60, 100];                              // deals per page the visitor can pick

  // ---- visit and click counts, for the owner only (GoatCounter: a private dashboard, no cookies) ----------
  // Off until config.json > website > goatcounter is set. Nothing is loaded from other servers: one small
  // request per page view or click. Open any page with ?notrack=1 on your own phone/PC so your own visits
  // don't count (?track=1 counts them again).
  const GC = document.body.dataset.gc || '';
  const qs0 = new URLSearchParams(location.search);
  try {
    if (qs0.get('notrack') === '1') localStorage.setItem('skipgc', 't');
    if (qs0.get('track') === '1') localStorage.removeItem('skipgc');
  } catch (e) { /* private window */ }
  function stat(path, title, event) {
    let skip = false;
    try { skip = localStorage.getItem('skipgc') === 't'; } catch (e) { /* private window */ }
    if (!GC || skip || location.protocol === 'file:' || /^(localhost|127\.|\[::1\])/.test(location.hostname)) return;
    const q = new URLSearchParams({ p: path, t: (title || '').slice(0, 150), s: `${screen.width},${screen.height},${devicePixelRatio || 1}`,
      rnd: Math.random().toString(36).slice(2) });
    if (event) q.set('e', 'true'); else if (document.referrer) q.set('r', document.referrer.split(/[?#]/)[0]);      // the page, not what was typed or given there
    const url = `${GC}?${q}`;
    try { if (navigator.sendBeacon && navigator.sendBeacon(url)) return; } catch (e) { /* fall back to an image */ }
    new Image().src = url;
  }
  stat(location.pathname, document.title);
  // clicks: "buy" buttons (which store, which product), join buttons and share buttons
  document.addEventListener('click', ev => {
    const a = ev.target.closest('a');
    if (!a) return;
    const rel = a.getAttribute('rel') || '', href = a.href || '';
    if (/\bsponsored\b/.test(rel)) {
      const fav = (a.closest('.card') || document).querySelector('[data-fav]');
      const store = /amazon\./.test(href) ? 'amazon' : 'noon';
      stat(`click/buy/${store}/${fav ? fav.dataset.fav : 'deal'}`, (a.closest('.card')?.querySelector('.title') || $('h1'))?.textContent, true);
    } else if (a.closest('.share')) {
      stat(`click/share/${/wa\.me/.test(href) ? 'whatsapp' : /t\.me/.test(href) ? 'telegram' : 'x'}`, document.title, true);
    } else if (/^https:\/\/t\.me\//.test(href)) stat('click/join/telegram', document.title, true);
    else if (/^https:\/\/(x|twitter)\.com\//.test(href)) stat('click/join/x', document.title, true);
    else if (/facebook\.com\//.test(href)) stat('click/join/facebook', document.title, true);
  }, true);

  // ---- words --------------------------------------------------------------------------------------
  const T = EN ? {
    store: { a: 'Amazon', n: 'noon' }, sar: 'SAR', months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    now: 'just now', yesterday: 'yesterday',
    ago: (n, unit) => `${n} ${unit}${n === 1 ? '' : 's'} ago`, units: ['minute', 'hour', 'day'],
    days: n => `${n} day${n === 1 ? '' : 's'}`,
    period: d => d >= 365 ? 'in a year' : d >= 90 ? 'in 3 months' : `in ${d} days`,
    copyFail: "Couldn't copy, please copy it by hand", linkCopied: 'Deal link copied', codeCopied: c => `Code ${c} copied`,
    shareText: (d, price, store) => `${d.t.slice(0, 90)}\n${price} SAR on ${store}`,
    favAdded: 'Added to favourites ♥', favRemoved: 'Removed from favourites',
    tagLow: p => `📉 Lowest price ${p}`, verified: '✅ Confirmed drop', fast: '⚡ Fast delivery', top: '🏆 Best seller',
    bought: n => `🛒 ${n}+ bought last month`, soldBy: s => `🏪 Sold by ${s}`, choice: "👍 Amazon's Choice", event: '🛍 Sale event', flash: '⚡ Flash deal',
    glitch: '⚠️ Possible price error', glitchBig: '⚠️ Big price drop',
    glitchTitle: '⚠️ This price may be a mistake',
    glitchLine: (p, ref) => `It is ${p}% below its usual price of ${ref} SAR, from our own price tracking.`,
    glitchWarn: 'The store may fix the price or cancel the order at any moment. Check the price and the seller on the store page before you pay.',
    glitchEmpty: 'No price glitches right now', glitchEmptyTip: 'We check prices every couple of hours. When a price falls far below its usual price, it shows up here.',
    fromChannel: '📣 Posted', withHow: (price, how) => `✂️ ${price} SAR with ${how === 'كوبون' ? 'coupon' : 'code'}`,
    withBank: (price, bank) => `💳 ${price} SAR with ${bank ? bank + ' bank' : 'a bank'} card`,
    save: v => `Save ${v} SAR`, seenAt: 'When we checked the price', seeNow: 'See the price now', orderFrom: s => `Buy on ${s}`,
    fav: 'Save this deal', share: 'Share this deal',
    updated: a => `Updated automatically · last update ${a}`, footUpdated: d => `Deals last updated: ${d}`,
    quick: { all: '🔥 All deals', posted: '📣 Posted in our channel', verified: '✅ Confirmed drop', low: '📉 Lowest price',
      half: '💥 50% off or more', code: '🏷 With a code or coupon', fast: '⚡ Fast delivery', new: '🆕 New today',
      u100: '💸 Under 100 SAR', u300: '💰 Under 300 SAR', top: '⭐ Rated 4.5+', fav: '♥ Favourites', great: '🟢 Great price' },
    grade: { great: '🟢 Great price', good: '🟡 Good price', normal: '⚪ Normal price' },
    sale: { live: 'Live now', see: n => `See all ${n} deals →`, limited: '⏰ Limited time', last: '⏰ Last day!',
      tomorrow: '⏰ Ends tomorrow', days: n => `⏰ Ends in ${n} days`, deals: n => `🔥 ${n} deals`,
      banks: 'Bank offers on top of the deal price', codes: 'Extra codes on selected products',
      off: p => `${p}% off`, cards: c => c ? `with ${c}` : 'with bank cards', max: v => `max ${v} SAR`, min: v => `orders from ${v} SAR`,
      code: 'Code', tapBank: 'Tap to see the deals that take it', bankOn: c => `Deals with code ${c}`, bankOff: 'Showing all deals',
      title: s => s.name === s.name.replace(/[^0-9.]/g, '') ? `${s.name} Sale` : `${s.name} Deals` },
    watch: '🔔 Tell me when the price drops', watchNote: 'Opens Telegram. We message you when it gets cheaper. Free, and you can stop it any time.',
    gradeWhy: (days, usual) => `From our own price tracking over ${days} days: its usual price is ${usual} SAR.`,
    all: 'All', allCats: 'All categories',
    stats: ['live deals', 'biggest discount', 'biggest saving', 'posted in our channel'],
    emptyTitle: 'No deals match these filters', savedEmpty: 'No saved deals yet', emptyFav: 'Tap ♥ on any deal to keep it here.',
    emptyTip: 'Try clearing the search or loosening the filters.', resetAll: 'Clear all filters',
    count: (n, q) => `${n} deal${n === '1' ? '' : 's'}${q ? ` for “${q}”` : ''}`,
    filters: 'Filters', minPct: 'Minimum discount', anyPct: 'Any', price: 'Price (SAR)', from: 'from', to: 'to',
    minPrice: 'Lowest price', maxPrice: 'Highest price', r4: '4 stars and up only', showEnded: 'Show deals that ended',
    apply: 'Show results', clear: 'Clear', close: 'Close',
    loadFail: "Couldn't load the deals", loadTip: 'Check your connection and refresh the page.', fresh: 'New deals just arrived ✨',
    chartLabel: (a, b) => `Price from ${a} to ${b}`,
    chartNote: (hi, lo, days) => `Highest price we saw ${hi} SAR · lowest ${lo} SAR · over ${days}`,
    statusEnded: 'Deal ended: the price went back up', statusGone: 'No longer on our list, check the price',
    statusOn: 'In stock when checked', statusChecked: 'Price checked', statusStockOut: 'Out of stock when checked',
    statusLocation: 'Check availability for your delivery area', statusExpired: 'Check the current price at the store',
    rating: 'Rating', ratingOf: (r, n) => `⭐ ${r}${n ? ` from ${n} reviews` : ''}`,
    storeL: 'Store', category: 'Category', postedAt: 'We posted it', since: 'Current price since',
    postTg: 'The Telegram post', postFb: 'The Facebook post', codesTitle: '🏷 Codes and extra offers', copyCode: 'Copy code',
    aboutTitle: 'About this product', whyTitle: 'Why this deal is worth it', verifiedLine: p => `✅ We tracked the price ourselves: down ${p}% from its usual price`,
    claimLine: (p, who) => `🏷 ${p}% off compared with ${who}`, crumbs: 'Breadcrumb', allDeals: 'All deals',
    beforePrice: who => `Before the discount: ${who}`, youSave: v => `✅ You save ${v} SAR`,
    stamp: (d, a) => `🕒 Price checked: ${d} (${a})`,
    seeNowIn: s => `See the price on ${s}`, orderNow: s => `Buy on ${s} now`, historyTitle: '📈 Its price over the last days',
    shareTitle: 'Share this deal', whatsapp: 'WhatsApp', telegram: 'Telegram', x: 'X', copyLink: 'Copy link',
    note: (s, p, w, a) => `${s} lists this product at ${p} SAR${w ? ` instead of ${w} SAR` : ''}. We checked the price ${a}, and deal prices change fast, so the final price is the one on the ${s} page. This is an affiliate link: it costs you nothing extra.`,
    msg: (d, price) => `${d.t.slice(0, 80)} for ${price} SAR`,
    railEvent: ev => `🛍 ${ev} deals`, railHot: '🔥 Hot deals right now', seeAll: 'See all →', railPrev: 'Previous deals', railNext: 'Next deals', railPause: 'Pause', railPlay: 'Play', evChip: ev => `🛍 ${ev} deals`,
    prev: '‹ Previous', next: 'Next ›', page: n => `Page ${n}`, showing: (a, b, n) => `${a}–${b} of ${n} deals`,
  } : {
    store: { a: 'أمازون', n: 'نون' }, sar: 'ريال', months: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
    now: 'الآن', yesterday: 'أمس',
    ago: (n, unit) => 'قبل ' + arCount(n, ...unit), units: [['دقيقة', 'دقيقتين', 'دقائق', 'دقيقة'], ['ساعة', 'ساعتين', 'ساعات', 'ساعة'], ['يوم', 'يومين', 'أيام', 'يوم']],
    days: n => arCount(n, 'يوم', 'يومين', 'أيام', 'يوم'),
    period: d => d >= 365 ? 'بسنة' : d >= 90 ? 'من 3 شهور' : `من ${d} يوم`,
    copyFail: 'ما قدرت أنسخ، انسخه يدويًا', linkCopied: 'تم نسخ رابط العرض', codeCopied: c => `تم نسخ الكود ${c}`,
    shareText: (d, price, store) => `${d.k ? d.k + ' — ' : ''}${d.t.slice(0, 90)}\nبـ ${price} ريال من ${store}`,
    favAdded: 'أضفناه للمفضلة ♥', favRemoved: 'شلناه من المفضلة',
    tagLow: p => `📉 أقل سعر ${p}`, verified: '✅ نزول مؤكد', fast: '⚡ توصيل سريع', top: '🏆 الأكثر مبيعًا',
    bought: n => `🛒 +${n} طلب بالشهر`, soldBy: s => `🏪 يبيعه ${s}`, choice: '👍 اختيار أمازون', event: '🛍 عرض موسم', flash: '⚡ عرض فلاش',
    glitch: '⚠️ خطأ سعر محتمل', glitchBig: '⚠️ نزول كبير بالسعر',
    glitchTitle: '⚠️ ممكن يكون هذا السعر خطأ',
    glitchLine: (p, ref) => `سعره أقل بـ ${p}٪ من سعره المعتاد ${ref} ريال حسب رصدنا.`,
    glitchWarn: 'المتجر قد يصحح السعر أو يلغي الطلب في أي لحظة. تأكد من السعر والبائع في صفحة المتجر قبل الدفع.',
    glitchEmpty: 'ما فيه أخطاء أسعار الآن', glitchEmptyTip: 'نفحص الأسعار كل ساعتين تقريبًا، وإذا نزل سعر منتج كثير عن سعره المعتاد بيظهر هنا.',
    fromChannel: '📣 من القناة', withHow: (price, how) => `✂️ ${price} ريال مع ال${how}`,
    withBank: (price, bank) => `💳 ${price} ريال ببطاقة ${bank || 'بنكية'}`,
    save: v => `وفّر ${v} ريال`, seenAt: 'وقت رصد السعر', seeNow: 'شوف السعر الآن', orderFrom: s => `اطلب من ${s}`,
    fav: 'احفظ العرض', share: 'شارك العرض',
    updated: a => `محدّث تلقائيًا · آخر تحديث ${a}`, footUpdated: d => `آخر تحديث للعروض: ${d}`,
    quick: { all: '🔥 كل العروض', posted: '📣 نشرناه بالقناة', verified: '✅ نزول مؤكد', low: '📉 أقل سعر',
      half: '💥 خصم 50٪ وأكثر', code: '🏷 مع كود أو كوبون', fast: '⚡ توصيل سريع', new: '🆕 جديد اليوم',
      u100: '💸 أقل من 100 ريال', u300: '💰 أقل من 300 ريال', top: '⭐ تقييم 4.5 وأكثر', fav: '♥ المفضلة', great: '🟢 سعر ممتاز' },
    grade: { great: '🟢 سعر ممتاز', good: '🟡 سعر جيد', normal: '⚪ سعر عادي' },
    sale: { live: 'شغالة الآن', see: n => `شوف كل عروض ${n} ←`, limited: '⏰ لفترة محدودة', last: '⏰ آخر يوم!',
      tomorrow: '⏰ ينتهي بكرة', days: n => `⏰ ينتهي بعد ${n} أيام`, deals: n => `🔥 ${n} عرض`,
      banks: 'خصومات البنوك فوق سعر العرض', codes: 'أكواد إضافية على منتجات مختارة',
      off: p => `خصم ${p}٪`, cards: c => c ? `ببطاقات ${c}` : 'ببطاقات البنك', max: v => `حد أقصى ${v} ريال`, min: v => `من ${v} ريال`,
      code: 'كود', tapBank: 'اضغط لعرض المنتجات اللي يشملها', bankOn: c => `العروض اللي يشملها كود ${c}`, bankOff: 'عرض كل العروض',
      title: s => s.title },
    watch: '🔔 نبهني إذا نزل السعر', watchNote: 'يفتح تيليجرام، ونرسل لك رسالة إذا صار أرخص. مجاني وتقدر توقفه أي وقت.',
    gradeWhy: (days, usual) => `حسب رصدنا لسعره خلال ${days} يوم، سعره المعتاد ${usual} ريال.`,
    all: 'الكل', allCats: 'كل الأقسام',
    stats: ['عرض متوفر الآن', 'أكبر خصم', 'أكبر توفير', 'نشرناه في القناة'],
    emptyTitle: 'ما لقينا عروض بهذي الفلاتر', savedEmpty: 'ما عندك عروض محفوظة', emptyFav: 'اضغط ♥ على أي عرض عشان يظهر هنا.',
    emptyTip: 'جرّب تمسح البحث أو تخفف الفلاتر.', resetAll: 'مسح كل الفلاتر',
    count: (n, q) => `${n} عرض${q ? ` لـ «${q}»` : ''}`,
    filters: 'فلاتر', minPct: 'أقل نسبة خصم', anyPct: 'أي خصم', price: 'السعر (ريال)', from: 'من', to: 'إلى',
    minPrice: 'أقل سعر', maxPrice: 'أعلى سعر', r4: 'تقييم 4 نجوم وأكثر فقط', showEnded: 'اعرض العروض اللي انتهت',
    apply: 'اعرض النتائج', clear: 'مسح', close: 'إغلاق',
    loadFail: 'ما قدرنا نحمّل العروض', loadTip: 'تأكد من الاتصال وحدّث الصفحة.', fresh: 'وصلت عروض جديدة ✨',
    chartLabel: (a, b) => `تغيّر السعر من ${a} إلى ${b}`,
    chartNote: (hi, lo, days) => `أعلى سعر رصدناه ${hi} ريال · أقل سعر ${lo} ريال · خلال ${days}`,
    statusEnded: 'انتهى العرض: السعر رجع ارتفع', statusGone: 'العرض ما عاد ضمن قائمتنا، تحقق من السعر',
    statusOn: 'متوفر وقت التحقق', statusChecked: 'السعر وقت التحقق', statusStockOut: 'نفدت الكمية وقت التحقق',
    statusLocation: 'تحقّق من التوفر في منطقة التوصيل', statusExpired: 'تحقّق من السعر الحالي في المتجر',
    rating: 'التقييم', ratingOf: (r, n) => `⭐ ${r}${n ? ` من ${n} تقييم` : ''}`,
    storeL: 'المتجر', category: 'القسم', postedAt: 'نشرناه', since: 'السعر الحالي من',
    postTg: 'المنشور في تيليجرام', postFb: 'المنشور في فيسبوك', codesTitle: '🏷 أكواد وعروض إضافية', copyCode: 'نسخ الكود',
    aboutTitle: 'عن المنتج', whyTitle: 'ليش هذا العرض يستاهل', verifiedLine: p => `✅ رصدنا السعر بأنفسنا: نزل ${p}٪ عن سعره المعتاد`,
    claimLine: (p, who) => `🏷 خصم ${p}٪ مقارنة بـ «${who}»`, crumbs: 'مسار الصفحة', allDeals: 'كل العروض',
    beforePrice: who => `السعر قبل الخصم: ${who}`, youSave: v => `✅ توفّر ${v} ريال`,
    stamp: (d, a) => `🕒 السعر وقت الرصد: ${d} (${a})`,
    seeNowIn: s => `شوف السعر الآن في ${s}`, orderNow: s => `اطلب من ${s} الآن`, historyTitle: '📈 سعره خلال الأيام الماضية',
    shareTitle: 'شارك العرض', whatsapp: 'واتساب', telegram: 'تيليجرام', x: 'إكس', copyLink: 'نسخ الرابط',
    note: (s, p, w, a) => `${s} يعرض هذا المنتج بسعر ${p} ريال${w ? ` بدل ${w} ريال` : ''}. رصدنا السعر ${a}، وأسعار العروض تتغير بسرعة، فالسعر النهائي هو اللي يظهر لك في صفحة ${s}. الرابط رابط تسويق بالعمولة: ما تدفع أي ريال زيادة.`,
    msg: (d, price) => `${d.k ? d.k + ' — ' : ''}${d.t.slice(0, 80)} بـ ${price} ريال`,
    railEvent: ev => `🛍 عروض ${ev}`, railHot: '🔥 العروض الساخنة الآن', seeAll: 'شوف الكل ←', railPrev: 'العروض السابقة', railNext: 'العروض التالية', railPause: 'إيقاف', railPlay: 'تشغيل', evChip: ev => `🛍 عروض ${ev}`,
    prev: '› السابق', next: 'التالي ‹', page: n => `صفحة ${n}`, showing: (a, b, n) => `${a}–${b} من ${n} عرض`,
  };
  function arCount(n, one, two, few, many) {
    if (n === 1) return one;
    if (n === 2) return two;
    if (n >= 3 && n <= 10) return `${n} ${few}`;
    return `${n} ${many}`;
  }
  const STORE = T.store;
  const ICON = {
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.4 2.9 4.5 6.6 4.1c2-.2 3.9.8 5.4 2.6 1.5-1.8 3.4-2.8 5.4-2.6 3.7.4 5.7 4.3 4.2 7.6C19.5 16.4 12 21 12 21Z"/></svg>',
    share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 16a3 3 0 0 0-2.4 1.2l-6.8-3.4a3 3 0 0 0 0-1.6l6.8-3.4A3 3 0 1 0 15 7l-6.8 3.4a3 3 0 1 0 0 3.2L15 17a3 3 0 1 0 3-1Z"/></svg>',
    copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3h11a2 2 0 0 1 2 2v11h-2V5H8V3Zm-3 4h10a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Zm0 2v11h10V9H5Z"/></svg>',
    wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>',
    tg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.9 4.3 18.7 19.5c-.2 1-.9 1.3-1.7.8l-4.8-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.9L18 6.6c.4-.3-.1-.5-.6-.2L6.6 13.2 1.9 11.7c-1-.3-1-1 .2-1.5L20.6 3c.9-.3 1.6.2 1.3 1.3Z"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.3L5.3 21H2.2l7.2-8.3L1.8 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z"/></svg>',
    fb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 8V6.5c0-.8.2-1.3 1.4-1.3H17V2.1A21 21 0 0 0 14.6 2C12.2 2 10.6 3.4 10.6 6v2H8v3.4h2.6V22H14V11.4h2.7L17 8h-3Z"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6.4 5 5.6 5.6L17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4 6.4 5Z"/></svg>',
  };

  // ---- a deal is never used as it came ------------------------------------------------------------
  // Whatever its source (deals.js, the live feed, the page itself), a deal passes through tidy() first: numbers
  // are numbers, choices are one of ours, links are https, anything else is dropped. Words go through esc()
  // where they are shown. So no product data can become a tag, a handler or a code link on the page.
  const num = v => typeof v === 'number' && Number.isFinite(v) ? v : undefined;
  const words = v => typeof v === 'string' ? v : undefined;
  const lines = v => Array.isArray(v) ? v.filter(x => typeof x === 'string') : undefined;
  const link = v => typeof v === 'string' && /^https:\/\/[a-z0-9]/i.test(v) ? v : undefined;
  const FIELDS = [
    [num, 'p w pct sv f bp r rc low sc gd gu gl glr gle go bk bq hb'],
    [words, 'id t k e c ce b ba m ws we fh bn bne lw ev o fs obs_kind end stock stock_at'],
    [lines, 'tags tl tle cl cle cd ab abe sn'],
    [link, 'u img big'],
    [v => ['great', 'good', 'normal'].find(x => x === v), 'gr'],
    [v => v === 'a' ? 'a' : 'n', 's'],
    [v => typeof v === 'string' && /^[a-z0-9-]{1,40}$/.test(v) ? v : undefined, 'cs'],      // category page name (cat/<cs>.html)
    [v => Array.isArray(v) ? v.filter(p => Array.isArray(p) && num(p[0]) !== undefined && num(p[1]) !== undefined) : undefined, 'h'],
    [v => v && typeof v === 'object' ? { at: words(v.at), tg: link(v.tg), fb: link(v.fb) } : undefined, 'post'],
  ].flatMap(([check, names]) => names.split(' ').map(name => [name, check]));
  function tidy(raw) {
    const d = {};
    for (const [name, check] of FIELDS) {
      const v = check(raw[name]);
      if (v !== undefined) d[name] = v;
    }
    d.t = d.t || '';
    return d;
  }

  // ---- small helpers ----------------------------------------------------------------------------
  const keep = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private window */ } },
  };
  const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
  const money = v => nf.format(v);
  const compact = n => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'k' : String(n);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const has = (d, t) => (d.tags || []).includes(t);
  const hoursSince = iso => (Date.now() - Date.parse(iso)) / 3.6e6;
  const norm = s => String(s || '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ً-ْـ]/g, '');
  const brandName = b => !b ? '' : (b.length <= 4 ? b.toUpperCase() : b.replace(/(^|\s)\S/g, c => c.toUpperCase()));
  const dealUrl = d => d._liveOnly ? `${LROOT}offer.html?id=${encodeURIComponent(d.id)}` : `${LROOT}d/${encodeURIComponent(d.id)}.html`;
  const finalPrice = d => d.f || d.p;
  const catName = d => (EN ? d.ce : d.c) || '';
  const kindName = d => EN ? d.ce : (d.k || d.c);
  // Arabic site: 'ساعة ذكية سامسونج' as the card title when we know the product type (English model under it)
  const arName = d => (!EN && d.k && d.m) ? `${d.k} ${d.ba || (d.bk ? brandName(d.b) : '')}`.trim() : '';

  function ago(iso) {
    const t = Date.parse(iso);
    if (!t) return '';
    const m = Math.max(0, Math.round((Date.now() - t) / 60000));
    if (m < 1) return T.now;
    if (m < 60) return T.ago(m, T.units[0]);
    const h = Math.round(m / 60);
    if (h < 24) return T.ago(h, T.units[1]);
    const d = Math.round(h / 24);
    return d === 1 ? T.yesterday : T.ago(d, T.units[2]);
  }
  function dateFmt(iso, withTime) {
    const d = new Date(iso);
    if (isNaN(d)) return '';
    const s = new Date(d.getTime() + 3 * 3.6e6);                    // Saudi time, no daylight saving
    let out = EN ? `${MONTHS()[s.getUTCMonth()]} ${s.getUTCDate()}` : `${s.getUTCDate()} ${MONTHS()[s.getUTCMonth()]}`;
    if (withTime) {
      const h = s.getUTCHours(), mm = String(s.getUTCMinutes()).padStart(2, '0');
      out += EN ? `, ${h % 12 || 12}:${mm} ${h < 12 ? 'AM' : 'PM'}` : `، ${h % 12 || 12}:${mm} ${h < 12 ? 'ص' : 'م'}`;
    }
    return out;
  }
  function MONTHS() { return T.months; }

  function toast(msg) {
    const t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => t.classList.remove('show'), 2200);
  }
  function copy(text, msg) {
    const done = () => toast(msg);
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, () => fallback());
    } else fallback();
    function fallback() {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast(T.copyFail); }
      ta.remove();
    }
  }
  async function share(d) {
    const url = new URL(dealUrl(d), location.href).href;
    const text = activePrice(d) ? T.shareText(d, money(finalPrice(d)), STORE[d.s]) : d.t;
    if (navigator.share) {
      try { await navigator.share({ title: kindName(d) || d.t.slice(0, 60), text, url }); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    copy(url, T.linkCopied);
  }

  // ---- favourites & theme -----------------------------------------------------------------------
  const favs = new Set(keep.get('favs', []));
  function toggleFav(id) {
    favs.has(id) ? favs.delete(id) : favs.add(id);
    keep.set('favs', [...favs]);
    $$(`[data-fav="${CSS.escape(id)}"]`).forEach(b => b.setAttribute('aria-pressed', favs.has(id)));
    toast(favs.has(id) ? T.favAdded : T.favRemoved);
    if (PAGE === 'list' && state.quick === 'fav') render();
  }
  function setupTheme() {
    const btn = $('#theme');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const cur = document.documentElement.dataset.theme
        || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      const next = cur === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) { /* private window: this visit only */ }   // read raw in <head>
    });
  }

  // On phones the header slides away while you scroll down the deals and comes back when you scroll up,
  // so the deals get the whole screen. It never hides while you type in the search box.
  function setupHeader() {
    const top = $('.top');
    if (!top) return;
    let last = scrollY, ticking = false;
    addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = scrollY, typing = document.activeElement && document.activeElement.id === 'q';
        if (y < 120 || y < last - 6 || typing) top.classList.remove('top-hide');
        else if (y > last + 6) top.classList.add('top-hide');
        last = y; ticking = false;
      });
    }, { passive: true });
  }

  // ---- cards ------------------------------------------------------------------------------------
  const NAMED = document.body.dataset.preset || '';            // this list page: '', 'popular', 'basket', 'season', 'hot'...
  function tagList(d) {
    const t = [];
    const bought = d.bq ? ['o', T.bought(money(d.bq))] : null;
    if (d.gl) t.push(['r', d.gle ? T.glitch : T.glitchBig]);
    if (bought && NAMED === 'popular') t.push(bought);         // why it is on this page
    if (d.gr === 'great') t.push(['g', T.grade.great]);
    else if (d.gr === 'good') t.push(['o', T.grade.good]);
    if (bought && NAMED !== 'popular') t.push(bought);
    if (d.low) t.push(['g', T.tagLow(T.period(d.low))]);
    if (has(d, 'verified')) t.push(['g', T.verified]);
    if (has(d, 'fast')) t.push(['b', T.fast]);
    if (has(d, 'top')) t.push(['o', T.top]);
    if (has(d, 'official')) t.push(['', T.soldBy(STORE[d.s])]);
    if (has(d, 'choice') && d.s === 'a') t.push(['', T.choice]);
    if (has(d, 'event')) t.push(['o', T.event]);
    if (has(d, 'flash')) t.push(['o', T.flash]);
    return t;
  }
  // your accounts on every card photo: a thin strip with the Telegram channel and X account (from deals.js meta)
  let MINE = null;
  function mine() {
    if (!META.updated) return '';                    // data not loaded yet: don't remember an empty strip
    if (MINE === null) {
      const bits = [];
      if (META.tg) bits.push(`<span>${ICON.tg}@${esc(META.tg)}</span>`);
      if (META.x) bits.push(`<span>${ICON.x}@${esc(META.x)}</span>`);
      MINE = bits.length ? `<span class="mine" dir="ltr">${bits.join('')}</span>` : '';
    }
    return MINE;
  }
  function card(d) {
    const href = dealUrl(d);
    const priced = activePrice(d);
    const tags = priced ? tagList(d).slice(0, 1).map(([c, x]) => `<span class="tag ${c}">${x}</span>`).join('') : '';
    return `<article class="card${d.end ? ' ended' : ''}">
<a class="media${mine() ? ' has-mine' : ''}" href="${href}" tabindex="-1" aria-hidden="true"><img src="${esc(d.img)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">
${priced && d.pct ? `<span class="off">-${d.pct}%</span>` : ''}<span class="store ${d.s}">${STORE[d.s]}</span>${d.post ? `<span class="flag">${T.fromChannel}</span>` : ''}${mine()}</a>
<div class="body">
${arName(d) ? `<a class="title ar" href="${href}">${esc(d.e)} ${esc(arName(d))}</a>
<div class="model" dir="ltr" title="${esc(d.t)}">${esc(d.m)}</div>` : `<div class="kind">${esc(d.e)} ${esc(kindName(d))}${d.b ? ` <span class="br">· ${esc(brandName(d.b))}</span>` : ''}</div>
<a class="title" href="${href}" dir="auto">${esc(d.t)}</a>`}
${priced ? `<div class="price"><span class="now">${money(d.p)}<small>${T.sar}</small></span>${d.w ? `<s>${money(d.w)}</s>` : ''}${!d.f && d.sv ? `<span class="save">${T.save(money(d.sv))}</span>` : ''}</div>
${d.f ? `<span class="withcode">${esc(T.withHow(money(d.f), d.fh))}</span>` : ''}
${d.bp ? `<span class="withbank">${esc(T.withBank(money(Math.ceil(d.bp)), EN ? d.bne : d.bn))}</span>` : ''}` : `<span class="tag o">${T.statusExpired}</span>`}
<div class="meta">${tags || '<span></span>'}<span class="seen">${d.r ? `<span class="rate">⭐ ${d.r}</span> · ` : ''}<span class="${priced ? '' : 'old'}" title="${T.seenAt}">${ago(d.o)}</span></span></div>
<div class="acts"><a class="btn btn-primary" href="${esc(d.u)}" target="_blank" rel="nofollow sponsored noopener">${priced ? T.orderFrom(STORE[d.s]) : T.seeNow}</a>
<button class="mini fav" type="button" data-fav="${esc(d.id)}" aria-pressed="${favs.has(d.id)}" aria-label="${T.fav}">${ICON.heart}</button>
<button class="mini sh" type="button" data-share="${esc(d.id)}" aria-label="${T.share}">${ICON.share}</button></div>
</div></article>`;
  }
  function wireCards(root) {
    root.addEventListener('click', ev => {
      const f = ev.target.closest('[data-fav]');
      if (f) { toggleFav(f.dataset.fav); return; }
      const s = ev.target.closest('[data-share]');
      if (s && BYID.get(s.dataset.share)) share(BYID.get(s.dataset.share));
    });
  }

  // ---- data -------------------------------------------------------------------------------------
  let BASE, OVERLAY, DATA = [], META = {}, BYID = new Map(), REMOVED = new Map(), HOT = new Set();
  let refreshing = false;
  const maxAge = () => Number(META.max_age_hours ?? 24);
  const priceExpiry = d => Date.parse(d.o) + maxAge() * 3.6e6;
  const searchExpiry = d => Date.parse(d.o) + Math.max(maxAge(), Number(META.search_keep_hours ?? 72)) * 3.6e6;
  const unavailable = d => d.stock === 'out_of_stock' || d.stock === 'location_required';
  const activePrice = d => !d.end && !unavailable(d) && d.p > 0 && Date.now() < priceExpiry(d);
  const confirmedStock = d => d.stock === 'in_stock' && hoursSince(d.stock_at) < maxAge();
  const usesLiveFeed = () => !!BASE?.meta?.live_feed_enabled && /^https?:$/.test(location.protocol);
  function nextExpiry(deals, timestamp = Date.now()) {
    let next = Infinity;
    for (const d of deals) {
      for (const time of [priceExpiry(d), searchExpiry(d), Date.parse(d.stock_at) + maxAge() * 3.6e6]) {
        if (time > timestamp && time < next) next = time;
      }
    }
    return next;
  }
  // deals.js sets window.__DEALS__: a script works opened straight from disk (file://) and on any host
  function fetchData(version) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      // List pages carry the build's data version: browsers and the CDN reuse deals.js until a new build
      // changes it. Deal pages don't (it would rewrite every page on every build): a 10-minute window,
      // the same time pages themselves are cached for.
      s.src = `${ROOT}deals.js?v=${version || document.body.dataset.dv || 'w' + Math.floor(Date.now() / 600000)}`;
      s.onload = () => { s.remove(); window.__DEALS__ ? resolve(window.__DEALS__) : reject(new Error('no data')); };
      s.onerror = () => { s.remove(); reject(new Error('could not load deals.js')); };
      document.head.appendChild(s);
    });
  }
  async function load() {
    BASE = await fetchData();
    applyData();
    if (usesLiveFeed()) await refreshData();
  }
  function applyData() {
    META = { ...BASE.meta };
    const values = new Map((BASE.deals || []).map(tidy).map(d => [d.id, d]));
    REMOVED = new Map();
    if (OVERLAY && META.live_feed_enabled) {
      const sameBase = OVERLAY.base === META.feed_base;
      const newer = (at, prior) => !prior || Date.parse(at) >= Date.parse(prior.o);
      for (const d of OVERLAY.offers.map(tidy)) {
        const old = values.get(d.id);
        if (sameBase || newer(d.o, old)) {
          values.set(d.id, { h: old?.h, ab: old?.ab, abe: old?.abe, ...d, _liveOnly: !old });
        }
      }
      for (const r of OVERLAY.removed) {
        const previous = values.get(r.id);
        const needsCheck = r.reason === 'verify' && previous?.obs_kind !== 'detail' && previous?.obs_kind !== 'manual';
        if (sameBase || needsCheck || newer(r.at, previous)) {
          values.delete(r.id);
          REMOVED.set(r.id, r.reason);
        }
      }
      if (Date.parse(OVERLAY.updated) > Date.parse(META.updated)) META.updated = OVERLAY.updated;
    }
    const all = Array.from(values.values(), d => ({ ...d, _q: norm([d.t, d.k, d.c, d.ce, d.b, STORE[d.s], d.s === 'a' ? 'amazon أمازون' : 'noon نون', d.id].join(' ')) }));
    BYID = new Map(all.map(d => [d.id, d]));
    // glitches.html lists only price glitches; the other pages leave out the glitches that only belong there (go)
    DATA = document.body.dataset.preset === 'glitch' ? all.filter(d => d.gl) : all.filter(d => !d.go);
    HOT = new Set(DATA.filter(d => activePrice(d) && hoursSince(d.fs) <= 48 && (d.pct || 0) >= 20)
      .sort((a, b) => b.sc - a.sc).slice(0, 100).map(d => d.id));
  }
  async function refreshData() {
    if (refreshing) return false;
    refreshing = true;
    try {
      if (usesLiveFeed()) {
        const signal = typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(5000) : undefined;
        const reply = await fetch(`${ROOT}live-offers.json`, { cache: 'no-cache', signal });
        if (!reply.ok) return false;
        const next = await reply.json();
        if (next?.version !== 1 || !/^[a-f0-9]{20}$/.test(next.base) || !/^[a-f0-9]{10}$/.test(next.base_version)
            || !Array.isArray(next.offers) || !next.offers.every(d => d && typeof d.id === 'string' && d.p > 0)
            || !Array.isArray(next.removed) || !next.removed.every(r => r && typeof r.id === 'string')
            || !Number.isFinite(Date.parse(next.updated))) return false;
        const stamp = Date.parse(next.updated), previousStamp = Date.parse(OVERLAY?.updated);
        if (stamp < previousStamp || (stamp === previousStamp && next.base === BASE.meta.feed_base)) return false;
        if (next.base !== BASE.meta.feed_base) {
          try {
            const data = await fetchData(next.base_version);
            if (data.meta?.feed_base === next.base) BASE = data;
          } catch (e) { /* new release still deploying: apply newer corrections to the previous base */ }
          if (next.base !== BASE.meta.feed_base && OVERLAY && next.base !== OVERLAY.base) return false;
        }
        OVERLAY = next;
      } else {
        const next = await fetchData('w' + Math.floor(Date.now() / 300000));
        if (next.meta?.updated === BASE?.meta?.updated) return false;
        BASE = next;
      }
      applyData();
      return true;
    } catch (e) {
      return false;
    } finally {
      refreshing = false;
    }
  }
  function showUpdated() {
    const el = $('#updated');
    if (el && META.updated) el.textContent = T.updated(ago(META.updated));
    const f = $('#foot-updated');
    if (f && META.updated) f.textContent = T.footUpdated(dateFmt(META.updated, true));
  }

  // ---- list pages -------------------------------------------------------------------------------
  const QUICK = [
    ['all', () => true], ['great', d => d.gr === 'great'], ['posted', d => !!d.post], ['verified', d => has(d, 'verified')], ['low', d => !!d.low],
    ['half', d => (d.pct || 0) >= 50], ['code', d => !!d.f || (d.cd || []).length > 0], ['fast', d => has(d, 'fast')],
    ['new', d => hoursSince(d.fs) <= 24], ['u100', d => finalPrice(d) < 100], ['u300', d => finalPrice(d) < 300],
    ['top', d => (d.r || 0) >= 4.5 && (d.rc || 0) >= 50], ['fav', d => favs.has(d.id)],
  ].map(([id, test]) => ({ id, test, label: T.quick[id] }));
  let EVENT = '';                                             // the store's sale event now, e.g. '11.11'
  QUICK.splice(1, 0, { id: 'ev', test: d => !!EVENT && d.ev === EVENT, get label() { return T.evChip(EVENT); } });
  const SORTS = {
    rec: (a, b) => b.sc - a.sc,
    bought: (a, b) => (b.bq || 0) - (a.bq || 0) || b.sc - a.sc,
    pct: (a, b) => (b.pct || 0) - (a.pct || 0) || b.sc - a.sc,
    sv: (a, b) => (b.sv || 0) - (a.sv || 0) || b.sc - a.sc,
    new: (a, b) => (Date.parse(b.fs) || 0) - (Date.parse(a.fs) || 0),
    cheap: (a, b) => finalPrice(a) - finalPrice(b),
    rate: (a, b) => (b.r || 0) - (a.r || 0) || (b.rc || 0) - (a.rc || 0),
    gl: (a, b) => (b.gl || 0) - (a.gl || 0) || b.sc - a.sc,                // glitches.html: furthest below its usual price
  };
  const DEFAULT = { q: '', store: 'all', cat: '', quick: 'all', sort: 'rec', min: 0, pmin: '', pmax: '', r4: false, ended: false, pg: 1, per: 30, bk: '' };
  // the other list pages: the same page with its own base filter and default order (website.on_page writes the same
  // lists into the page itself, for search engines)
  const SEASON = document.body.dataset.season || '';
  const PRESETS = {
    popular: { test: d => !!d.bq, sort: 'bought' },
    basket: { test: d => !!d.hb, sort: 'rec' },
    season: { test: d => (d.sn || []).includes(SEASON), sort: 'rec' },
    hot: { test: d => HOT.has(d.id), sort: 'rec' },        // the 100 strongest deals that started in the last 48 hours
    discounts: { test: d => (d.pct || 0) >= 50, sort: 'pct' },
    glitch: { test: d => !!d.gl, sort: 'gl', empty: true },  // price glitches (glitch.py)
  };
  const PRESET = PRESETS[NAMED] || null;
  if (PRESET) DEFAULT.sort = PRESET.sort;
  DEFAULT.cat = document.body.dataset.cat || '';           // a category page (cat/<name>.html) starts on its category
  const state = Object.assign({}, DEFAULT, { per: PER.includes(+keep.get('per', 30)) ? +keep.get('per', 30) : 30 });

  function readUrl() {
    const p = new URLSearchParams(location.search);
    for (const k of Object.keys(DEFAULT)) {
      if (!p.has(k)) continue;
      const v = p.get(k);
      state[k] = typeof DEFAULT[k] === 'boolean' ? v === '1' : typeof DEFAULT[k] === 'number' ? (+v || 0) : v;
    }
    // Shared or edited URLs must not turn an unknown (or inherited) property
    // into the sort callback and prevent the whole list from rendering.
    if (!Object.prototype.hasOwnProperty.call(SORTS, state.sort)) state.sort = DEFAULT.sort;
  }
  function writeUrl() {
    const p = new URLSearchParams();
    for (const [k, def] of Object.entries(DEFAULT)) {
      const v = state[k];
      if (v !== def && v !== '' && v !== false) p.set(k, v === true ? '1' : v);
    }
    const qs = p.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
    // the language switch keeps the same filters
    $$('a.lang').forEach(a => { a.search = qs ? '?' + qs : ''; });
  }
  function matches(d, skip) {
    if (PRESET && !PRESET.test(d)) return false;
    if (unavailable(d)) return false;
    if (!state.ended && d.end && state.quick !== 'fav') return false;
    const priced = activePrice(d);
    // Older products can be found by title while their prices remain expired.
    if (!priced && state.quick !== 'fav' && !(d.end && state.ended) &&
        (!(state.q || '').trim() || Date.now() >= searchExpiry(d))) return false;
    if (!priced && (state.min || state.pmin !== '' || state.pmax !== '' || state.bk)) return false;
    const quick = QUICK.find(x => x.id === state.quick) || QUICK[0];
    if (!quick.test(d)) return false;
    if (state.min && (d.pct || 0) < state.min) return false;
    const fp = finalPrice(d);
    if (state.pmin !== '' && fp < +state.pmin) return false;
    if (state.pmax !== '' && fp > +state.pmax) return false;
    if (state.r4 && (d.r || 0) < 4) return false;
    if (state.bk && !(d.cd || []).includes(state.bk)) return false;        // a bank tile in the sale banner
    if (skip !== 'store' && state.store !== 'all' && d.s !== state.store) return false;
    if (skip !== 'cat' && skip !== 'store' && state.cat && d.c !== state.cat) return false;
    if (state.q) {
      const words = norm(state.q).split(/\s+/).filter(Boolean);
      if (!words.every(w => d._q.includes(w))) return false;
    }
    return true;
  }
  function renderControls() {
    $('#quick').innerHTML = QUICK.filter(q => q.id !== 'fav' && (q.id !== 'ev' || EVENT))
      .map(q => `<button class="chip" type="button" data-quick="${q.id}" aria-pressed="${state.quick === q.id}">${esc(q.label)}</button>`).join('');
    if (!PRESET) {
      const saved = state.quick === 'fav';
      document.body.classList.toggle('show-saved', saved);
      $$('[data-saved-toggle], [data-feed-home]').forEach(link => {
        if (link.hasAttribute('data-saved-toggle') === saved) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });
    }
    const forStores = DATA.filter(d => matches(d, 'store'));
    const n = { all: forStores.length, a: 0, n: 0 };
    forStores.forEach(d => n[d.s]++);
    $('#stores').innerHTML = [['all', T.all], ['a', STORE.a], ['n', STORE.n]].map(([k, l]) =>
      `<button type="button" data-store="${k}" aria-pressed="${state.store === k}">${l} <span class="n">${n[k]}</span></button>`).join('');
    const cats = new Map();
    DATA.filter(d => matches(d, 'cat')).forEach(d => {
      if (d.c) cats.set(d.c, { n: (cats.get(d.c) || { n: 0 }).n + 1, e: d.e, label: catName(d) });
    });
    const list = [...cats.entries()].sort((a, b) => b[1].n - a[1].n);
    $('#cats').innerHTML = `<button class="chip" type="button" data-cat="" aria-pressed="${!state.cat}">${T.allCats}</button>` +
      list.map(([c, v]) => `<button class="chip" type="button" data-cat="${esc(c)}" aria-pressed="${state.cat === c}">${esc(v.e)} ${esc(v.label)} <span class="n">${v.n}</span></button>`).join('');
    $('#sort').value = state.sort;
    $('#per').value = String(state.per);
    const active = (state.min ? 1 : 0) + (state.pmin !== '' || state.pmax !== '' ? 1 : 0) + (state.r4 ? 1 : 0) + (state.ended ? 1 : 0);
    const badge = $('#filter-count');
    badge.hidden = !active;
    badge.textContent = active;
    const q = $('#q');
    if (q && document.activeElement !== q) q.value = state.q;
  }
  function renderStats() {
    const live = DATA.filter(activePrice);
    const best = live.reduce((m, d) => Math.max(m, d.pct || 0), 0);
    const save = live.reduce((m, d) => Math.max(m, d.sv || 0), 0);
    const posted = live.filter(d => d.post).length;
    $('#stats').innerHTML = [
      [money(live.length), T.stats[0]], [best ? `${best}%` : '—', T.stats[1]],
      [save ? `${money(save)} ${T.sar}` : '—', T.stats[2]], [money(posted), T.stats[3]],
    ].map(([b, s]) => `<div class="stat"><b>${b}</b><span>${s}</span></div>`).join('');
  }
  function render(keepPage) {
    if (!keepPage) state.pg = 1;
    const list = DATA.filter(d => matches(d)).sort((a, b) => Number(activePrice(b)) - Number(activePrice(a)) || SORTS[state.sort](a, b));
    const grid = $('#grid');
    if (!list.length && PRESET && PRESET.empty && !DATA.length) {
      grid.innerHTML = `<div class="empty"><b>${T.glitchEmpty}</b>${T.glitchEmptyTip}</div>`;
    } else if (!list.length) {
      const noSaved = state.quick === 'fav' && !DATA.some(d => favs.has(d.id));
      grid.innerHTML = `<div class="empty"><b>${noSaved ? T.savedEmpty : T.emptyTitle}</b>${noSaved ? T.emptyFav : T.emptyTip}
<p><button class="btn btn-ghost" type="button" id="reset-all">${T.resetAll}</button></p></div>`;
    } else {
      const pages = Math.max(1, Math.ceil(list.length / state.per));
      state.pg = Math.min(Math.max(1, state.pg), pages);
      grid.innerHTML = list.slice((state.pg - 1) * state.per, state.pg * state.per).map(card).join('');
    }
    const from = (state.pg - 1) * state.per + 1, to = Math.min(list.length, state.pg * state.per);
    $('#count').textContent = !list.length ? '' : list.length > state.per
      ? T.showing(money(from), money(to), money(list.length)) + (state.q ? ` · «${state.q}»` : '') : T.count(money(list.length), state.q);
    renderPager(list.length);
    renderControls();
    writeUrl();
  }
  function filtersSheet() {
    const dlg = $('#filters');
    const mins = [[0, T.anyPct], [25, '25%+'], [50, '50%+'], [70, '70%+']];
    dlg.innerHTML = `<form class="sheet-in" method="dialog">
<div class="sheet-head"><h2 id="filters-title">${T.filters}</h2><button class="icon-btn" value="cancel" aria-label="${T.close}">${ICON.close}</button></div>
<div class="sheet-body">
<fieldset><legend>${T.minPct}</legend><div class="opts">${mins.map(([v, l]) =>
      `<label><input type="radio" name="min" value="${v}" ${state.min === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>
<fieldset><legend>${T.price}</legend><div class="range">
<input name="pmin" type="number" inputmode="numeric" min="0" placeholder="${T.from}" value="${esc(state.pmin)}" aria-label="${T.minPrice}">
<span>—</span><input name="pmax" type="number" inputmode="numeric" min="0" placeholder="${T.to}" value="${esc(state.pmax)}" aria-label="${T.maxPrice}"></div></fieldset>
<label class="switch"><span>${T.r4}</span><input type="checkbox" name="r4" ${state.r4 ? 'checked' : ''}></label>
<label class="switch"><span>${T.showEnded}</span><input type="checkbox" name="ended" ${state.ended ? 'checked' : ''}></label>
</div>
<div class="sheet-foot"><button class="btn btn-primary" value="apply">${T.apply}</button><button class="btn btn-ghost" value="reset" type="submit">${T.clear}</button></div></form>`;
    // the form's submit (method="dialog" closes the sheet afterwards); the dialog's own "close"
    // event is not reliable in every browser
    const f = $('form', dlg);
    f.addEventListener('submit', ev => {
      const how = ev.submitter && ev.submitter.value;
      const el = f.elements;
      if (how === 'apply') {
        state.min = +el.min.value || 0;
        state.pmin = el.pmin.value.trim();
        state.pmax = el.pmax.value.trim();
        state.r4 = el.r4.checked;
        state.ended = el.ended.checked;
        render();
      } else if (how === 'reset') {
        Object.assign(state, { min: 0, pmin: '', pmax: '', r4: false, ended: false });
        render();
      }
    });
    dlg.showModal();
  }
  function renderPager(total) {
    const pages = Math.ceil(total / state.per), cur = state.pg, el = $('#pager');
    if (pages <= 1) { el.innerHTML = ''; return; }
    // 1 … 4 5 [6] 7 8 … 40: the first, the last and two either side of the current page
    const nums = [];
    for (let n = 1; n <= pages; n++) {
      if (n === 1 || n === pages || Math.abs(n - cur) <= 2) nums.push(n);
      else if (nums[nums.length - 1] !== '…') nums.push('…');
    }
    const btn = (n, label, extra = '') => `<button type="button" data-pg="${n}" ${extra}>${label}</button>`;
    el.innerHTML = (cur > 1 ? btn(cur - 1, T.prev, 'class="step"') : '') +
      nums.map(n => n === '…' ? '<span class="gap-dots">…</span>'
        : btn(n, n, `aria-label="${T.page(n)}"${n === cur ? ' aria-current="page"' : ''}`)).join('') +
      (cur < pages ? btn(cur + 1, T.next, 'class="step"') : '');
  }

  // ---- the row at the top: the store's current sale event (e.g. Amazon 11.11), else hot deals.
  // Swipe it, use the arrows, or let it move by itself one card at a time (it waits while you hover,
  // touch or use it, the pause button stops it, and it never moves for "reduce motion").
  let railTimer;
  function renderRail() {
    const el = $('#rail');
    if (!el || PRESET) return;                                   // the home page only
    clearInterval(railTimer);
    el.hidden = true;
    const live = DATA.filter(activePrice);
    const groups = new Map();
    live.forEach(d => { if (d.ev) groups.set(d.ev, (groups.get(d.ev) || 0) + 1); });
    EVENT = [...groups.keys()].sort((a, b) => groups.get(b) - groups.get(a)).find(ev => groups.get(ev) >= 4) || '';
    const list = (EVENT ? live.filter(d => d.ev === EVENT) : live.filter(d => HOT.has(d.id)))
      .sort((a, b) => b.sc - a.sc).slice(0, 24);
    if (list.length < 4) return;
    const see = EVENT ? `<button type="button" class="rail-all" data-quick-go="ev">${T.seeAll}</button>`
      : `<a class="rail-all" href="${LROOT}hot.html">${T.seeAll}</a>`;
    const rtl = document.documentElement.dir === 'rtl';
    const title = esc(EVENT ? T.railEvent(EVENT) : T.railHot);
    el.innerHTML = `<div class="rail-head"><h2>${title}</h2>
<div class="rail-ctl">${see}<button type="button" data-rail="prev" aria-label="${T.railPrev}">${rtl ? '›' : '‹'}</button>
<button type="button" data-rail="toggle" aria-label="${T.railPause}" aria-pressed="false">❚❚</button>
<button type="button" data-rail="next" aria-label="${T.railNext}">${rtl ? '‹' : '›'}</button></div></div>
<div class="rail-view" tabindex="0" aria-label="${title}">${list.map(card).join('')}</div>
<div class="rail-dots" aria-hidden="true"></div>`;
    el.hidden = false;
    const view = $('.rail-view', el), toggle = $('[data-rail="toggle"]', el), dots = $('.rail-dots', el);
    const sign = rtl ? -1 : 1;                                    // "forward" scrolls left in Arabic
    const step = () => { const c = $('.card', view); return c ? c.getBoundingClientRect().width + 12 : 200; };
    const pos = () => Math.abs(view.scrollLeft);
    const atEnd = () => pos() + view.clientWidth >= view.scrollWidth - 6;
    const pages = () => Math.max(1, Math.ceil((view.scrollWidth - view.clientWidth) / step()) + 1);
    function move(dir) {
      if (dir > 0 && atEnd()) view.scrollTo({ left: 0 });             // back to the first card
      else if (dir < 0 && pos() < 6) view.scrollTo({ left: sign * view.scrollWidth });
      else view.scrollBy({ left: sign * dir * step() });
    }
    function paintDots() {
      const total = pages(), n = Math.min(total, 12);
      const cur = Math.min(n - 1, Math.round((pos() / step()) * (n - 1) / Math.max(1, total - 1)));
      dots.innerHTML = Array.from({ length: n }, (_, i) => `<span class="${i === cur ? 'on' : ''}"></span>`).join('');
    }
    let paused = matchMedia('(prefers-reduced-motion: reduce)').matches, busyUntil = 0, hovering = false;
    const hold = () => { busyUntil = Date.now() + 6000; };        // someone is using it: wait a bit
    function setPaused(p) {
      paused = p;
      toggle.textContent = p ? '▶' : '❚❚';
      toggle.setAttribute('aria-label', p ? T.railPlay : T.railPause);
      toggle.setAttribute('aria-pressed', String(p));
    }
    setPaused(paused);
    el.onclick = ev => {
      const b = ev.target.closest('[data-rail]');
      if (b) {
        if (b.dataset.rail === 'toggle') setPaused(!paused);
        else { move(b.dataset.rail === 'next' ? 1 : -1); hold(); }
        return;
      }
      if (ev.target.closest('[data-quick-go]')) {
        state.quick = 'ev';
        render();
        $('.panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };
    ['touchstart', 'focusin', 'wheel'].forEach(t => view.addEventListener(t, hold, { passive: true }));
    view.addEventListener('pointerenter', () => { hovering = true; });
    view.addEventListener('pointerleave', () => { hovering = false; });
    view.addEventListener('scroll', () => requestAnimationFrame(paintDots), { passive: true });
    view.addEventListener('keydown', ev => {
      if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
      ev.preventDefault();
      hold();
      move((ev.key === 'ArrowRight') === !rtl ? 1 : -1);
    });
    railTimer = setInterval(() => {
      if (paused || hovering || document.hidden || Date.now() < busyUntil) return;
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;              // not on screen
      move(1);
    }, 3500);
    paintDots();
    wireCards(view);
    renderControls();
  }

  // ---- the store sale banner (11.11...): on while the sale is on, off when it ends (sales.py) ----
  function saleWhen(s) {
    if (!s.ends) return T.sale.limited;
    const left = Math.ceil((Date.parse(s.ends + 'T23:59:59+03:00') - Date.now()) / 864e5);
    return left <= 1 ? T.sale.last : left === 2 ? T.sale.tomorrow : left <= 11 ? T.sale.days(left - 1) : T.sale.limited;
  }
  function renderSale() {
    const el = $('#sale');
    const s = (META.sales || [])[0];
    if (!el || !s || PAGE !== 'list') return;
    const pill = st => `<span class="sale-store ${st === 'Amazon' ? 'a' : 'n'}">${STORE[st === 'Amazon' ? 'a' : 'n']}</span>`;
    const head = EN ? `<h2>✨ ${esc(T.sale.title(s))}</h2>`
      : `<h2>✨ ${esc(s.title.replace(s.name, '').trim())} <b dir="ltr">${esc(s.name)}</b></h2>`;
    const banks = (s.banks || []).map(b => {
      const terms = [b.cap ? T.sale.max(money(b.cap)) : '', b.min ? T.sale.min(money(b.min)) : ''].filter(Boolean).join(' · ');
      const who = EN ? b.who_en : b.who;
      return `<button class="sale-bank" type="button" data-bk="${esc(b.code)}" aria-pressed="${state.bk === b.code}" title="${esc(T.sale.tapBank)}">
<span class="sb-pct" dir="ltr">${money(b.pct)}%</span><span class="sb-txt"><span class="sb-row"><b>${esc(EN ? b.bank_en : b.bank)}</b>${pill(b.store)}</span>
<small>${esc(T.sale.cards(EN ? b.card_en : b.card))}${who ? ' · ' + esc(who) : ''}</small>
<span class="sb-code">${T.sale.code} <i dir="ltr">${esc(b.code)}</i></span>${terms ? `<small>${esc(terms)}</small>` : ''}</span></button>`;
    }).join('');
    const codes = (s.codes || []).map(c => `<button class="sale-code" type="button" data-copy="${esc(c.code)}"><i dir="ltr">${esc(c.code)}</i> ${T.sale.off(money(c.pct))} ${pill(c.store)}</button>`).join('');
    el.innerHTML = `<div class="sale-top"><div><span class="sale-live"><span class="dot"></span>${T.sale.live}</span>${head}
<p class="sale-meta">${(s.stores || []).map(pill).join('')}<span>${saleWhen(s)}</span><span>${T.sale.deals(money(s.count))}</span></p></div>
<button class="btn sale-go" type="button" data-sale-go>${esc(T.sale.see(s.name))}</button></div>
${banks ? `<p class="sale-h">💳 ${T.sale.banks}</p><div class="sale-banks">${banks}</div>` : ''}
${codes ? `<p class="sale-h">🏷 ${T.sale.codes}</p><div class="sale-codes">${codes}</div>` : ''}`;
    el.hidden = false;
    el.addEventListener('click', ev => {
      const go = ev.target.closest('[data-sale-go]');
      const bk = ev.target.closest('[data-bk]');
      const cp = ev.target.closest('[data-copy]');
      if (cp) { copy(cp.dataset.copy, T.codeCopied(cp.dataset.copy)); return; }
      if (go) { state.bk = ''; state.quick = 'ev'; }
      else if (bk) {
        state.bk = state.bk === bk.dataset.bk ? '' : bk.dataset.bk;
        toast(state.bk ? T.sale.bankOn(state.bk) : T.sale.bankOff);
      } else return;
      $$('[data-bk]', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.bk === state.bk));
      state.pg = 1;
      render();
      $('.panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  function setupFeedView() {
    const buttons = $$('[data-view]');
    const apply = view => {
      $('#grid').classList.toggle('feed-list', view === 'list');
      buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.view === view)));
    };
    apply(keep.get('feedView', 'grid') === 'list' ? 'list' : 'grid');
    buttons.forEach(button => button.addEventListener('click', () => {
      const view = button.dataset.view;
      keep.set('feedView', view);
      apply(view);
    }));
  }

  async function listPage() {
    readUrl();
    if (!PER.includes(state.per)) state.per = 30;
    setupFeedView();
    $('#grid').innerHTML = Array.from({ length: 8 }, () => '<div class="skel"></div>').join('');
    try { await load(); } catch (e) {
      $('#grid').innerHTML = `<div class="empty"><b>${T.loadFail}</b>${T.loadTip}</div>`;
      return;
    }
    showUpdated();
    renderStats();
    renderSale();
    renderRail();
    render(true);                                    // keep ?pg= from a shared link
    $('#quick').addEventListener('click', ev => {
      const b = ev.target.closest('[data-quick]');
      if (b) { state.quick = b.dataset.quick === state.quick && state.quick !== 'all' ? 'all' : b.dataset.quick; render(); }
    });
    $('#stores').addEventListener('click', ev => {
      const b = ev.target.closest('[data-store]');
      if (b) { state.store = b.dataset.store; state.cat = ''; render(); }
    });
    $('#cats').addEventListener('click', ev => {
      const b = ev.target.closest('[data-cat]');
      if (b) { state.cat = b.dataset.cat === state.cat ? '' : b.dataset.cat; render(); }
    });
    $('#sort').addEventListener('change', ev => { state.sort = ev.target.value; render(); });
    $('#open-filters').addEventListener('click', filtersSheet);
    const q = $('#q');
    let timer;
    q.value = state.q;
    q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { state.q = q.value.trim(); render(); }, 160); });
    q.form.addEventListener('submit', ev => {
      ev.preventDefault();
      clearTimeout(timer);
      state.q = q.value.trim();
      render();
      q.blur();
    });
    if (!PRESET) $$('[data-saved-toggle]').forEach(link => link.addEventListener('click', ev => {
      if (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return;
      ev.preventDefault();
      if (state.quick === 'fav') return;
      clearTimeout(timer);
      Object.assign(state, DEFAULT, { quick: 'fav', per: state.per });
      q.value = '';
      render();
    }));
    $('#grid').addEventListener('click', ev => {
      if (ev.target.id === 'reset-all') { Object.assign(state, DEFAULT); render(); }
    });
    wireCards($('#grid'));
    $('#pager').addEventListener('click', ev => {
      const b = ev.target.closest('[data-pg]');
      if (!b) return;
      state.pg = +b.dataset.pg;
      render(true);
      $('.panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('#per').addEventListener('change', ev => {
      state.per = +ev.target.value;
      keep.set('per', state.per);                    // remembered for the next visit
      render();
    });
    let expires = nextExpiry(DATA), lastRefresh = Date.now();
    setInterval(async () => {
      if (document.hidden) return;
      const now = Date.now();
      const expired = now >= expires;
      const due = usesLiveFeed() || now - lastRefresh >= 300000;
      let changed = false;
      if (due) {
        lastRefresh = now;
        changed = await refreshData();
      }
      showUpdated();
      if (expired || changed) {
        expires = nextExpiry(DATA);
        renderStats();
        renderRail();
        render(true);
      }
    }, 60 * 1000);
  }

  // ---- deal page --------------------------------------------------------------------------------
  function chart(pts) {
    const W = 640, H = 230, L = 74, R = 14, TOP = 18, B = 34;
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), lo = Math.min(...ys), hi = Math.max(...ys);
    const pad = (hi - lo) * 0.18 || hi * 0.06 || 1;
    const y0 = Math.max(0, lo - pad), y1 = hi + pad;
    const X = x => L + (x - x0) / ((x1 - x0) || 1) * (W - L - R);
    const Y = y => TOP + (1 - (y - y0) / ((y1 - y0) || 1)) * (H - TOP - B);
    let line = `M${X(pts[0][0]).toFixed(1)},${Y(pts[0][1]).toFixed(1)}`;
    for (let k = 1; k < pts.length; k++) line += ` H${X(pts[k][0]).toFixed(1)} V${Y(pts[k][1]).toFixed(1)}`;
    const area = `${line} V${H - B} H${X(pts[0][0]).toFixed(1)} Z`;
    const grid = [hi, (hi + lo) / 2, lo].map(v => `<line class="grid-l" x1="${L}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/>
<text x="${L - 8}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${money(Math.round(v))}</text>`).join('');
    // the picture runs left to right: without the mark an Arabic date reads 'نوفمبر 5'
    const day = n => (EN ? '' : '\u200f') + dateFmt(new Date(n * 864e5).toISOString());
    const last = pts[pts.length - 1];
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${T.chartLabel(day(x0), day(x1))}" direction="ltr">
${grid}<path class="area" d="${area}"/><path class="ln" d="${line}"/>
<circle class="now-dot" cx="${X(last[0]).toFixed(1)}" cy="${Y(last[1]).toFixed(1)}" r="6"/>
<text x="${L}" y="${H - 6}" text-anchor="start">${day(x0)}</text><text x="${W - R}" y="${H - 6}" text-anchor="end">${day(x1)}</text></svg>
<p class="chart-note">${T.chartNote(money(hi), money(lo), T.days(Math.max(1, x1 - x0)))}</p>`;
  }
  function codeRows(d) {
    // each code with what it gives and who can use it ("PRIME16 · Amazon Prime members · 3% off")
    const lines = (EN ? d.cle : d.cl) || [];
    const rx = EN ? /\b(?:code|Code)\s+([A-Za-z0-9][A-Za-z0-9-]{2,24})/ : /كود(?: الخصم)?:?\s*([A-Za-z0-9][A-Za-z0-9-]{2,24})/;
    const rows = lines.map(l => {
      const m = l.match(rx);
      if (!m) return { line: l };
      // bank offers: "💳 خصم 15٪ ببطاقات بنك البلاد — كود ALBILAD15، بحد أقصى 75 ريال" -> "خصم 15٪ ببطاقات بنك البلاد · بحد أقصى 75 ريال"
      const note = l.replace(m[0], '').replace(/\s*[—·]\s*[،,]\s*/g, ' · ').replace(/\s*[—·]\s*$/, '').replace(/^[^\p{L}\p{N}]+/u, '').replace(/[()]/g, '').replace(/\s*:\s*/g, ' · ')
        .replace(/(\s*·\s*)+/g, ' · ').replace(/^ · | · $/g, '').replace(/^For /, '').trim();
      return { code: m[1], note };
    });
    (d.cd || []).forEach(c => { if (!rows.some(r => r.code === c)) rows.push({ code: c, note: '' }); });
    return rows;
  }
  function renderDeal(d, inFeed, reason) {
    const store = STORE[d.s];
    const priced = inFeed && activePrice(d);
    const stockOut = reason === 'out_of_stock' || d.stock === 'out_of_stock';
    const areaCheck = reason === 'location_required' || d.stock === 'location_required';
    const statusText = stockOut ? T.statusStockOut : areaCheck ? T.statusLocation : d.end ? T.statusEnded
      : priced ? (confirmedStock(d) ? T.statusOn : T.statusChecked) : reason === 'gone' ? T.statusGone : T.statusExpired;
    const status = `<span class="status ${priced ? 'on' : 'off'}">${statusText}</span>`;
    const schema = $('#product-schema');
    if (schema) {
      const product = JSON.parse(schema.textContent);
      if (priced) {
        product.offers = { '@type': 'Offer', price: d.p, priceCurrency: 'SAR', url: d.u };
        if (confirmedStock(d)) product.offers.availability = 'https://schema.org/InStock';
      } else delete product.offers;
      schema.textContent = JSON.stringify(product);
    }
    const facts = [];
    if (d.r) facts.push([T.rating, T.ratingOf(d.r, d.rc ? money(d.rc) : '')]);
    facts.push([T.storeL, store]);
    if (d.c) facts.push([T.category, `${esc(d.e)} ${esc(catName(d))}`]);
    if (d.fs) facts.push([d.post ? T.postedAt : T.since, dateFmt(d.fs, true)]);
    const posted = d.post ? `<div class="posted">${d.post.tg ? `<a class="btn btn-ghost" href="${esc(d.post.tg)}" target="_blank" rel="noopener">${ICON.tg} ${T.postTg}</a>` : ''}
${d.post.fb ? `<a class="btn btn-ghost" href="${esc(d.post.fb)}" target="_blank" rel="noopener">${ICON.fb} ${T.postFb}</a>` : ''}</div>` : '';
    const url = new URL(dealUrl(d), location.href).href;
    const msg = priced ? T.msg(d, money(finalPrice(d))) : d.t;
    const rows = priced ? codeRows(d) : [];
    const codes = rows.length ? `<div class="box"><h2>${T.codesTitle}</h2><div class="codes">${rows.map(r => r.code
      ? `<div class="code"><div><b>${esc(r.code)}</b>${r.note ? `<small>${esc(r.note)}</small>` : ''}</div><button type="button" data-copy="${esc(r.code)}">${T.copyCode}</button></div>`
      : `<p class="note">${esc(r.line)}</p>`).join('')}</div></div>` : '';
    const who = EN ? d.we : d.ws;
    const about = (EN ? d.abe : d.ab) || [];
    const why = priced ? [...((EN ? d.tle : d.tl) || [])] : [];
    if (priced && has(d, 'verified') && d.pct) why.unshift(T.verifiedLine(d.pct));
    else if (priced && d.pct && who) why.unshift(T.claimLine(d.pct, who));
    const crumbs = `<nav class="crumbs" aria-label="${T.crumbs}"><a href="${LROOT}index.html">${T.allDeals}</a><span>/</span>
<a href="${LROOT}index.html?store=${d.s}">${store}</a>${d.c ? `<span>/</span><a href="${d.cs && /^[a-z0-9-]+$/.test(d.cs) ? `${LROOT}cat/${d.cs}.html` : `${LROOT}index.html?cat=${encodeURIComponent(d.c)}`}">${esc(catName(d))}</a>` : ''}</nav>`;
    $('#deal-view').innerHTML = `${crumbs}<div class="deal-grid" id="deal">
<div class="gallery"><img src="${esc(d.big || d.img)}" alt="${esc(d.t)}" referrerpolicy="no-referrer">${priced && d.pct ? `<span class="off">-${d.pct}%</span>` : ''}</div>
<div class="info">
<div class="kind">${esc(d.e)} ${esc(kindName(d))}${d.b ? ` <span class="br">· ${esc(brandName(d.b))}</span>` : ''}</div>
<h1 dir="auto">${esc(d.t)}</h1>
${status}
${priced && d.gl ? `<div class="box glitch"><h2>${T.glitchTitle}</h2><p>${T.glitchLine(d.gl, money(d.glr))}</p><p>${T.glitchWarn}</p></div>` : ''}
${priced ? `<div class="box">
<div class="bigprice"><span class="now">${money(d.p)} <small>${T.sar}</small></span>${d.w ? `<s>${money(d.w)} ${T.sar}</s>` : ''}${d.pct ? `<span class="off">-${d.pct}%</span>` : ''}</div>
${d.w && who ? `<p class="who">${esc(T.beforePrice(who))}</p>` : ''}
${d.gr ? `<p class="grade ${d.gr}"><b>${T.grade[d.gr]}</b> · ${T.gradeWhy(d.gd, money(d.gu))}</p>` : ''}
<div class="savebar">${d.sv ? `<span>${T.youSave(money(d.sv))}</span>` : ''}${d.f ? `<span class="o">${esc(T.withHow(money(d.f), d.fh))}</span>` : ''}${d.bp ? `<span class="b">${esc(T.withBank(money(d.bp), EN ? d.bne : d.bn))}</span>` : ''}</div>
<p class="stamp">${T.stamp(dateFmt(d.o, true), ago(d.o))}</p>
</div>` : ''}
<div class="cta"><a class="btn btn-primary" href="${esc(d.u)}" target="_blank" rel="nofollow sponsored noopener">${priced ? T.orderNow(store) : T.seeNowIn(store)}</a>
<button class="mini" type="button" data-fav="${esc(d.id)}" aria-pressed="${favs.has(d.id)}" aria-label="${T.fav}">${ICON.heart}</button></div>
${META.bot && priced ? `<a class="btn btn-ghost watch" href="https://t.me/${encodeURIComponent(META.bot)}?start=w_${encodeURIComponent(d.id)}" target="_blank" rel="noopener">${T.watch}</a>
<p class="watch-note">${T.watchNote}</p>` : ''}
${codes}
${about.length ? `<div class="box"><h2>${T.aboutTitle}</h2><ul class="lines about">${about.map(l => `<li dir="auto">${esc(l)}</li>`).join('')}</ul></div>` : ''}
${why.length ? `<div class="box"><h2>${T.whyTitle}</h2><ul class="lines">${why.map(l => `<li>${esc(l)}</li>`).join('')}</ul></div>` : ''}
${d.h && d.h.length >= 2 ? `<div class="box"><h2>${T.historyTitle}</h2>${chart(d.h)}</div>` : ''}
<div class="box"><div class="facts">${facts.map(([a, b]) => `<div class="fact"><span>${a}</span><b>${b}</b></div>`).join('')}</div></div>
<div class="box"><h2>${T.shareTitle}</h2><div class="share">
<a href="https://wa.me/?text=${encodeURIComponent(msg + '\n' + url)}" target="_blank" rel="noopener">${ICON.wa} ${T.whatsapp}</a>
<a href="https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${ICON.tg} ${T.telegram}</a>
<a href="https://twitter.com/intent/tweet?text=${encodeURIComponent(msg)}&url=${encodeURIComponent(url)}" target="_blank" rel="noopener">${ICON.x} ${T.x}</a>
<button type="button" data-copy-link="${esc(url)}">${ICON.copy} ${T.copyLink}</button></div>${posted ? `<div class="gap">${posted}</div>` : ''}</div>
${priced ? `<p class="note">${esc(T.note(store, money(d.p), d.w ? money(d.w) : '', ago(d.o)))}</p>` : ''}
</div></div>
<div class="sticky-cta">${priced ? `<span class="p">${money(finalPrice(d))} ${T.sar}</span>` : ''}<a class="btn btn-primary" href="${esc(d.u)}" target="_blank" rel="nofollow sponsored noopener">${priced ? T.orderFrom(store) : T.seeNowIn(store)}</a></div>`;
  }
  function renderSimilar(d) {
    const pool = DATA.filter(x => x.id !== d.id && activePrice(x));
    let list = pool.filter(x => x.c === d.c && d.c);
    if (list.length < 4) list = list.concat(pool.filter(x => x.s === d.s && !list.includes(x)));
    list = list.sort((a, b) => b.sc - a.sc).slice(0, 8);
    $('#similar-grid').innerHTML = list.map(card).join('');
    $('#similar').hidden = !list.length;
  }
  async function dealPage() {
    let snap = null;
    try { snap = tidy(JSON.parse($('#deal-data').textContent)); } catch (e) { /* no snapshot */ }
    const linked = qs0.get('id');
    const isOfferPage = document.body.dataset.liveOffer === '1';
    const id = isOfferPage && /^[A-Z0-9-]{1,80}$/i.test(linked || '') ? linked : snap?.id;
    if (!$('#deal-view')) $('#deal').outerHTML = `<div id="deal-view">${$('#deal').outerHTML}</div>`;
    if (isOfferPage && id) $$('a.lang').forEach(a => { a.search = `?id=${encodeURIComponent(id)}`; });
    $('#deal-view').addEventListener('click', ev => {
      const c = ev.target.closest('[data-copy]');
      if (c) copy(c.dataset.copy, T.codeCopied(c.dataset.copy));
      const link = ev.target.closest('[data-copy-link]');
      if (link) copy(link.dataset.copyLink, T.linkCopied);
      const f = ev.target.closest('[data-fav]');
      if (f) toggleFav(f.dataset.fav);
    });
    wireCards($('#similar-grid'));
    const q = $('#q');
    q && q.form.addEventListener('submit', ev => { if (!q.value.trim()) ev.preventDefault(); });
    try { await load(); } catch (e) { /* offline: show the snapshot without a current price */ }
    let previous = snap, expires;
    function renderPage() {
      const current = BYID.get(id);
      previous = current || previous;
      if (previous) {
        renderDeal(previous, !!current, REMOVED.get(id));
        renderSimilar(previous);
      } else if (isOfferPage) {
        $('#deal-view').innerHTML = `<div class="empty"><b>${T.statusGone}</b><a href="${LROOT}index.html">${T.allDeals}</a></div>`;
      }
      showUpdated();
      expires = nextExpiry(DATA);
    }
    renderPage();
    let lastRefresh = Date.now();
    setInterval(async () => {
      if (document.hidden) return;
      const now = Date.now();
      let changed = false;
      if (usesLiveFeed() || now - lastRefresh >= 300000) {
        lastRefresh = now;
        changed = await refreshData();
      }
      if (now >= expires || changed) renderPage();
      else showUpdated();
    }, 60 * 1000);
  }

  // ---- "join us" popup --------------------------------------------------------------------------
  // First visit after a few seconds, then again every `data-days` days; never again once they tap Join.
  function setupJoin() {
    const dlg = $('#join');
    if (!dlg || !dlg.showModal) return;
    const days = +dlg.dataset.days || 3;
    const seen = keep.get('joinSeen', 0), joined = keep.get('joined', false);
    if (joined || Date.now() - seen < days * 864e5) return;
    dlg.addEventListener('click', ev => {
      if (ev.target === dlg) dlg.close();                       // a tap outside the box closes it
      if (ev.target.closest('.join-btns a')) { keep.set('joined', true); dlg.close(); }
    });
    setTimeout(() => {
      if (document.querySelector('dialog[open]')) return;        // not over the filters sheet
      keep.set('joinSeen', Date.now());
      dlg.showModal();
    }, 4000);
  }

  // ---- start ------------------------------------------------------------------------------------
  setupTheme();
  setupHeader();
  setupJoin();
  document.addEventListener('keydown', ev => {
    if (ev.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) { ev.preventDefault(); $('#q') && $('#q').focus(); }
  });
  if (PAGE === 'list') listPage(); else if (PAGE === 'deal') dealPage();
})();
