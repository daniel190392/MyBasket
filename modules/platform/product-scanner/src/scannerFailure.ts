// `analysis-failed` can arrive on every frame while the camera keeps working.
export function isBlockingScannerError(code: string): boolean {
  return code !== 'analysis-failed';
}
