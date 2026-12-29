const SOI = 0xd8;
const EOI = 0xd9;
const TEM = 0x01;
const SOS = 0xda;
const COM = 0xfe;
const APP0 = 0xe0;
const RST_FIRST = 0xd0;
const RST_LAST = 0xd7;
const MAX_SEGMENT_LENGTH = 0xffff;
const MAX_COM_PAYLOAD = MAX_SEGMENT_LENGTH - 2;
const COM_OVERHEAD = 4;
const MAX_ADDED_PER_COM = COM_OVERHEAD + MAX_COM_PAYLOAD;
const JFIF_ID = [0x4a, 0x46, 0x49, 0x46, 0x00];

export interface JpegSegment {
  marker: number;
  markerOffset: number;
  length: number;
  payloadStart: number;
  payloadEnd: number;
}

export interface JpegStructure {
  width: number;
  height: number;
  segments: JpegSegment[];
  eoiOffset: number;
}

function isStandaloneMarker(marker: number): boolean {
  return marker === TEM || (marker >= RST_FIRST && marker <= RST_LAST);
}

function isStartOfFrame(marker: number): boolean {
  return (
    marker >= 0xc0 &&
    marker <= 0xcf &&
    marker !== 0xc4 &&
    marker !== 0xc8 &&
    marker !== 0xcc
  );
}

export function parseJpegStructure(bytes: Uint8Array): JpegStructure {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== SOI) {
    throw new Error('Not a valid JPEG (missing SOI marker)');
  }

  const segments: JpegSegment[] = [];
  let width = 0;
  let height = 0;
  let offset = 2;

  while (offset < bytes.length) {
    if (bytes[offset] !== 0xff) {
      throw new Error('Invalid JPEG marker at offset ' + offset);
    }
    while (offset < bytes.length && bytes[offset] === 0xff) {
      offset += 1;
    }
    if (offset >= bytes.length) {
      throw new Error('Truncated JPEG marker');
    }
    const marker = bytes[offset];
    const markerOffset = offset - 1;
    offset += 1;

    if (marker === EOI) {
      if (width === 0 || height === 0) {
        throw new Error('JPEG has no valid frame dimensions');
      }
      if (offset !== bytes.length) {
        throw new Error('Unexpected data after JPEG EOI marker');
      }
      return { width, height, segments, eoiOffset: markerOffset };
    }

    if (isStandaloneMarker(marker)) {
      continue;
    }

    if (offset + 2 > bytes.length) {
      throw new Error('Truncated JPEG segment length');
    }
    const length = (bytes[offset] << 8) | bytes[offset + 1];
    if (length < 2 || offset + length > bytes.length) {
      throw new Error('Invalid JPEG segment length at offset ' + markerOffset);
    }
    const payloadStart = offset + 2;
    const payloadEnd = offset + length;
    segments.push({ marker, markerOffset, length, payloadStart, payloadEnd });
    offset = payloadEnd;

    if (isStartOfFrame(marker)) {
      if (payloadEnd - payloadStart < 5) {
        throw new Error('Truncated JPEG SOF segment');
      }
      height = (bytes[payloadStart + 1] << 8) | bytes[payloadStart + 2];
      width = (bytes[payloadStart + 3] << 8) | bytes[payloadStart + 4];
      if (width === 0 || height === 0) {
        throw new Error('JPEG has zero pixel dimensions');
      }
    }

    if (marker === SOS) {
      let scanPos = payloadEnd;
      while (scanPos + 1 < bytes.length) {
        if (bytes[scanPos] !== 0xff) {
          scanPos += 1;
          continue;
        }
        const next = bytes[scanPos + 1];
        if (next === 0x00 || (next >= RST_FIRST && next <= RST_LAST) || next === 0xff) {
          scanPos += 2;
          continue;
        }
        offset = scanPos;
        break;
      }
      if (scanPos + 1 >= bytes.length) {
        throw new Error('JPEG scan data is not terminated by EOI');
      }
    }
  }

  throw new Error('JPEG is missing EOI marker');
}

function makeJfifSegment(dpi: number): Uint8Array {
  const segment = new Uint8Array(18);
  let i = 0;
  segment[i++] = 0xff;
  segment[i++] = APP0;
  segment[i++] = 0x00;
  segment[i++] = 16;
  segment.set(JFIF_ID, i);
  i += JFIF_ID.length;
  segment[i++] = 0x01;
  segment[i++] = 0x01;
  segment[i++] = 0x01;
  segment[i++] = (dpi >> 8) & 0xff;
  segment[i++] = dpi & 0xff;
  segment[i++] = (dpi >> 8) & 0xff;
  segment[i++] = dpi & 0xff;
  segment[i++] = 0x00;
  segment[i++] = 0x00;
  return segment;
}

