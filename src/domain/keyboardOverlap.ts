/**
 * 画面の部品がキーボードに隠れる高さ（純粋関数。使う側は src/components/KeyboardSafeView.tsx）。
 *
 * キーボードの高さそのものではなく「部品の下の端」と「キーボードの上の端」の重なりで決める。
 * edge-to-edge で画面が縮まない端末では重なりの分だけ、キーボードに合わせて画面が縮む端末では重なりが無いので 0 になり、
 * 二重に空けることがない。部品の下にタブバー・広告があるときも、その分は数えない。
 */
export const keyboardOverlap = (frame: { y: number; height: number } | null, keyboardTop: number | null): number => {
  if (!frame || keyboardTop === null) return 0
  const overlap = frame.y + frame.height - keyboardTop
  return Number.isFinite(overlap) ? Math.max(0, overlap) : 0
}
