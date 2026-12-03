import { getDocument } from "pdfjs-dist"

import { splitXdp } from "./xdp-split"
import { ensurePdfJsWorker } from "./pdfjs-config"

const encoder = new TextEncoder()

type Packet = {
  name: string
  bytes: Uint8Array
}

function normalizePacketName(name: string) {
  if (name === "xdp:xdp") return "preamble"
  if (name === "</xdp:xdp>") return "postamble"
  return name
}

type PdfJsTransport = {
  messageHandler: {
    sendWithPromise: (action: string, data: unknown) => Promise<Record<string, string> | null>
  }
}

/**
 * Read XFA packet streams via pdf.js (handles Standard encryption and object streams
 * that pdf-lib does not resolve).
 */
export async function readPdfPacketsWithPdfJs(bytes: Uint8Array) {
  ensurePdfJsWorker()
  const loadingTask = getDocument({
    data: bytes.slice(),
    enableXfa: true,
    password: "",
    isEvalSupported: false,
  })

  const pdf = await loadingTask.promise
  try {
    const transport = pdf as unknown as { _transport: PdfJsTransport }
    const streams = await transport._transport.messageHandler.sendWithPromise(
      "GetXfaExtractPackets",
      null,
    )
    if (!streams) return { packets: [] as Packet[], singleStream: false }

    const onlyXdp = Object.keys(streams).length === 1 && streams["xdp:xdp"]
    if (onlyXdp) {
      return {
        packets: splitXdp(encoder.encode(streams["xdp:xdp"])),
        singleStream: true,
      }
    }

    const packets: Packet[] = []
    for (const [rawName, text] of Object.entries(streams)) {
      packets.push({
        name: normalizePacketName(rawName),
        bytes: encoder.encode(text),
      })
    }
    return { packets, singleStream: false }
  } finally {
    void pdf.destroy()
  }
}