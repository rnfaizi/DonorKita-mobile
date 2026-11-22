// Format waktu dan jarak sederhana tanpa bergantung pada dukungan Intl perangkat.
const DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const pad = (n) => String(n).padStart(2, '0');

export function clock(date = new Date()) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function dateTime(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${pad(d.getHours())}.${pad(d.getMinutes())}`;
}

export function time(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '-' : `${pad(d.getHours())}.${pad(d.getMinutes())}`;
}

export function relative(iso, now = new Date()) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  const minutes = Math.round((d.getTime() - now.getTime()) / 60000);
  const abs = Math.abs(minutes);
  let text;
  if (abs < 1) text = 'kurang dari 1 menit';
  else if (abs < 60) text = `${abs} menit`;
  else if (abs < 60 * 48) text = `${Math.round(abs / 60)} jam`;
  else text = `${Math.round(abs / 1440)} hari`;
  return minutes >= 0 ? `${text} lagi` : `${text} lalu`;
}

export function distance(m) {
  if (m === undefined || m === null) return '';
  return m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`;
}
