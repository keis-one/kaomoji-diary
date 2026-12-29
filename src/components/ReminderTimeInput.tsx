/**
 * リマインダーの時刻の欄（最初の設定・設定画面で共通）。見た目は使う側の style で決める。
 *
 * - 数字のキーボードを出し、欄をタップすると今の時刻が全部選ばれる
 * - 打った文字はそのまま onChangeRaw に渡す。使う側が formatReminderTimeInput を通した値を value に戻す
 *   （value が前と同じでも、React Native の TextInput が欄の文字を value に合わせ直す）
 * - 編集の終わり（欄の外をタップ・確定・キーボードを閉じる・編集中に欄が消える）は onFinish で知らせる
 */
import React, { useEffect, useRef } from 'react'
import { Keyboard, TextInput, type StyleProp, type TextStyle } from 'react-native'

interface Props {
  value: string
  onChangeRaw: (raw: string) => void
  onFinish: (raw: string) => void
  placeholder?: string
  style?: StyleProp<TextStyle>
}

export const ReminderTimeInput: React.FC<Props> = ({ value, onChangeRaw, onFinish, placeholder, style }) => {
  const inputRef = useRef<TextInput>(null)
  const editing = useRef(false)
  const latest = useRef({ value, onFinish })
  latest.current = { value, onFinish }

  useEffect(() => {
    // Android の戻る操作でキーボードだけ閉じると、欄にフォーカスが残り onEndEditing が来ない。フォーカスも外す
    // （次のタップでまた全部選ばれるようにもなる）
    const hide = Keyboard.addListener('keyboardDidHide', () => {
      if (inputRef.current?.isFocused()) inputRef.current.blur()
    })
    return () => {
      hide.remove()
      // 編集中に欄が消えた（OFF にした・別の画面へ移った）ときは onEndEditing が届かないので、ここで終わらせる
      if (editing.current) latest.current.onFinish(latest.current.value)
    }
  }, [])

  return (
    <TextInput
      ref={inputRef}
      style={style}
      value={value}
      placeholder={placeholder}
      onFocus={() => {
        editing.current = true
      }}
      onChangeText={onChangeRaw}
      onEndEditing={(e) => {
        editing.current = false
        onFinish(e.nativeEvent.text)
      }}
      keyboardType="number-pad"
      selectTextOnFocus
      maxLength={5}
    />
  )
}
