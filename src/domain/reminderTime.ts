/**
 * リマインダーの時刻（純粋関数）。
 *
 * 設定画面の時刻欄は1文字ごとに保存するため、保存値が入力途中（"08:" など）のことがある。
 * 予約には必ず「正しい時刻」を使い、入力途中の値は予約にも、予約結果による上書きにも使わない
 * （Sprint 19b 第4回評価 R4-A）。
 */
import type { Question } from '@/types'

export const DEFAULT_REMINDER_TIME = '21:00'

/** リマインダーの時刻として正しいか（H:MM / HH:MM、0:00〜23:59） */
export const isValidReminderTime = (time: string | undefined): time is string =>
  typeof time === 'string' && /^([01]?\d|2[0-3]):[0-5]\d$/.test(time)

/**
 * 最後の正しい時刻が無い（v1.2.3 以前の保存データ・作ったばかりの問い）か正しくないとき、
 * 保存値が正しい時刻ならそれで補う。保存値が入力途中で復元できないときはそのまま（予約には既定の 21:00 を使う）。
 * 何度行っても同じ結果になる（Sprint 19b 第5回評価 R5-A）
 */
export const withLastValidReminderTime = <Q extends Pick<Question, 'reminderTime' | 'lastValidReminderTime'>>(q: Q): Q =>
  !isValidReminderTime(q.lastValidReminderTime) && isValidReminderTime(q.reminderTime)
    ? { ...q, lastValidReminderTime: q.reminderTime }
    : q

/**
 * 予約に使う時刻。保存値が正しければそれ、入力途中なら最後に入力された正しい時刻、どちらも無ければ 21:00
 */
export const effectiveReminderTime = (q: Pick<Question, 'reminderTime' | 'lastValidReminderTime'>): string =>
  isValidReminderTime(q.reminderTime)
    ? q.reminderTime
    : isValidReminderTime(q.lastValidReminderTime)
      ? q.lastValidReminderTime
      : DEFAULT_REMINDER_TIME

/**
 * 時刻の欄に打った（貼り付けた）文字を、欄に表示する形にする（2.0.2「時刻の入力」）。
 *
 * - 全角の数字・「：」は半角にし、それ以外の文字は無視する
 * - 「:」は 3 文字目の数字で入れる（21 → 21:3）。2 文字以下では付けないので、消すときに「:」で止まらない
 * - 最初の数字が 3〜9 なら 1 桁の時とみなす（730 → 7:30）
 * - すでに「:」で時と分に分かれているときは、その区切りに従う（7:3 → 7:30、貼り付けた 2:30 はそのまま）
 *
 * 不正な時刻（24:60 など）は直さない。正しいかは isValidReminderTime、離れたときの戻し先は effectiveReminderTime
 */
export const formatReminderTimeInput = (raw: string): string => {
  const text = raw
    .replace(/[０-９：]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[^0-9:]/g, '')
  const separated = /^(\d{1,2}):(.*)$/.exec(text)
  const digits = text.replace(/:/g, '')
  const hourLength = separated ? separated[1].length : /^[3-9]/.test(digits) ? 1 : 2
  const hour = digits.slice(0, hourLength)
  const minute = digits.slice(hourLength, hourLength + 2)
  if (separated) return minute ? `${hour}:${minute}` : hour
  return digits.length <= 2 ? digits : `${hour}:${minute}`
}
