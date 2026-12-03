/**
 * Adds `GetXfaExtractPackets` to pdf.js workers so we can read XFA streams from
 * PDFs pdf-lib cannot parse (e.g. Standard-encrypted government forms).
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "node_modules", "pdfjs-dist")
const targets = ["legacy/build/pdf.worker.mjs", "build/pdf.worker.mjs"]

const marker = 'handler.on("GetXfaExtractPackets"'
const snippet = `    handler.on("GetXfaExtractPackets", function (data) {
      return pdfManager.ensureCatalog("acroForm").then(function (acroForm) {
        const xfa = acroForm?.get("XFA");
        if (xfa instanceof BaseStream && !xfa.isEmpty) {
          return {
            "xdp:xdp": stringToUTF8String(xfa.getString()),
          };
        }
        if (!Array.isArray(xfa) || xfa.length < 2) {
          return null;
        }
        const xref = pdfManager.pdfDocument.xref;
        const packets = Object.create(null);
        for (let i = 0; i + 1 < xfa.length; i += 2) {
          const name = String(xfa[i]);
          const stream = xref.fetchIfRef(xfa[i + 1]);
          if (!(stream instanceof BaseStream) || stream.isEmpty) {
            continue;
          }
          try {
            packets[name] = stringToUTF8String(stream.getString());
          } catch {
            warn(\`XFA extract: skipped packet "\${name}" (decode error).\`);
          }
        }
        return packets;
      });
    });
`

const anchor = `    handler.on("GetData", function (data) {
      return pdfManager.requestLoadedStream().then(stream => stream.bytes);
    });`

let patched = 0
for (const relative of targets) {
  const path = join(root, relative)
  if (!existsSync(path)) continue
  const source = readFileSync(path, "utf8")
  if (source.includes(marker)) {
    patched += 1
    continue
  }
  if (!source.includes(anchor)) {
    console.warn(`[patch-pdfjs-xfa-extract] Anchor not found in ${relative}; skip.`)
    continue
  }
  writeFileSync(path, source.replace(anchor, `${anchor}\n${snippet}`), "utf8")
  patched += 1
  console.log(`[patch-pdfjs-xfa-extract] Patched ${relative}`)
}

if (patched === 0) {
  console.warn("[patch-pdfjs-xfa-extract] No pdf.js worker files were patched.")
}