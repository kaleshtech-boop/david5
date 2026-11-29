/** Splits a running MJPEG byte stream into complete JPEG pictures; `rest` holds the unfinished tail. */
export function takeJpegFrames(buffer: Uint8Array<ArrayBuffer>): { frames: Uint8Array<ArrayBuffer>[]; rest: Uint8Array<ArrayBuffer> } {
  const frames: Uint8Array<ArrayBuffer>[] = [];
  let cursor = 0;
  let start = -1;
  for (let index = 0; index < buffer.length - 1; index++) {
    if (buffer[index] !== 0xff) continue;
    const next = buffer[index + 1];
    if (start < 0 && next === 0xd8) {
      start = index;
      index++;
    } else if (start >= 0 && next === 0xd9) {
      frames.push(buffer.slice(start, index + 2));
      cursor = index + 2;
      start = -1;
      index++;
    }
  }
  const rest = start >= 0 ? buffer.slice(start) : buffer.slice(Math.max(cursor, buffer.length - 1));
  return { frames, rest };
}
