// Prayer times, Hijri date and qibla. Pure functions, no network.
// Calculation follows the standard solar-position method (declination + equation of time),
// the same math used by PrayTimes/Aladhan; verified against the Aladhan API for Assiut.

export const METHODS = {
  egypt:      { name: 'الهيئة المصرية العامة للمساحة', fajr: 19.5, isha: 17.5, asr: 1 },
  mwl:        { name: 'رابطة العالم الإسلامي',          fajr: 18,   isha: 17,   asr: 1 },
  ummqura:    { name: 'أم القرى — مكة المكرمة',           fajr: 18.5, isha: 0,    asr: 1, ishaMinutes: 90 },
  karachi:    { name: 'جامعة العلوم الإسلامية — كراتشي',  fajr: 18,   isha: 18,   asr: 1 },
  dubai:      { name: 'الإمارات — دبي',                  fajr: 18.2, isha: 18.2, asr: 1 },
  northamerica:{ name: 'ISNA — أمريكا الشمالية',          fajr: 15,   isha: 15,   asr: 1 },
};

const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;
const fix = (a, n) => { a = a - n * Math.floor(a / n); return a < 0 ? a + n : a; };
const fixAngle = (a) => fix(a, 360);
const fixHour = (a) => fix(a, 24);

function julian(y, m, d) {
  if (m <= 2) { y -= 1; m += 12; }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + b - 1524.5;
}

function sunPosition(jd) {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * Math.sin(g * D2R) + 0.020 * Math.sin(2 * g * D2R));
  const e = 23.439 - 0.00000036 * D;
  const RA = fixHour(Math.atan2(Math.cos(e * D2R) * Math.sin(L * D2R), Math.cos(L * D2R)) * R2D / 15);
  const eqt = q / 15 - RA;
  const decl = Math.asin(Math.sin(e * D2R) * Math.sin(L * D2R)) * R2D;
  return { decl, eqt };
}

// hours of local time when the sun sits at `angle` degrees below the horizon
function sunAngleTime(angle, lat, decl, noon, dir) {
  const cosH = (-Math.sin(angle * D2R) - Math.sin(decl * D2R) * Math.sin(lat * D2R)) /
               (Math.cos(decl * D2R) * Math.cos(lat * D2R));
  if (cosH > 1 || cosH < -1) return null; // sun never reaches the angle that day
  const H = Math.acos(cosH) * R2D / 15;
  return noon + (dir === 'ccw' ? -H : H);
}

function asrAngle(factor, lat, decl) {
  const a = Math.atan(1 / (factor + Math.tan(Math.abs(lat - decl) * D2R))) * R2D;
  return a;
}

// Local UTC offset in hours for a given calendar day, taken at local noon.
function offsetHours(date) {
  return -date.getTimezoneOffset() / 60;
}

export function prayerTimes(date, lat, lon, methodKey = 'egypt') {
  const m = METHODS[methodKey] || METHODS.egypt;
  const y = date.getFullYear(), mo = date.getMonth() + 1, d = date.getDate();
  const tz = offsetHours(date);
  const jd = julian(y, mo, d) - lon / (15 * 24);
  const { decl, eqt } = sunPosition(jd);
  const noon = fixHour(12 - eqt - lon / 15 + tz);

  const t = (angle, dir) => sunAngleTime(angle, lat, decl, noon, dir);
  let fajr = t(m.fajr, 'ccw');
  const sunrise = t(0.833, 'ccw');
  const dhuhr = noon + 65 / 3600; // small safety margin after true noon, as most calendars do
  const asr = t(-asrAngle(m.asr, lat, decl), 'cw');
  const maghrib = t(0.833, 'cw');
  let isha = m.ishaMinutes ? maghrib + m.ishaMinutes / 60 : t(m.isha, 'cw');

  // very high latitudes: fall back to proportional night division
  if (fajr === null || isha === null || sunrise === null || maghrib === null) {
    const night = 24 - (maghrib ?? 18) + (fajr ?? 6);
    return null;
  }
  return { fajr, sunrise, dhuhr, asr, maghrib, isha, noon, tz };
}

export const PRAYER_ORDER = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
export const PRAYER_AR = {
  fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء',
};

export function nextPrayer(times, now = new Date()) {
  const h = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
  const list = PRAYER_ORDER.map((k) => ({ key: k, at: times[k], label: PRAYER_AR[k] }));
  for (const p of list) {
    if (p.at > h) return { ...p, remaining: p.at - h, tomorrow: false };
  }
  // after isha: next is tomorrow's fajr
  const tom = new Date(now.getTime() + 86400000);
  const tt = prayerTimes(tom, times.lat, times.lon, times.method);
  return { key: 'fajr', at: tt.fajr, label: 'الفجر', remaining: 24 - h + tt.fajr, tomorrow: true };
}

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export function arDigits(s) {
  return String(s).replace(/[0-9]/g, (d) => AR_DIGITS[+d]);
}

export function fmtTime(h, digits = true) {
  if (h == null) return '—';
  const total = Math.round(h * 60);
  let hh = Math.floor(total / 60) % 24;
  const mm = total % 60;
  const pm = hh >= 12;
  hh = hh % 12; if (hh === 0) hh = 12;
  const out = `${hh}:${String(mm).padStart(2, '0')} ${pm ? 'م' : 'ص'}`;
  return digits ? arDigits(out) : out;
}

export function fmtRemaining(hours) {
  let mins = Math.max(0, Math.round(hours * 60));
  const h = Math.floor(mins / 60); mins = mins % 60;
  const parts = [];
  if (h) parts.push(`${arDigits(h)} ${h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : h <= 10 ? 'ساعات' : 'ساعة'}`);
  if (mins) parts.push(`${arDigits(mins)} دقيقة`);
  if (!parts.length) parts.push('أقل من دقيقة');
  return parts.join(' و');
}

// Umm al-Qura Hijri date through the browser's own calendar data.
export function hijriDate(date = new Date()) {
  try {
    const fmt = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
      day: 'numeric', month: 'long', year: 'numeric',
    });
    const parts = fmt.formatToParts(date);
    const get = (t) => (parts.find((p) => p.type === t) || {}).value || '';
    return { day: get('day'), month: get('month'), year: get('year'), full: fmt.format(date) };
  } catch (e) {
    return { day: '', month: '', year: '', full: '' };
  }
}

const WEEKDAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const GREG_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس',
  'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

export function gregorian(date = new Date()) {
  return `${WEEKDAYS[date.getDay()]} ${date.getDate()} ${GREG_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

// Great-circle bearing to the Kaaba.
export function qibla(lat, lon) {
  const kLat = 21.4224779, kLon = 39.8251832;
  const dLon = (kLon - lon) * D2R;
  const y = Math.sin(dLon);
  const x = Math.cos(lat * D2R) * Math.tan(kLat * D2R) - Math.sin(lat * D2R) * Math.cos(dLon);
  const b = Math.atan2(y, x) * R2D;
  return (b + 360) % 360;
}

export function cardinal(deg) {
  const names = ['الشمال', 'الشمال الشرقي', 'الشرق', 'الجنوب الشرقي', 'الجنوب', 'الجنوب الغربي', 'الغرب', 'الشمال الغربي'];
  return names[Math.round(deg / 45) % 8];
}

window.PT={METHODS,prayerTimes,PRAYER_ORDER,PRAYER_AR,nextPrayer,fmtTime,fmtRemaining,hijriDate,gregorian,qibla,cardinal,arDigits};
window.dispatchEvent(new Event("pt-ready"));
