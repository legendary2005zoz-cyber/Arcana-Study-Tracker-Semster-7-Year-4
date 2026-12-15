/**
 * Arcana · Web Push sender
 * Runs from GitHub Actions every 15 minutes. It reads the site's own data:
 *   - MODULES (lectures + exam dates) are parsed out of index.html, never duplicated here
 *   - prayer times come from the same computePrayerTimes() the site uses, also parsed from index.html
 * Sends at most one of each notification per day, then commits sent.json back.
 */
const fs = require('fs');
const path = require('path');
const webpush = require('web-push');

const ROOT = path.join(__dirname, '..');
const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'));
const subsPath = path.join(__dirname, 'subscriptions.json');
const sentPath = path.join(__dirname, 'sent.json');

// ---------------------------------------------------------------- site data
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

function extractObjectAfter(marker) {
  const i = html.indexOf(marker);
  if (i < 0) throw new Error('marker not found: ' + marker);
  let j = html.indexOf('{', i);
  let depth = 0, inStr = null, esc = false;
  for (let k = j; k < html.length; k++) {
    const ch = html[k];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') { inStr = ch; continue; }
    if (ch === '{') depth++;
    else if (ch === '}') { depth--; if (depth === 0) return html.slice(j, k + 1); }
  }
  throw new Error('unbalanced object for ' + marker);
}

function extractFunction(name) {
  const marker = 'function ' + name + '(';
  const i = html.indexOf(marker);
  if (i < 0) throw new Error('function not found: ' + name);
  let depth = 0, started = false;
  for (let k = i; k < html.length; k++) {
    const ch = html[k];
    if (ch === '{') { depth++; started = true; }
    else if (ch === '}') { depth--; if (started && depth === 0) return html.slice(i, k + 1); }
  }
  throw new Error('unbalanced function ' + name);
}

const MODULES = eval('(' + extractObjectAfter('const MODULES =') + ')');
const CALC_METHODS = eval('(' + extractObjectAfter('const CALC_METHODS =') + ')');
const prayerSrc = ['fixAngle', 'fixHour', 'd2r', 'r2d', 'computePrayerTimes'].map(extractFunction).join('\n');
const prayerApi = new Function('CALC_METHODS', prayerSrc + '\nreturn { computePrayerTimes };')(CALC_METHODS);
const computePrayerTimes = prayerApi.computePrayerTimes;

// ---------------------------------------------------------------- time zone
const TZ = cfg.timezone || 'Africa/Cairo';

function zonedParts(date) {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ, hour12: false,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  });
  const p = {};
  fmt.formatToParts(date).forEach(x => { if (x.type !== 'literal') p[x.type] = x.value; });
  return p;
}

function offsetHours(date) {
  const p = zonedParts(date);
  const asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, (+p.hour) % 24, +p.minute, +p.second);
  return Math.round(((asUTC - date.getTime()) / 3600000) * 100) / 100;
}

const now = new Date();
const p = zonedParts(now);
const todayISO = `${p.year}-${p.month}-${p.day}`;
const nowH = (+p.hour % 24) + (+p.minute) / 60;
const tzOff = offsetHours(now);

function dateAtNoonUTC(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
}

function addDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n, 12, 0, 0));
  return t.toISOString().slice(0, 10);
}

function dayDiff(a, b) {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
}

// ---------------------------------------------------------------- what is due
const loc = { lat: cfg.latitude, lng: cfg.longitude, tz: tzOff, method: cfg.method || 'Egypt' };
const times = computePrayerTimes(dateAtNoonUTC(todayISO), loc);

const due = [];

