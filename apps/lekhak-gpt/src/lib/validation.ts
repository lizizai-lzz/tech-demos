/** 检测文本是否含 lekhak-GPT 难以书写的非拉丁字符 */

const CJK =
  /[\u{3040}-\u{30FF}\u{3400}-\u{4DBF}\u{4E00}-\u{9FFF}\u{F900}-\u{FAFF}\u{AC00}-\u{D7AF}]/u

const EMOJI =
  /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F1E6}-\u{1F1FF}]/u

export type LatinCheckResult =
  | { ok: true }
  | { ok: false; message: string }

export function checkLatinText(text: string): LatinCheckResult {
  const trimmed = text.trim()
  if (!trimmed) {
    return { ok: false, message: '请输入要书写的拉丁文字。' }
  }
  if (CJK.test(text)) {
    return {
      ok: false,
      message:
        '检测到中文、日文或韩文字符。lekhak-GPT 仅适合拉丁字母书写，请改用英文等拉丁文字。',
    }
  }
  if (EMOJI.test(text)) {
    return {
      ok: false,
      message: '检测到 emoji。模型主要支持拉丁字母，emoji 通常无法正确书写。',
    }
  }
  return { ok: true }
}