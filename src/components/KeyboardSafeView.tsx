/**
 * キーボードに隠れる分を下の余白にする、画面いっぱいの入れ物（最初の設定・問いの入力し直し・設定で共通）。
 * 中には ScrollView を置く。余白の分だけ ScrollView が低くなり、キーボードを出したまま最後までスクロールできる。
 *
 * Android は edge-to-edge のため adjustResize でも画面が縮まない端末がある。React Native の KeyboardAvoidingView は
 * キーボードを閉じたときの知らせに含まれる位置がステータスバー等の分だけずれ、閉じたあとに余白が残ることがあるので、
 * 出ている間だけ重なりを計算する（src/domain/keyboardOverlap.ts）。
 * Modal の中は座標が別になるため対象外（BottomSheet は自前でキーボードの高さを空けている）。
 *
 * 画面の一番上から始まる場所に置くこと（位置は親からの相対で測る）。
 */
import React, { useEffect, useState } from 'react'
import { Keyboard, KeyboardAvoidingView, Platform, View } from 'react-native'
import { keyboardOverlap } from '@/domain/keyboardOverlap'

interface Props {
  backgroundColor?: string
  children: React.ReactNode
}

const AndroidKeyboardSafeView: React.FC<Props> = ({ backgroundColor, children }) => {
  const [frame, setFrame] = useState<{ y: number; height: number } | null>(null)
  // キーボードの上の端。出ていなければ null（出ている間に画面が切り替わった場合は今の位置から始める）
  const [keyboardTop, setKeyboardTop] = useState<number | null>(() => Keyboard.metrics()?.screenY ?? null)

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => setKeyboardTop(e.endCoordinates.screenY))
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardTop(null))
    return () => {
      show.remove()
      hide.remove()
    }
  }, [])

  return (
    <View
      style={{ flex: 1, backgroundColor, paddingBottom: keyboardOverlap(frame, keyboardTop) }}
      onLayout={(e) => {
        const { y, height } = e.nativeEvent.layout
        setFrame((prev) => (prev && prev.y === y && prev.height === height ? prev : { y, height }))
      }}
    >
      {children}
    </View>
  )
}

const DefaultKeyboardSafeView: React.FC<Props> = ({ backgroundColor, children }) => (
  <KeyboardAvoidingView style={{ flex: 1, backgroundColor }} behavior="padding">
    {children}
  </KeyboardAvoidingView>
)

export const KeyboardSafeView = Platform.OS === 'android' ? AndroidKeyboardSafeView : DefaultKeyboardSafeView
