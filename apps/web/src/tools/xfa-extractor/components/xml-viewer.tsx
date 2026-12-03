import { useEffect, useRef, useState } from "react"
import { ChevronRightIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import type { XmlStep } from "../lib/xml-focus"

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

function ElementView({
  element,
  depth,
  focusSteps,
  focusToken,
}: {
  element: Element
  depth: number
  focusSteps: XmlStep[] | null
  focusToken: number
}) {
  const children = meaningfulChildren(element)
  const onlyText = children.length === 1 && children[0]?.nodeType === Node.TEXT_NODE
  const inline = children.length === 0 || (onlyText && (children[0]?.textContent?.trim().length ?? 0) <= 80)
  const isTarget = focusSteps !== null && focusSteps.length === 0
  const [open, setOpen] = useState(depth < 2 || Boolean(focusSteps && focusSteps.length > 0))
  const rowRef = useRef<HTMLDivElement>(null)
  const pad = { paddingLeft: depth * 16 }
  const highlight = isTarget && "rounded-sm bg-amber-200/80 ring-1 ring-amber-500 dark:bg-amber-400/20"

  useEffect(() => {
    if (focusSteps && focusSteps.length > 0) setOpen(true)
  }, [focusToken, focusSteps])

  useEffect(() => {
    if (!isTarget || !rowRef.current) return
    const scroller = rowRef.current.closest("[data-xml-scroll]")
    if (!(scroller instanceof HTMLElement)) return
    const scrollerRect = scroller.getBoundingClientRect()
    const rowRect = rowRef.current.getBoundingClientRect()
    const top = rowRect.top - scrollerRect.top + scroller.scrollTop - scroller.clientHeight / 2 + rowRect.height / 2
    scroller.scrollTo({ top: Math.max(0, top), behavior: "smooth" })
  }, [focusToken, isTarget])

  if (inline) {
    return (
      <div ref={rowRef} style={pad} className={cn("break-all", highlight)}>
        <OpenTag element={element} close={children.length === 0 ? "empty" : "open"} />
        {onlyText && <span>{children[0]?.textContent?.trim()}</span>}
        {children.length > 0 && <CloseTag name={element.tagName} />}
      </div>
    )
  }

  return (
    <div ref={rowRef} style={pad} className={cn(highlight)}>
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
            <XmlNode
              key={index}
              node={node}
              depth={depth + 1}
              focusSteps={focusStepsForChild(node, children, focusSteps)}
              focusToken={focusToken}
            />
          ))}
          <div className="break-all pl-[1.125rem]">
            <CloseTag name={element.tagName} />
          </div>
        </>
      )}
    </div>
  )
}

function focusStepsForChild(node: ChildNode, siblings: ChildNode[], focusSteps: XmlStep[] | null) {
  if (!(node instanceof Element) || !focusSteps?.length) return null
  const [head, ...rest] = focusSteps
  if (node.localName !== head.tag) return null
  const index = siblings.filter((sibling) => sibling instanceof Element && sibling.localName === node.localName).indexOf(node)
  return index === head.index ? rest : null
}

function XmlNode({
  node,
  depth,
  focusSteps,
  focusToken,
}: {
  node: ChildNode
  depth: number
  focusSteps: XmlStep[] | null
  focusToken: number
}) {
  if (node instanceof Element) {
    return <ElementView element={node} depth={depth} focusSteps={focusSteps} focusToken={focusToken} />
  }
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

export function XmlViewer({
  source,
  focusSteps = null,
  focusToken = 0,
}: {
  source: string
  focusSteps?: XmlStep[] | null
  focusToken?: number
}) {
  if (!source) {
    return (
      <div className="flex h-full min-h-48 items-center justify-center rounded-xl border bg-muted/30 p-4 text-sm text-muted-foreground">
        Select a file to preview it.
      </div>
    )
  }

  const doc = new DOMParser().parseFromString(source, "application/xml")
  const xml = doc.getElementsByTagName("parsererror").length === 0

  if (!xml) {
    return (
      <pre className="h-full min-h-48 overflow-auto rounded-xl border bg-muted/30 p-4 font-mono text-xs leading-relaxed break-all whitespace-pre-wrap">
        {plainText(source)}
      </pre>
    )
  }

  return (
    <div data-xml-scroll className="h-full min-h-48 overflow-auto rounded-xl border bg-muted/30 p-3 font-mono text-xs leading-6">
      <ElementView element={doc.documentElement} depth={0} focusSteps={focusSteps} focusToken={focusToken} />
    </div>
  )
}