// 1) morning brief
const [mh, mm] = (cfg.morningTime || '07:00').split(':').map(Number);
const morningH = mh + mm / 60;
if (nowH >= morningH && nowH < morningH + 0.34) {
  const todays = [];
  Object.keys(MODULES).forEach(id => {
    (MODULES[id].lectures || []).forEach(l => { if (l.iso === todayISO) todays.push({ mod: MODULES[id].title, title: l.title }); });
  });
  let days = null, nextExam = null;
  Object.keys(MODULES).forEach(id => {
    const d = MODULES[id].finalDate;
    if (!d) return;
    const diff = dayDiff(todayISO, d);
    if (diff >= 0 && (days === null || diff < days)) { days = diff; nextExam = { mod: MODULES[id].title, date: d, label: MODULES[id].finalLabel }; }
  });
  let body;
  if (todays.length) {
    body = `النهارده ${todays.length} محاضرة: ` + todays.slice(0, 4).map(t => t.title).join(' · ') + (todays.length > 4 ? ` و${todays.length - 4} كمان` : '');
  } else {
    body = 'مفيش محاضرات جديدة متسجلة النهارده — يوم كويس لمراجعة اللي وراك.';
  }
  if (days !== null) body += ` · فاضل ${days} يوم على ${nextExam.mod}`;
  due.push({ key: `${todayISO}|morning`, title: 'صباح الخير يا دكتور ☀️', body, url: './' });
}

// 2) adhan
const PRAYERS = [
  ['Fajr', 'الفجر'], ['Dhuhr', 'الظهر'], ['Asr', 'العصر'], ['Maghrib', 'المغرب'], ['Isha', 'العشاء']
];
PRAYERS.forEach(([k, ar]) => {
  const entry = times[k];
  const h = entry && typeof entry === 'object' ? entry.hours : entry;
  if (h === null || h === undefined || isNaN(h)) return;
  const adj = (cfg.prayerAdjustMinutes || 0) / 60;
  if (Math.abs(nowH - (h + adj)) <= 0.22) {
    due.push({ key: `${todayISO}|adhan|${k}`, title: `حان الآن موعد صلاة ${ar} 🕌`, body: 'الله أكبر · قم للصلاة وارتاح شوية من المذاكرة.', url: './' });
  }
});

// 3) exam eve
Object.keys(MODULES).forEach(id => {
  const mod = MODULES[id];
  if (mod.finalDate && dayDiff(todayISO, mod.finalDate) === 1) {
    due.push({
      key: `${todayISO}|exam|${id}`,
      title: `بكرة امتحان ${mod.title} 📚`,
      body: `${mod.finalLabel || ''} — ${mod.place || ''}. راجع النقط اللي عاملها غلط ونام بدري.`,
      url: './'
    });
  }
});

// ---------------------------------------------------------------- send
const subs = JSON.parse(fs.readFileSync(subsPath, 'utf8') || '[]');
let sent = {};
try { sent = JSON.parse(fs.readFileSync(sentPath, 'utf8') || '{}'); } catch (e) { sent = {}; }

const publicKey = process.env.VAPID_PUBLIC_KEY;
const privateKey = process.env.VAPID_PRIVATE_KEY;
const subject = process.env.VAPID_SUBJECT || 'mailto:arcana@example.com';

if (publicKey && privateKey) webpush.setVapidDetails(subject, publicKey, privateKey);

const pending = due.filter(d => !sent[d.key]);
console.log(`today=${todayISO} nowH=${nowH.toFixed(2)} subs=${subs.length} due=${due.length} pending=${pending.length}`);
if (!subs.length) console.log('no subscriptions yet — nothing to send');

const dead = [];
let delivered = 0;

(async () => {
  if (publicKey && privateKey && subs.length) {
    for (const item of pending) {
      const payload = JSON.stringify({ title: item.title, body: item.body, url: item.url, tag: item.key });
      for (const sub of subs) {
        try {
          await webpush.sendNotification(sub, payload, { TTL: 1800 });
          delivered++;
        } catch (err) {
          const code = err && (err.statusCode || err.status);
          if (code === 404 || code === 410) dead.push(sub.endpoint);
          else console.log('send error', code, err && err.message);
        }
      }
      sent[item.key] = new Date().toISOString();
      console.log('sent:', item.key, '->', item.title);
    }
  }

  // prune sent keys older than 5 days
  const cutoff = Date.now() - 5 * 86400000;
  Object.keys(sent).forEach(k => { if (Date.parse(sent[k]) < cutoff) delete sent[k]; });

  if (dead.length) {
    const alive = subs.filter(s => dead.indexOf(s.endpoint) < 0);
    fs.writeFileSync(subsPath, JSON.stringify(alive, null, 2) + '\n');
    console.log('dropped dead subscriptions:', dead.length);
  }
  fs.writeFileSync(sentPath, JSON.stringify(sent, null, 2) + '\n');
  console.log('delivered', delivered);
})();
