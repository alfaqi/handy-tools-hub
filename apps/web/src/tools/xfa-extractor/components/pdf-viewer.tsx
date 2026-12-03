import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from "react"
import { XfaLayer, getDocument, getXfaPageViewport, type PDFDocumentProxy } from "pdfjs-dist"

import { createPdfLinkService } from "../lib/pdf-link-service"
import { ensurePdfJsWorker } from "../lib/pdfjs-config"

import "pdfjs-dist/web/pdf_viewer.css"

ensurePdfJsWorker()

const RENDER_SCALE = 1.15

export type XfaPdfViewerHandle = {
  saveDocument: () => Promise<Uint8Array | null>
}

type XfaPdfViewerProps = {
  bytes: Uint8Array
  onFieldChange?: () => void
}

export const XfaPdfViewer = forwardRef(function XfaPdfViewer(
  { bytes, onFieldChange }: XfaPdfViewerProps,
  ref: Ref<XfaPdfViewerHandle>,
) {
  const hostRef = useRef<HTMLDivElement>(null)
  const docRef = useRef<PDFDocumentProxy | null>(null)
  const [phase, setPhase] = useState<"loading" | "ready" | "empty" | "error">("loading")
  const [error, setError] = useState("")

  useImperativeHandle(ref, () => ({
    async saveDocument() {
      const pdf = docRef.current
      if (!pdf) return null
      try {
        const data = await pdf.saveDocument()
        return new Uint8Array(data)
      } catch {
        return null
      }
    },
  }))

  useEffect(() => {
    let cancelled = false
    const loadingTask = getDocument({ data: bytes.slice(), enableXfa: true })

    void (async () => {
      setPhase("loading")
      setError("")
      try {
        const pdf = await loadingTask.promise
        if (cancelled) {
          void pdf.destroy()
          return
        }

        docRef.current = pdf
        const host = hostRef.current
        if (!host) return

        host.replaceChildren("")
        const linkService = createPdfLinkService(pdf.numPages)
        let rendered = 0

        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
          const page = await pdf.getPage(pageNumber)
          const xfaHtml = await page.getXfa()
          if (!xfaHtml) continue

          // XFA HTML is already top-to-bottom. The default viewport flips Y (PDF space).
          const viewport = getXfaPageViewport(xfaHtml, { scale: RENDER_SCALE }).clone({
            dontFlip: true,
          })
          const pageDiv = document.createElement("div")
          pageDiv.dir = "ltr"
          pageDiv.className = "relative mx-auto mb-4 bg-white shadow-sm dark:bg-zinc-900"
          pageDiv.style.width = `${viewport.width}px`
          pageDiv.style.height = `${viewport.height}px`

          const layerDiv = document.createElement("div")
          layerDiv.className = "xfaLayer"
          pageDiv.appendChild(layerDiv)
          host.appendChild(pageDiv)

          linkService.page = pageNumber
          XfaLayer.render({
            viewport,
            div: layerDiv,
            xfaHtml,
            annotationStorage: pdf.annotationStorage,
            linkService,
            intent: "display",
          })
          rendered += 1
        }

        setPhase(rendered > 0 ? "ready" : "empty")
      } catch (caught) {
        if (!cancelled) {
          const message = caught instanceof Error ? caught.message : "Failed to load PDF"
          setError(message)
          setPhase("error")
        }
      }
    })()

    return () => {
      cancelled = true
      void loadingTask.promise.then((pdf) => pdf.destroy()).catch(() => {})
      docRef.current = null
    }
  }, [bytes])

  useEffect(() => {
    if (phase !== "ready" || !onFieldChange) return
    const host = hostRef.current
    if (!host) return

    const notify = () => onFieldChange()
    host.addEventListener("input", notify, true)
    host.addEventListener("change", notify, true)
    return () => {
      host.removeEventListener("input", notify, true)
      host.removeEventListener("change", notify, true)
    }
  }, [phase, onFieldChange])

  return (
    <div className="flex h-full min-h-0 flex-col">
      {phase === "loading" && (
        <p className="shrink-0 px-3 py-2 text-sm text-muted-foreground">Loading live form…</p>
      )}
      {phase === "error" && (
        <p role="alert" className="shrink-0 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      {phase === "empty" && (
        <p className="shrink-0 px-3 py-2 text-sm text-muted-foreground">
          This PDF has no XFA layer PDF.js can display here.
        </p>
      )}
      <div ref={hostRef} className="min-h-0 flex-1 overflow-auto bg-muted/20 p-2" />
      <p className="shrink-0 border-t px-3 py-2 text-xs text-muted-foreground">
        Live preview uses PDF.js XFA support. Dynamic scripts and some advanced fields may not
        render or sync.
      </p>
    </div>
  )
})