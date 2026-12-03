import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFRawStream,
  PDFStream,
  PDFString,
  decodePDFRawStream,
} from "pdf-lib"

const encoder = new TextEncoder()
const decoder = new TextDecoder("utf-8")

export type ExtractedFile = {
  path: string
  data: Uint8Array
}

type Packet = {
  name: string
  bytes: Uint8Array
}

function streamBytes(stream: PDFStream) {
  return stream instanceof PDFRawStream ? decodePDFRawStream(stream).decode() : stream.getContents()
}

function safeName(name: string) {
  return name.replace(/[^\w.-]+/g, "_").replace(/^_+|_+$/g, "") || "unnamed"
}

function parseXml(text: string) {
  const doc = new DOMParser().parseFromString(text, "application/xml")
  return doc.getElementsByTagName("parsererror").length ? null : doc
}

/** A single XDP document becomes one packet per top-level child element. */
function splitXdp(bytes: Uint8Array): Packet[] {
  const doc = parseXml(decoder.decode(bytes))
  if (!doc) return [{ name: "xdp", bytes }]
  const serializer = new XMLSerializer()
  return Array.from(doc.documentElement.children).map((element) => ({
    name: element.localName,
    bytes: encoder.encode(
      `<?xml version="1.0" encoding="UTF-8"?>\n${serializer.serializeToString(element)}`,
    ),
  }))
}

/**
 * Read the AcroForm /XFA entry of a PDF.
 * It is either an array of [name, stream, name, stream, ...] or one XDP stream.
 */
async function readPdfPackets(bytes: Uint8Array) {
  const pdf = await PDFDocument.load(bytes, {
    ignoreEncryption: true,
    updateMetadata: false,
    throwOnInvalidObject: false,
  })

  const acroForm = pdf.catalog.lookupMaybe(PDFName.of("AcroForm"), PDFDict)
  const xfa = acroForm?.lookup(PDFName.of("XFA"))
  if (!xfa) return { packets: [] as Packet[], singleStream: false }

  if (xfa instanceof PDFArray) {
    const packets: Packet[] = []
    for (let index = 0; index + 1 < xfa.size(); index += 2) {
      const label = xfa.lookup(index)
      const stream = xfa.lookup(index + 1)
      if (!(stream instanceof PDFStream)) continue
      const name =
        label instanceof PDFString || label instanceof PDFHexString
          ? label.decodeText()
          : `packet-${index / 2}`
      packets.push({ name, bytes: streamBytes(stream) })
    }
    return { packets, singleStream: false }
  }

  if (xfa instanceof PDFStream) {
    return { packets: splitXdp(streamBytes(xfa)), singleStream: true }
  }
  return { packets: [] as Packet[], singleStream: false }
}

/** Pull <xfa:data> out of the datasets packet, if present. */
function extractData(datasetsBytes: Uint8Array) {
  const doc = parseXml(decoder.decode(datasetsBytes))
  const data =
    doc && Array.from(doc.documentElement.children).find((child) => child.localName === "data")
  if (!data) return null
  return encoder.encode(
    `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(data)}`,
  )
}

/**
 * Extract XFA content from a PDF or a raw .xdp file.
 */
export async function extractXfa(bytes: Uint8Array, fileName: string) {
  const base = safeName(fileName.replace(/\.(pdf|xdp|xml)$/i, ""))
  const isPdf = decoder.decode(bytes.subarray(0, 1024)).includes("%PDF-")

  let packets: Packet[]
  let singleStream = false
  if (isPdf) {
    ;({ packets, singleStream } = await readPdfPackets(bytes))
  } else {
    packets = splitXdp(bytes)
    singleStream = true
  }
  if (!packets.length) return { files: [] as ExtractedFile[], packetCount: 0 }

  const files: ExtractedFile[] = []
  const used = new Set<string>()
  const add = (path: string, data: Uint8Array) => files.push({ path: `${base}/${path}`, data })

  for (const { name, bytes: data } of packets) {
    // "preamble" and "postamble" are XML fragments, not standalone documents.
    const extension = name === "preamble" || name === "postamble" ? "txt" : "xml"
    let file = `${safeName(name)}.${extension}`
    for (let n = 2; used.has(file); n += 1) file = `${safeName(name)}_${n}.${extension}`
    used.add(file)
    add(`packets/${file}`, data)

    if (name === "datasets") {
      const formData = extractData(data)
      if (formData) add("data/data.xml", formData)
    }
  }

  // Reassemble the packets into a complete XDP document (only for the array form).
  if (!singleStream) {
    const parts = packets.map((packet) => packet.bytes)
    const full = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0))
    let offset = 0
    for (const part of parts) {
      full.set(part, offset)
      offset += part.length
    }
    add("form.xdp", full)
  }

  add(
    "manifest.json",
    encoder.encode(
      JSON.stringify(
        {
          source: fileName,
          packets: packets.map((packet) => ({ name: packet.name, bytes: packet.bytes.length })),
          files: files.map((file) => file.path.slice(base.length + 1)),
        },
        null,
        2,
      ),
    ),
  )

  return { files, packetCount: packets.length }
}
