/**
 * Save text as a file. Works fully offline: the file is built in memory
 * (a Blob) and handed to the browser's normal download flow. Nothing is uploaded.
 */
export function downloadTextFile(fileName: string, content: string, mimeType: string): void {
  // A BOM helps Excel open UTF-8 CSV (₹, accents) correctly.
  const parts = mimeType.startsWith('text/csv') ? ['\uFEFF', content] : [content]
  const url = URL.createObjectURL(new Blob(parts, { type: mimeType }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.rel = 'noopener'
  document.body.append(link)
  link.click()
  link.remove()
  // Give the browser a moment to start the download before freeing memory.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
