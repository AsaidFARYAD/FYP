// Open or closed now, from the shop's timings (FR-5.4, Figure 4.17, D-62).
//   - days are 'mon'…'sun', times are 24-hour "HH:MM";
//   - a day that is not listed is closed all day;
//   - a close time earlier than the open time means open past midnight
//     (for example 18:00–02:00 on Friday is open until 02:00 on Saturday);
//   - the time used is Pakistan time (UTC+5, no daylight saving).
export const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']; // JavaScript's getUTCDay() order
const PAKISTAN_OFFSET_MINUTES = 5 * 60;

const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

// Returns true or false, or null when the shop has given no timings at all.
export function isOpenNow(timings, now = new Date()) {
  if (!timings?.length) return null;
  const local = new Date(now.getTime() + PAKISTAN_OFFSET_MINUTES * 60 * 1000);
  const today = DAYS[local.getUTCDay()];
  const yesterday = DAYS[(local.getUTCDay() + 6) % 7];
  const minute = local.getUTCHours() * 60 + local.getUTCMinutes();

  return timings.some(({ day, open, close }) => {
    if (!open || !close) return false;
    const from = toMinutes(open);
    const to = toMinutes(close);
    const overnight = to < from;
    if (day === today) return overnight ? minute >= from : minute >= from && minute < to;
    // Yesterday's opening that runs past midnight into today.
    if (day === yesterday && overnight) return minute < to;
    return false;
  });
}
