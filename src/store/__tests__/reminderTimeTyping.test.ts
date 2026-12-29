// 2.0.2「時刻の入力」: 「:」の自動入力と、予約・最後の正しい時刻（Sprint 19b の決まり）のつながり
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MemoryStorage, MockNotifier, boot, freeState, q } from './helpers'
import { createReminderController, finishOnboarding } from '../reminderController'
import type { Question } from '@/types'

const setup = async (questionExtra?: Partial<Question>) => {
  const storage = new MemoryStorage()
  const notifier = new MockNotifier()
  if (questionExtra) {
    const st = freeState([]) as any
    st.settings.questions[0] = q('q1', questionExtra)
    storage.putState(st)
    if (questionExtra.notificationId) notifier.schedule(questionExtra.notificationId)
  }
  const store = await boot(storage, notifier)
  const times: string[] = []
  const deps = {
    store,
    isSupported: true,
    requestPermission: async () => true,
    schedule: async (qq: Question) => {
      times.push(qq.reminderTime)
      notifier.schedule(`n_${qq.reminderTime}`)
      return `n_${qq.reminderTime}`
    },
  }
  const field = () => store.getState().settings.questions[0].reminderTime
  return { store, notifier, times, deps, field, c: createReminderController(deps) }
}

const on2100 = { reminderEnabled: true, reminderTime: '21:00', lastValidReminderTime: '21:00', notificationId: 'n_21:00' }

for (const [keys, shown] of [
  ['2130', ['2', '21', '21:3', '21:30']],
  ['730', ['7', '73', '7:30']],
] as const) {
  test(`設定: ${keys} を1文字ずつ打って確定 → 予約は完成したときの1回だけ`, async () => {
    const { c, field, times, notifier, store } = await setup(on2100)
    const seen: string[] = []
    let raw = ''
    for (const k of keys) {
      raw = (seen.length ? field() : '') + k // 全部選ばれた状態から打つ
      await c.typeTime('q1', raw)
      seen.push(field())
      assert.equal(store.getState().settings.questions[0].reminderEnabled, true)
      assert.equal(times.length, seen.length === keys.length ? 1 : 0)
    }
    assert.deepEqual(seen, shown)
    // 欄を離れたときの文字は、変換前（「:」なし）のことも変換後のこともある。どちらでも予約し直さない
    await c.finishTimeEdit('q1', raw)
    await c.finishTimeEdit('q1', field())
    assert.deepEqual(times, [shown[shown.length - 1]])
    assert.deepEqual([...notifier.scheduled], [`n_${shown[shown.length - 1]}`])
  })
}

test('設定: 欄をタップしただけで離れても予約し直さない', async () => {
  const { c, times, notifier } = await setup(on2100)
  assert.equal(await c.finishTimeEdit('q1', '21:00'), 'saved')
  assert.deepEqual(times, [])
  assert.deepEqual([...notifier.scheduled], ['n_21:00'])
})

test('設定: 不正・途中のまま離れたら最後の正しい時刻に戻り、OFF にも予約し直しもしない', async () => {
  for (const raw of ['2', '213', '2460', '']) {
    const { c, field, times, store, notifier } = await setup({ ...on2100, reminderTime: '07:00', lastValidReminderTime: '07:00', notificationId: 'n_07:00' })
    await c.typeTime('q1', raw)
    assert.notEqual(field(), '07:00')
    await c.finishTimeEdit('q1', raw)
    assert.equal(field(), '07:00', raw)
    assert.equal(store.getState().settings.questions[0].reminderEnabled, true)
    assert.deepEqual(times, [])
    assert.deepEqual([...notifier.scheduled], ['n_07:00'])
  }
})

for (const reminderEnabled of [true, false]) {
  for (const [reminderTime, last, expected] of [
    ['08:', '07:00', '07:00'],
    ['24:60', '6:45', '6:45'],
    ['', undefined, '21:00'],
    ['21:3', 'xx', '21:00'],
    ['730', '21:00', '7:30'],
    ['06:15', '21:00', '06:15'],
  ] as const) {
    test(`最初の設定（${reminderEnabled ? 'する' : 'しない'}）: 「${reminderTime}」のまま「はじめる！」→ ${expected}`, async () => {
      const { deps, store, times } = await setup()
      let home = 0
      const r = await finishOnboarding(
        { ...deps, navigateHome: () => home++ },
        { label: '禁煙', language: 'ja', reminderEnabled, reminderTime, lastValidReminderTime: last },
      )
      assert.equal(r, 'done')
      assert.equal(home, 1)
      const question = store.getState().settings.questions[0]
      assert.equal(question.reminderTime, expected)
      assert.equal(question.lastValidReminderTime, expected)
      assert.equal(question.reminderEnabled, reminderEnabled)
      assert.deepEqual(times, reminderEnabled ? [expected] : [])
    })
  }
}
