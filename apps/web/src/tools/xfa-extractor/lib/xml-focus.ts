export type XmlStep = {
  tag: string
  index: number
}

function ownText(element: Element) {
  return Array.from(element.childNodes)
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .map((node) => node.textContent ?? "")
    .join("")
    .trim()
}

function elementChildren(element: Element) {
  return Array.from(element.children)
}

/** First element whose own text or shape differs, as steps from `root` (not including root). */
function changedElement(before: Element, after: Element): Element | null {
  if (before.localName !== after.localName || ownText(before) !== ownText(after)) return after

  const previous = elementChildren(before)
  const next = elementChildren(after)
  const count = Math.max(previous.length, next.length)
  for (let index = 0; index < count; index += 1) {
    const left = previous[index]
    const right = next[index]
    if (!right) return after
    if (!left || left.localName !== right.localName) return right
    const nested = changedElement(left, right)
    if (nested) return nested
  }
  return null
}

function stepsFromRoot(root: Element, target: Element): XmlStep[] {
  const steps: XmlStep[] = []
  let node: Element | null = target
  while (node && node !== root) {
    const parent: Element | null = node.parentElement
    if (!parent) break
    const same = Array.from(parent.children).filter((child) => child.localName === node!.localName)
    steps.unshift({ tag: node.localName, index: same.indexOf(node) })
    node = parent
  }
  return steps
}

/** Path of the first node whose text changed between two XML documents. */
export function findChangedXmlSteps(before: string, after: string): XmlStep[] | null {
  if (before === after) return null
  const previous = new DOMParser().parseFromString(before, "application/xml")
  const next = new DOMParser().parseFromString(after, "application/xml")
  if (previous.getElementsByTagName("parsererror").length) return null
  if (next.getElementsByTagName("parsererror").length) return null

  const changed = changedElement(previous.documentElement, next.documentElement)
  if (!changed || changed === next.documentElement) {
    return changed ? [] : null
  }
  return stepsFromRoot(next.documentElement, changed)
}
