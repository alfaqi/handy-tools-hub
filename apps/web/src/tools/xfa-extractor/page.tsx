import { useCallback, useMemo, useRef, useState } from "react"
import { DownloadIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { CollapsiblePane } from "./components/collapsible-pane"
import { FileTree } from "./components/file-tree"
import { XfaPdfViewer, type XfaPdfViewerHandle } from "./components/pdf-viewer"
import { XmlViewer } from "./components/xml-viewer"
import { extractXfa, type ExtractedFile } from "./lib/extract-xfa"
import { findChangedXmlSteps, type XmlStep } from "./lib/xml-focus"
import { buildTree, buildZip, download } from "./lib/zip"

const PREVIEW_LIMIT = 200_000
const SYNC_DEBOUNCE_MS = 200

function isPdfBytes(bytes: Uint8Array) {
  return new TextDecoder().decode(bytes.subarray(0, 1024)).includes("%PDF-")
}

function defaultSelection(files: ExtractedFile[]) {
  return (
    files.find((entry) => entry.path.endsWith("data/data.xml"))?.path ??
    files.find((entry) => entry.path.endsWith("template.xml"))?.path ??
    ""
  )
}

function fileText(file: ExtractedFile | undefined) {
  if (!file) return ""
  const text = new TextDecoder().decode(file.data.subarray(0, PREVIEW_LIMIT))
  return file.data.length > PREVIEW_LIMIT ? `${text}\n\n… preview truncated …` : text
}

function locateUpdatedXml(previous: ExtractedFile[], next: ExtractedFile[], selected: string) {
  const preferred = [
    selected,
    ...next
      .filter((file) => file.path.endsWith("data/data.xml") || /datasets[^/]*\.xml$/i.test(file.path))
      .map((file) => file.path),
  ]
  const seen = new Set<string>()
  for (const path of preferred) {
    if (!path || seen.has(path)) continue
    seen.add(path)
    const steps = findChangedXmlSteps(
      fileText(previous.find((file) => file.path === path)),
      fileText(next.find((file) => file.path === path)),
    )
    if (steps) return { path, steps }
  }
  return null
}

export default function XfaExtractorPage() {
  const [fileName, setFileName] = useState("")
  const [files, setFiles] = useState<ExtractedFile[] | null>(null)
  const [selected, setSelected] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [dragging, setDragging] = useState(false)
  const [viewerBytes, setViewerBytes] = useState<Uint8Array | null>(null)
  const [viewerSession, setViewerSession] = useState(0)
  const [treeCollapsed, setTreeCollapsed] = useState(false)
  const [pdfCollapsed, setPdfCollapsed] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [xmlFocus, setXmlFocus] = useState<{ path: string; steps: XmlStep[]; token: number } | null>(null)

  const pdfRef = useRef<XfaPdfViewerHandle>(null)
  const filesRef = useRef(files)
  const selectedRef = useRef(selected)
  filesRef.current = files
  selectedRef.current = selected
  const syncGeneration = useRef(0)
  const syncTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const tree = useMemo(() => (files ? buildTree(files) : []), [files])
  const preview = useMemo(() => {
    const file = files?.find((entry) => entry.path === selected)
    if (!file) return ""
    const text = new TextDecoder().decode(file.data.subarray(0, PREVIEW_LIMIT))
    return file.data.length > PREVIEW_LIMIT ? `${text}\n\n… preview truncated …` : text
  }, [files, selected])

  const syncFromPdf = useCallback(async () => {
    const generation = ++syncGeneration.current
    setSyncing(true)
    try {
      const saved = await pdfRef.current?.saveDocument()
      if (!saved || generation !== syncGeneration.current) return
      const previous = filesRef.current ?? []
      const result = await extractXfa(saved, fileName)
      const located = locateUpdatedXml(previous, result.files, selectedRef.current)
      setFiles(result.files)
      if (located) {
        setSelected(located.path)
        setXmlFocus((current) => ({
          path: located.path,
          steps: located.steps,
          token: (current?.token ?? 0) + 1,
        }))
      }
    } catch {
      /* keep last good extract on transient save failures */
    } finally {
      if (generation === syncGeneration.current) setSyncing(false)
    }
  }, [fileName])

  const handleFieldChange = useCallback(() => {
    clearTimeout(syncTimer.current)
    syncTimer.current = setTimeout(() => {
      void syncFromPdf()
    }, SYNC_DEBOUNCE_MS)
  }, [syncFromPdf])

  async function handleFile(file?: File) {
    if (!file) return
    setBusy(true)
    setError("")
    setFiles(null)
    setSelected("")
    setViewerBytes(null)
    setXmlFocus(null)
    setFileName(file.name)
    clearTimeout(syncTimer.current)
    syncGeneration.current += 1
    try {
      const bytes = new Uint8Array(await file.arrayBuffer())
      const result = await extractXfa(bytes, file.name)
      setFiles(result.files)
      setSelected(defaultSelection(result.files) ?? "")
      if (isPdfBytes(bytes)) {
        setViewerBytes(bytes)
        setViewerSession((value) => value + 1)
        setPdfCollapsed(false)
      }
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Unknown error"
      setError(`Could not read this file: ${message}`)
    } finally {
      setBusy(false)
    }
  }

  async function handleExport() {
    if (!files?.length) return
    const base = files[0]?.path.split("/")[0] ?? "xfa"
    download(await buildZip(files), `${base}-xfa.zip`)
  }

  const showPdfPane = Boolean(viewerBytes?.length)

  return (
    <div className="flex w-full flex-col gap-6">
      <Card>
        <CardContent className="flex flex-col gap-4">
          <label
            className={cn(
              "flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-10 text-center text-sm text-muted-foreground",
              "hover:bg-accent hover:text-accent-foreground",
              dragging && "border-ring bg-accent text-accent-foreground",
            )}
            onDragOver={(event) => {
              event.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault()
              setDragging(false)
              void handleFile(event.dataTransfer.files[0])
            }}
          >
            <input
              type="file"
              accept=".pdf,.xdp,.xml,application/pdf"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ""
                void handleFile(file)
              }}
            />
            {busy ? "Extracting…" : fileName || "Drop a PDF, XDP, or XML file here, or click to choose"}
          </label>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          {files && files.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No XFA data found in “{fileName}”. It may be a regular (AcroForm) PDF.
            </p>
          )}
        </CardContent>
      </Card>

      {files && files.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {files.length} {files.length === 1 ? "file" : "files"} extracted
              {syncing ? " · syncing XML…" : ""}
            </p>
            <Button onClick={() => void handleExport()}>
              <DownloadIcon />
              Download ZIP
            </Button>
          </div>

          <div className="flex h-[calc(100svh-14rem)] min-h-96 flex-col gap-2 lg:flex-row">
            <CollapsiblePane
              title="Files"
              collapsed={treeCollapsed}
              onCollapsedChange={setTreeCollapsed}
              side="start"
              className={cn(!treeCollapsed && "w-full lg:w-72 xl:w-80")}
            >
              <div className="h-full overflow-auto">
                <FileTree tree={tree} selected={selected} onSelect={setSelected} />
              </div>
            </CollapsiblePane>

            {showPdfPane && viewerBytes && (
              <CollapsiblePane
                title="Live PDF"
                collapsed={pdfCollapsed}
                onCollapsedChange={setPdfCollapsed}
                side="middle"
                className={cn(!pdfCollapsed && "w-full lg:w-[28rem] xl:w-[32rem]")}
              >
                <XfaPdfViewer
                  key={viewerSession}
                  ref={pdfRef}
                  bytes={viewerBytes}
                  onFieldChange={handleFieldChange}
                />
              </CollapsiblePane>
            )}

            <div className="flex min-h-0 min-w-0 flex-1 flex-col rounded-xl border bg-card">
              <div className="shrink-0 border-b px-3 py-1.5">
                <span className="text-sm font-medium">XML</span>
              </div>
              <div className="min-h-0 flex-1 p-2">
                <XmlViewer
                  source={preview}
                  focusSteps={xmlFocus?.path === selected ? xmlFocus.steps : null}
                  focusToken={xmlFocus?.path === selected ? xmlFocus.token : 0}
                />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}