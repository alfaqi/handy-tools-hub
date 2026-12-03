import JSZip from "jszip"

import type { ExtractedFile } from "./extract-xfa"

export type TreeNode = {
  name: string
  path: string
  size?: number
  children?: TreeNode[]
}

/** Build a ZIP from extracted files and return it as a Blob. */
export function buildZip(files: ExtractedFile[]) {
  const zip = new JSZip()
  for (const { path, data } of files) zip.file(path, data)
  return zip.generateAsync({ type: "blob", compression: "DEFLATE" })
}

/** Trigger a browser download for a Blob. */
export function download(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}

/** Turn flat file paths into a nested tree. */
export function buildTree(files: ExtractedFile[]) {
  const root: TreeNode = { name: "", path: "", children: [] }
  for (const file of files) {
    let node = root
    const parts = file.path.split("/")
    parts.forEach((part, index) => {
      const isFile = index === parts.length - 1
      const children = node.children ?? []
      node.children = children
      let child = children.find((entry) => entry.name === part)
      if (!child) {
        child = isFile
          ? { name: part, path: file.path, size: file.data.length }
          : { name: part, path: parts.slice(0, index + 1).join("/"), children: [] }
        children.push(child)
      }
      node = child
    })
  }
  return root.children ?? []
}
