const encoder = new TextEncoder()
const decoder = new TextDecoder("utf-8")

type Packet = {
  name: string
  bytes: Uint8Array
}

function parseXml(text: string) {
  const doc = new DOMParser().parseFromString(text, "application/xml")
  return doc.getElementsByTagName("parsererror").length ? null : doc
}

/** A single XDP document becomes one packet per top-level child element. */
export function splitXdp(bytes: Uint8Array): Packet[] {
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