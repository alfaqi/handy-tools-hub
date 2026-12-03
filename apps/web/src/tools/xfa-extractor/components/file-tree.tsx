import { useState } from "react"
import { FileIcon, FolderIcon, FolderOpenIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import type { TreeNode } from "../lib/zip"

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1048576).toFixed(1)} MB`
}

function Node({
  node,
  depth,
  selected,
  onSelect,
}: {
  node: TreeNode
  depth: number
  selected: string
  onSelect: (path: string) => void
}) {
  const [open, setOpen] = useState(true)
  const isFolder = Boolean(node.children)
  const pad = { paddingLeft: 8 + depth * 16 }

  if (!isFolder) {
    const active = selected === node.path
    return (
      <li>
        <button
          type="button"
          aria-pressed={active}
          style={pad}
          className={cn(
            "flex w-full items-center justify-between gap-2 rounded-md px-2 py-1 text-left text-sm hover:bg-accent",
            active && "bg-accent font-medium text-accent-foreground",
          )}
          onClick={() => onSelect(node.path)}
        >
          <span className="flex min-w-0 items-center gap-2">
            <FileIcon className="size-4 shrink-0 text-muted-foreground" />
            <span className="truncate">{node.name}</span>
          </span>
          <span className="shrink-0 text-xs text-muted-foreground">{formatSize(node.size ?? 0)}</span>
        </button>
      </li>
    )
  }

  const Folder = open ? FolderOpenIcon : FolderIcon
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        style={pad}
        className="flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-sm hover:bg-accent"
        onClick={() => setOpen(!open)}
      >
        <Folder className="size-4 shrink-0 text-muted-foreground" />
        <span className="truncate">{node.name}</span>
      </button>
      {open && (
        <ul>
          {node.children?.map((child) => (
            <Node
              key={child.path}
              node={child}
              depth={depth + 1}
              selected={selected}
              onSelect={onSelect}
            />
          ))}
        </ul>
      )}
    </li>
  )
}

export function FileTree({
  tree,
  selected,
  onSelect,
}: {
  tree: TreeNode[]
  selected: string
  onSelect: (path: string) => void
}) {
  return (
    <ul className="py-2">
      {tree.map((node) => (
        <Node key={node.path} node={node} depth={0} selected={selected} onSelect={onSelect} />
      ))}
    </ul>
  )
}
