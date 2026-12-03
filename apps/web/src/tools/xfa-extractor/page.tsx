import { useMemo, useState } from "react"
import { DownloadIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { FileTree } from "./components/file-tree"
import { XmlViewer } from "./components/xml-viewer"
import { extractXfa, type ExtractedFile } from "./lib/extract-xfa"
import { buildTree, buildZip, download } from "./lib/zip"

const PREVIEW_LIMIT = 200_000

export default function XfaExtractorPage() {
  const [fileName, setFileName] = useState("")
  const [files, setFiles] = useState<ExtractedFile[] | null>(null)
  const [selected, setSelected] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [dragging, setDragging] = useState(false)

  const tree = useMemo(() => (files ? buildTree(files) : []), [files])
  const preview = useMemo(() => {
    const file = files?.find((entry) => entry.path === selected)
    if (!file) return ""
    const text = new TextDecoder().decode(file.data.subarray(0, PREVIEW_LIMIT))
    return file.data.length > PREVIEW_LIMIT ? `${text}\n\n… preview truncated …` : text
  }, [files, selected])

  async function handleFile(file?: File) {
    if (!file) return
    setBusy(true)
    setError("")
    setFiles(null)
    setSelected("")
    setFileName(file.name)
    try {
      const bytes = new Uint8Array(await file.arrayBuffer())
      const result = await extractXfa(bytes, file.name)
      setFiles(result.files)
      setSelected(result.files.find((entry) => entry.path.endsWith("template.xml"))?.path ?? "")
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
            </p>
            <Button onClick={() => void handleExport()}>
              <DownloadIcon />
              Download ZIP
            </Button>
          </div>
          <div className="grid gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
            <div className="max-h-[32rem] overflow-auto rounded-xl border">
              <FileTree tree={tree} selected={selected} onSelect={setSelected} />
            </div>
            <XmlViewer source={preview} />
          </div>
        </>
      )}
    </div>
  )
}
