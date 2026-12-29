// 2.0.2「時刻の入力」の、ソースを読んで確かめる回帰テスト（部品のつなぎ忘れ・元に戻りの検出）。実機確認の代わりにはならない
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const code = (r: string): string =>
  readFileSync(path.join(ROOT, r), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1')

const SCREENS = ['app/onboarding.tsx', 'app/recover-question.tsx', 'app/(tabs)/settings.tsx']

test('入力欄のある画面は共通の KeyboardSafeView でキーボードを避け、KeyboardAvoidingView を直接使わない', () => {
  for (const f of SCREENS) {
    assert.match(code(f), /<KeyboardSafeView\b/, f)
    assert.doesNotMatch(code(f), /KeyboardAvoidingView/, f)
  }
  assert.equal(code('app/onboarding.tsx').match(/<KeyboardSafeView\b/g)?.length, 2, 'STEP 2 と STEP 3')
})

test('最初の設定の STEP 2・3 はスクロールでき、キーボードを出したまま1回のタップで押せる', () => {
  const ob = code('app/onboarding.tsx')
  assert.equal(ob.match(/<ScrollView contentContainerStyle=\{styles\.scrollContent\} keyboardShouldPersistTaps="handled">/g)?.length, 2)
  const content = ob.slice(ob.indexOf('scrollContent: {'), ob.indexOf('}', ob.indexOf('scrollContent: {')))
  // flex: 1 だと中身が画面の高さに固定され、はみ出した分までスクロールできない
  assert.match(content, /flexGrow: 1/)
  assert.doesNotMatch(content, /flex: 1/)
})

test('時刻の欄は両方の画面で同じ部品。数字のキーボード・タップで全部選ぶ', () => {
  for (const f of ['app/onboarding.tsx', 'app/(tabs)/settings.tsx']) {
    assert.match(code(f), /<ReminderTimeInput\b/, f)
    assert.doesNotMatch(code(f), /numbers-and-punctuation/, f)
  }
  const input = code('src/components/ReminderTimeInput.tsx')
  assert.match(input, /keyboardType="number-pad"/)
  assert.match(input, /selectTextOnFocus/)
  assert.match(input, /onEndEditing=/)
})