function hasJfifIdentifier(bytes: Uint8Array, segment: JpegSegment): boolean {
  if (segment.payloadEnd - segment.payloadStart < JFIF_ID.length) {
    return false;
  }
  return JFIF_ID.every((value, index) => bytes[segment.payloadStart + index] === value);
}

function findJfifSegment(bytes: Uint8Array, structure: JpegStructure): JpegSegment | null {
  for (const segment of structure.segments) {
    if (segment.marker === SOS) break;
    if (segment.marker === APP0 && hasJfifIdentifier(bytes, segment)) {
      return segment;
    }
  }
  return null;
}

export function setJpegDensity(bytes: Uint8Array, dpi: number): Uint8Array {
  if (!Number.isInteger(dpi) || dpi < 1 || dpi > 0xffff) {
    throw new Error('DPI must be an integer between 1 and 65535');
  }
  const structure = parseJpegStructure(bytes);
  const jfif = findJfifSegment(bytes, structure);

  if (jfif) {
    if (jfif.payloadEnd - jfif.payloadStart < 14) {
      throw new Error('Invalid JFIF header');
    }
    const result = bytes.slice();
    const units = jfif.payloadStart + 7;
    const xDensity = jfif.payloadStart + 8;
    const yDensity = jfif.payloadStart + 10;
    result[units] = 0x01;
    result[xDensity] = (dpi >> 8) & 0xff;
    result[xDensity + 1] = dpi & 0xff;
    result[yDensity] = (dpi >> 8) & 0xff;
    result[yDensity + 1] = dpi & 0xff;
    return result;
  }

  const header = makeJfifSegment(dpi);
  const result = new Uint8Array(bytes.length + header.length);
  result.set(bytes.subarray(0, 2), 0);
  result.set(header, 2);
  result.set(bytes.subarray(2), 2 + header.length);
  return result;
}

export function readJpegDensity(bytes: Uint8Array): {
  units: number;
  xDensity: number;
  yDensity: number;
} | null {
  const structure = parseJpegStructure(bytes);
  const jfif = findJfifSegment(bytes, structure);
  if (!jfif || jfif.payloadEnd - jfif.payloadStart < 14) {
    return null;
  }
  const start = jfif.payloadStart;
  return {
    units: bytes[start + 7],
    xDensity: (bytes[start + 8] << 8) | bytes[start + 9],
    yDensity: (bytes[start + 10] << 8) | bytes[start + 11],
  };
}

function makeComSegment(payloadLength: number): Uint8Array {
  const segment = new Uint8Array(4 + payloadLength);
  segment[0] = 0xff;
  segment[1] = COM;
  segment[2] = ((payloadLength + 2) >> 8) & 0xff;
  segment[3] = (payloadLength + 2) & 0xff;
  segment.fill(0x20, 4);
  return segment;
}

export function padJpegWithComments(
  bytes: Uint8Array,
  minBytes: number,
  maxBytes: number,
): Uint8Array {
  const structure = parseJpegStructure(bytes);
  if (minBytes > maxBytes) {
    throw new Error('Padding bounds are invalid');
  }
  const missing = minBytes - bytes.length;
  if (missing <= 0) return bytes.slice();

  const count = Math.ceil(missing / MAX_ADDED_PER_COM);
  const canFit = missing < COM_OVERHEAD
    ? bytes.length + COM_OVERHEAD
    : bytes.length + missing;
  if (canFit > maxBytes) {
    throw new Error('Cannot pad JPEG within the maximum size limit');
  }

  const first = structure.segments[0];
  const insertAt = first && first.marker === APP0 && hasJfifIdentifier(bytes, first)
    ? first.payloadEnd
    : 2;
  const totalPayload = Math.max(0, missing - COM_OVERHEAD * count);
  const base = Math.floor(totalPayload / count);
  const remainder = totalPayload % count;
  const parts: Uint8Array[] = [bytes.subarray(0, insertAt)];
  for (let i = 0; i < count; i += 1) {
    parts.push(makeComSegment(base + (i < remainder ? 1 : 0)));
  }
  parts.push(bytes.subarray(insertAt));

  const added = COM_OVERHEAD * count + totalPayload;
  const result = new Uint8Array(bytes.length + added);
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

export function countCommentBytes(bytes: Uint8Array): number {
  const { segments } = parseJpegStructure(bytes);
  return segments
    .filter((segment) => segment.marker === COM)
    .reduce((total, segment) => total + segment.length + 2, 0);
}
