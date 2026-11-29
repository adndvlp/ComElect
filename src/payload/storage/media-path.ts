export function validMediaFilename(filename: unknown): filename is string {
  return typeof filename === "string" && filename !== "" && filename !== "." && filename !== ".."
    && !/[/\\\p{Cc}]/u.test(filename) && !/%2f|%5c/i.test(filename);
}

export function mediaFileURL(filename: string, publicBase?: string) {
  if (!validMediaFilename(filename)) throw new Error("Invalid media filename");
  return `${publicBase ?? "/api/media/file"}/${encodeURIComponent(filename)}`;
}
