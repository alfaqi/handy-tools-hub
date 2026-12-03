import { GlobalWorkerOptions } from "pdfjs-dist"
import pdfWorker from "pdfjs-dist/build/pdf.worker.mjs?url"

let configured = false

/** Share one pdf.js worker URL for viewer and extraction (patched worker). */
export function ensurePdfJsWorker() {
  if (configured) return
  GlobalWorkerOptions.workerSrc = pdfWorker
  configured = true
}