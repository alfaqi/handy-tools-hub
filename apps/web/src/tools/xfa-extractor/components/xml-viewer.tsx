import { useState } from "react"
import { ChevronRightIcon } from "lucide-react"

import { cn } from "@/lib/utils"

const tagClass = "text-sky-700 dark:text-sky-300"
const nameClass = "text-amber-700 dark:text-amber-300"
const valueClass = "text-emerald-700 dark:text-emerald-300"
const punctClass = "text-muted-foreground"

function meaningfulChildren(element: Element) {
  return Array.from(element.childNodes).filter((node) => {
    if (node.nodeType === Node.TEXT_NODE) return Boolean(node.textContent?.trim())
    return node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.COMMENT_NODE
  })
}

function Attributes({ element }: { element: Element }) {
  return Array.from(element.attributes).map((attribute) => (
    <span key={attribute.name}>
      {" "}
      <span className={nameClass}>{attribute.name}</span>
      <span className={punctClass}>=</span>
      <span className={valueClass}>&quot;{attribute.value}&quot;</span>
    </span>
  ))
}

function OpenTag({ element, close }: { element: Element; close: "open" | "empty" }) {
  return (
    <>
      <span className={punctClass}>&lt;</span>
      <span className={tagClass}>{element.tagName}</span>
      <Attributes element={element} />
      <span className={punctClass}>{close === "empty" ? " />" : ">"}</span>
    </>
  )
}

function CloseTag({ name }: { name: string }) {
  return (
    <>
      <span className={punctClass}>&lt;/</span>
      <span className={tagClass}>{name}</span>
      <span className={punctClass}>&gt;</span>
    </>
  )
}

function ElementView({ element, depth }: { element: Element; depth: number }) {
  const children = meaningfulChildren(element)
  const onlyText = children.length === 1 && children[0]?.nodeType === Node.TEXT_NODE
  const inline = children.length === 0 || (onlyText && (children[0]?.textContent?.trim().length ?? 0) <= 80)
  const [open, setOpen] = useState(depth < 2)
  const pad = { paddingLeft: depth * 16 }

  if (inline) {
    return (
      <div style={pad} className="break-all">
        <OpenTag element={element} close={children.length === 0 ? "empty" : "open"} />
        {onlyText && <span>{children[0]?.textContent?.trim()}</span>}
        {children.length > 0 && <CloseTag name={element.tagName} />}
      </div>
    )
  }

  return (
    <div style={pad}>
      <button
        type="button"
        aria-expanded={open}
        aria-label={`${open ? "Collapse" : "Expand"} ${element.tagName}`}
        className="inline-flex max-w-full items-start gap-1 break-all rounded-sm text-left hover:bg-accent"
        onClick={() => setOpen((value) => !value)}
      >
        <ChevronRightIcon className={cn("mt-0.5 size-3.5 shrink-0 text-muted-foreground", open && "rotate-90")} />
        <span>
          <OpenTag element={element} close="open" />
          {!open && (
            <>
              <span className={punctClass}>…</span>
              <CloseTag name={element.tagName} />
            </>
          )}
        </span>
      </button>
          {open && (
        <>
          {children.map((node, index) => (
            <XmlNode key={index} node={node} depth={depth + 1} />
          ))}
          <div className="break-all pl-[1.125rem]">
            <CloseTag name={element.tagName} />
          </div>
        </>
      )}
    </div>
  )
}

function XmlNode({ node, depth }: { node: ChildNode; depth: number }) {
  if (node instanceof Element) return <ElementView element={node} depth={depth} />
  if (node.nodeType === Node.COMMENT_NODE) {
    return (
      <div style={{ paddingLeft: depth * 16 }} className={cn("break-all", punctClass)}>
        &lt;!-- {node.textContent?.trim()} --&gt;
      </div>
    )
  }
  return (
    <div style={{ paddingLeft: depth * 16 }} className="break-all">
      {node.textContent?.trim()}
    </div>
  )
}

function plainText(source: string) {
  try {
    return JSON.stringify(JSON.parse(source), null, 2)
  } catch {
    return source
  }
}

export function XmlViewer({ source }: { source: string }) {
  if (!source) {
    return (
      <div className="flex max-h-[32rem] min-h-64 items-center justify-center rounded-xl border bg-muted/30 p-4 text-sm text-muted-foreground">
        Select a file to preview it.
      </div>
    )
  }

  const doc = new DOMParser().parseFromString(source, "application/xml")
  const xml = doc.getElementsByTagName("parsererror").length === 0

  if (!xml) {
    return (
      <pre className="max-h-[32rem] min-h-64 overflow-auto rounded-xl border bg-muted/30 p-4 font-mono text-xs leading-relaxed break-all whitespace-pre-wrap">
        {plainText(source)}
      </pre>
    )
  }

  return (
    <div className="max-h-[32rem] min-h-64 overflow-auto rounded-xl border bg-muted/30 p-3 font-mono text-xs leading-6">
      <ElementView element={doc.documentElement} depth={0} />
    </div>
  )
}
