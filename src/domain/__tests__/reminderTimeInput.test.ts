// 2.0.2「時刻の入力」: 打った文字の変換（数字だけ・全角→半角・「:」の自動入力・削除）とキーボードで隠れる高さ
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { formatReminderTimeInput, isValidReminderTime } from '@/domain/reminderTime'
import { keyboardOverlap } from '@/domain/keyboardOverlap'

/** 欄の最後に 1 文字ずつ打つ。変換後の表示に次の文字が足される */
const typeKeys = (keys: string, from = ''): string[] => {
  let shown = from
  return [...keys].map((k) => (shown = formatReminderTimeInput(shown + k)))
}

/** 欄の最後から空になるまで 1 文字ずつ消す（止まったら失敗） */
const backspaceAll = (from: string): string[] => {
  const seen: string[] = []
  let shown = from
  while (shown !== '') {
    const next = formatReminderTimeInput(shown.slice(0, -1))
    assert.ok(next.length < shown.length, `「${shown}」で止まらない`)
    seen.push((shown = next))
  }
  return seen
}

test('1文字ずつ打つと 3 文字目で「:」が入る', () => {
  assert.deepEqual(typeKeys('2130'), ['2', '21', '21:3', '21:30'])
  assert.deepEqual(typeKeys('0705'), ['0', '07', '07:0', '07:05'])
  assert.deepEqual(typeKeys('0000'), ['0', '00', '00:0', '00:00'])
})

test('最初の数字が 3〜9 なら 1 桁の時とみなす', () => {
  assert.deepEqual(typeKeys('730'), ['7', '73', '7:30'])
  for (const h of ['3', '4', '5', '6', '7', '8', '9']) assert.equal(formatReminderTimeInput(`${h}15`), `${h}:15`)
  for (const h of ['0', '1', '2']) assert.equal(formatReminderTimeInput(`${h}15`), `${h}1:5`)
})

test('入力が完成したあとに打っても増えない', () => {
  assert.deepEqual(typeKeys('5', '21:30'), ['21:30'])
  assert.deepEqual(typeKeys('5', '7:30'), ['7:30'])
})

test('消すときに「:」で止まらず、消したあと打ち直せる', () => {
  assert.deepEqual(backspaceAll('21:30'), ['21:3', '21', '2', ''])
  assert.deepEqual(backspaceAll('7:30'), ['7:3', '7', ''])
  assert.deepEqual(typeKeys('45', '21'), ['21:4', '21:45'])
  // 途中の「:」だけを消した場合は入れ直す
  assert.equal(formatReminderTimeInput('2130'), '21:30')
})

test('貼り付け: 21:30・2130・２１：３０ はどれも 21:30。数字以外は無視する', () => {
  for (const raw of ['21:30', '2130', '２１：３０', '２１３０', ' 21:30 ', '21時30分', 'a21b30']) {
    assert.equal(formatReminderTimeInput(raw), '21:30', raw)
  }
  assert.equal(formatReminderTimeInput('7:30'), '7:30')
  assert.equal(formatReminderTimeInput('2:30'), '2:30', '「:」の位置が分かる 1 桁の時は動かさない')
  for (const raw of ['', ':', '：', 'あ', '-.', '　']) assert.equal(formatReminderTimeInput(raw), '', raw)
})

test('不正な時刻は直さずそのまま見せ、正しい時刻とは扱わない', () => {
  assert.equal(formatReminderTimeInput('2460'), '24:60')
  assert.equal(formatReminderTimeInput('760'), '7:60')
  for (const t of ['24:60', '7:60', '21:3', '21', '']) assert.equal(isValidReminderTime(t), false, t)
})

test('変換を重ねても変わらない（正しい時刻は全部そのまま）', () => {
  for (let m = 0; m < 24 * 60; m++) {
    const h = Math.floor(m / 60)
    const mm = String(m % 60).padStart(2, '0')
    for (const time of [`${h}:${mm}`, `${String(h).padStart(2, '0')}:${mm}`]) {
      assert.equal(formatReminderTimeInput(time), time)
    }
  }
})

test('キーボードで隠れる高さ: 縮まない端末は重なりの分、縮む端末は 0（二重に空けない）', () => {
  assert.equal(keyboardOverlap({ y: 0, height: 869 }, 540), 329)
  assert.equal(keyboardOverlap({ y: 0, height: 540 }, 540), 0)
  // 設定: 上に安全領域、下にタブバーと広告がある
  assert.equal(keyboardOverlap({ y: 32, height: 690 }, 540), 182)
  assert.equal(keyboardOverlap({ y: 32, height: 370 }, 540), 0)
  // キーボードが出ていない・大きさがまだ分からない
  assert.equal(keyboardOverlap({ y: 0, height: 869 }, null), 0)
  assert.equal(keyboardOverlap(null, 540), 0)
  assert.equal(keyboardOverlap({ y: 0, height: 869 }, Number.NaN), 0)
})
