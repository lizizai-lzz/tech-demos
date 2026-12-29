import { Button } from "@/components/ui/button"
import { useRef } from "react"

export function AboutDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null)

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="chrome-cta"
        onClick={() => dialogRef.current?.showModal()}
      >
        关于此演示
      </Button>
      <dialog ref={dialogRef} className="about-dialog">
        <form method="dialog">
          <h2>关于山间茶园视差演示</h2>
          <p>
            本页遵循 Google 开源 Agent Skill
            {" "}
            <a
              href="https://github.com/google-gemini/demolab/tree/main/skills/nano-banana-parallax"
              target="_blank"
              rel="noreferrer"
            >
              nano-banana-parallax
            </a>
            {" "}
            （Apache-2.0）中的固定舞台、三层视差与单向转场规则，由本仓库自研实现。
          </p>
          <p>
            上游仓库不带示例图层；4K 生成需 Nano Banana 3 与 GEMINI_API_KEY。此处所有 z-scene /
            z-mid / z-near 图层均为原创 SVG 绘制，运行时零 API 调用。
          </p>
          <p>
            灵感公开帖：
            {" "}
            <a
              href="https://x.com/JackWoth98/status/2130355135712743776"
              target="_blank"
              rel="noreferrer"
            >
              @JackWoth98
            </a>
          </p>
          <Button type="submit" variant="default" size="sm">
            关闭
          </Button>
        </form>
      </dialog>
    </>
  )
}