import type { IPDFLinkService } from "pdfjs-dist/types/web/interfaces"

/** Minimal link service for `XfaLayer.render` (navigation is unused in this tool). */
export function createPdfLinkService(pagesCount: number): IPDFLinkService {
  let currentPage = 1
  let externalLinkEnabled = true

  return {
    get pagesCount() {
      return pagesCount
    },
    set page(value: number) {
      currentPage = value
    },
    get page() {
      return currentPage
    },
    set rotation(_value: number) {},
    get rotation() {
      return 0
    },
    get isInPresentationMode() {
      return false
    },
    set externalLinkEnabled(value: boolean) {
      externalLinkEnabled = value
    },
    get externalLinkEnabled() {
      return externalLinkEnabled
    },
    goToDestination: async () => {},
    goToPage: () => {},
    goToXY: () => {},
    addLinkAttributes: () => {},
    getDestinationHash: () => "#",
    getAnchorUrl: () => "#",
    setHash: () => {},
    executeNamedAction: () => {},
    executeSetOCGState: () => {},
  }
}