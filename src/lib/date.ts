// Vercel 서버는 UTC로 동작하므로 날짜 계산과 표시는 항상 KST 기준으로 한곳에서 처리
const TZ = "Asia/Seoul";
const DAY_MS = 86_400_000;

const dateTimeFmt = new Intl.DateTimeFormat("ko-KR", {
  timeZone: TZ,
  month: "long",
  day: "numeric",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const dateHeadingFmt = new Intl.DateTimeFormat("ko-KR", {
  timeZone: TZ,
  month: "long",
  day: "numeric",
  weekday: "short",
});

const shortDateFmt = new Intl.DateTimeFormat("ko-KR", {
  timeZone: TZ,
  month: "numeric",
  day: "numeric",
});

// en-CA는 YYYY-MM-DD, en-GB는 HH:mm 형태로 나옴
const dateKeyFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const timeFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function formatDateTime(iso: string) {
  return dateTimeFmt.format(new Date(iso));
}

/** KST 기준 날짜 키 'YYYY-MM-DD' */
export function kstDateKey(value: string | Date) {
  return dateKeyFmt.format(new Date(value));
}

export function formatTime(iso: string) {
  return timeFmt.format(new Date(iso));
}

export function formatShortDate(iso: string) {
  return shortDateFmt.format(new Date(iso));
}

/** 'YYYY-MM-DD' → '11월 29일 (일)' */
export function formatDateHeading(key: string) {
  return dateHeadingFmt.format(new Date(`${key}T00:00:00+09:00`));
}

/** 오늘(KST)부터 대상 날짜까지 남은 일수. 오늘이면 0, 지났으면 음수 */
export function daysUntil(iso: string, now = new Date()) {
  const today = Date.parse(`${kstDateKey(now)}T00:00:00Z`);
  const target = Date.parse(`${kstDateKey(iso)}T00:00:00Z`);
  return Math.round((target - today) / DAY_MS);
}

export function ddayLabel(days: number) {
  if (days === 0) return "D-day";
  return days > 0 ? `D-${days}` : `D+${-days}`;
}

/** 오늘 0시(KST)의 ISO 문자열 — '다가오는 일정'의 기준점 */
export function startOfTodayKstISO(now = new Date()) {
  return new Date(`${kstDateKey(now)}T00:00:00+09:00`).toISOString();
}

/** ISO → 폼 입력값 { date: 'YYYY-MM-DD', time: 'HH:mm' } (KST) */
export function toKstParts(iso: string) {
  return { date: kstDateKey(iso), time: formatTime(iso) };
}

const DATE_INPUT_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_INPUT_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** 형식뿐 아니라 달력에 실제로 있는 날짜·시각인지 확인 (예: 2026-02-30 은 거부) */
export function isValidKstDateTime(date: string, time: string) {
  if (!DATE_INPUT_RE.test(date) || !TIME_INPUT_RE.test(time)) return false;
  const parsed = new Date(`${date}T${time}:00+09:00`);
  if (Number.isNaN(parsed.getTime())) return false;
  // Date는 존재하지 않는 날짜를 다음 달로 넘기므로, KST로 되돌렸을 때 입력값과 같아야 함
  return kstDateKey(parsed) === date && formatTime(parsed.toISOString()) === time;
}

/** 폼 입력값(KST) → ISO. 존재하지 않는 날짜·시각이면 null */
export function fromKstParts(date: string, time: string): string | null {
  if (!isValidKstDateTime(date, time)) return null;
  return new Date(`${date}T${time}:00+09:00`).toISOString();
}

/** 일정 보드에서 쓰는 '지금' 기준값을 한 번에 계산 (서버 컴포넌트는 요청마다 새로 렌더링됨) */
export function getTodayContext(now = new Date()) {
  return {
    todayStart: startOfTodayKstISO(now),
    todayKey: kstDateKey(now),
    tomorrowKey: kstDateKey(new Date(now.getTime() + DAY_MS)),
  };
}
