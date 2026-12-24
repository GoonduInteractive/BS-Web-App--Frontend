export function isRemoteImage(src: string): boolean {
  return /^https?:\/\//.test(src);
}
