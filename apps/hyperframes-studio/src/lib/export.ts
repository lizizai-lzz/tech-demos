export const RENDER_CLI_COMMAND = "npx hyperframes render index.html"

export function downloadIndexHtml(html: string, filename = "index.html"): void {
  const blob = new Blob([html], { type: "text/html;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}

export async function copyRenderCommand(
  command = RENDER_CLI_COMMAND,
): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(command)
    return true
  } catch {
    return false
  }
}