import ReactDiffViewer, { DiffMethod } from "react-diff-viewer-continued"

export function TextDiff({
  originalText,
  changedText,
  compareMethod,
  useDarkTheme,
}: {
  originalText: string
  changedText: string
  compareMethod: DiffMethod
  useDarkTheme: boolean
}) {
  return (
    <ReactDiffViewer
      oldValue={originalText}
      newValue={changedText}
      splitView
      compareMethod={compareMethod}
      useDarkTheme={useDarkTheme}
      leftTitle="Original text"
      rightTitle="Changed text"
      styles={{
        contentText: {
          wordBreak: "break-word",
          whiteSpace: "pre-wrap",
        },
      }}
    />
  )
}
