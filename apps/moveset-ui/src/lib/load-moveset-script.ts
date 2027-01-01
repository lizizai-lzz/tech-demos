const loaded = new Set<string>()

export function loadMovesetScript(id: string): Promise<void> {
  if (loaded.has(id)) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[data-moveset="${id}"]`)
    if (existing) {
      loaded.add(id)
      resolve()
      return
    }
    const script = document.createElement('script')
    script.src = `/vendor/moveset-ui/${id}.js`
    script.dataset.moveset = id
    script.onload = () => {
      loaded.add(id)
      resolve()
    }
    script.onerror = () => reject(new Error(`无法加载控件脚本：${id}.js`))
    document.head.appendChild(script)
  })
}