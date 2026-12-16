"use client";

import * as React from "react";

/**
 * Pure TypeScript ISO/IEC 18004 QR Code Matrix generator (Versions 1..8, Error Correction L).
 * Zero external packages required; generates a real scannable SVG QR code for any BN911 invite URL.
 */

const TOTAL_CODEWORDS_BY_VER: ReadonlyArray<{
  version: number;
  size: number;
  dataCodewords: number;
  ecPerBlock: number;
  blocks: number;
  align: number[];
}> = [
  { version: 1, size: 21, dataCodewords: 19, ecPerBlock: 7, blocks: 1, align: [] },
  { version: 2, size: 25, dataCodewords: 34, ecPerBlock: 10, blocks: 1, align: [6, 18] },
  { version: 3, size: 29, dataCodewords: 55, ecPerBlock: 15, blocks: 1, align: [6, 22] },
  { version: 4, size: 33, dataCodewords: 80, ecPerBlock: 20, blocks: 1, align: [6, 26] },
  { version: 5, size: 37, dataCodewords: 108, ecPerBlock: 26, blocks: 1, align: [6, 30] },
  { version: 6, size: 41, dataCodewords: 136, ecPerBlock: 18, blocks: 2, align: [6, 34] },
  { version: 7, size: 45, dataCodewords: 156, ecPerBlock: 20, blocks: 2, align: [6, 22, 38] },
  { version: 8, size: 49, dataCodewords: 194, ecPerBlock: 24, blocks: 2, align: [6, 24, 42] },
];

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) {
      x ^= 0x11d;
    }
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function buildRsGenerator(degree: number): number[] {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array<number>(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly.slice(1);
}

function computeRsRemainder(data: number[], ecLen: number): number[] {
  const gen = buildRsGenerator(ecLen);
  const res = new Array<number>(ecLen).fill(0);
  for (const byte of data) {
    const factor = byte ^ res[0];
    res.shift();
    res.push(0);
    if (factor !== 0) {
      for (let i = 0; i < ecLen; i++) {
        res[i] ^= gfMul(gen[i], factor);
      }
    }
  }
  return res;
}

function buildQrMatrix(text: string): boolean[][] {
  const utf8 = new TextEncoder().encode(text);
  const spec =
    TOTAL_CODEWORDS_BY_VER.find((v) => v.dataCodewords >= utf8.length + 2) ??
    TOTAL_CODEWORDS_BY_VER[TOTAL_CODEWORDS_BY_VER.length - 1];

  const { version, size, dataCodewords, ecPerBlock, blocks, align } = spec;
  const maxPayload = dataCodewords - 2;
  const payload = utf8.slice(0, maxPayload);

  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >> i) & 1);
    }
  };

  // Mode: Byte (0100), count (8 bits for versions 1-9)
  pushBits(0b0100, 4);
  pushBits(payload.length, 8);
  for (let i = 0; i < payload.length; i += 1) {
    pushBits(payload[i], 8);
  }
  const targetBits = dataCodewords * 8;
  pushBits(0, Math.min(4, targetBits - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (bits.length < targetBits) {
    pushBits(padBytes[padIdx % 2], 8);
    padIdx++;
  }

  const codewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    codewords.push(byte);
  }

  const blockSize = Math.floor(codewords.length / blocks);
  const dataBlocks: number[][] = [];
  const ecBlocks: number[][] = [];
  let cursor = 0;
  for (let b = 0; b < blocks; b++) {
    const len = b === blocks - 1 ? codewords.length - cursor : blockSize;
    const chunk = codewords.slice(cursor, cursor + len);
    cursor += len;
    dataBlocks.push(chunk);
    ecBlocks.push(computeRsRemainder(chunk, ecPerBlock));
  }

  const finalCodewords: number[] = [];
  const maxDataLen = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of dataBlocks) {
      if (i < blk.length) finalCodewords.push(blk[i]);
    }
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (const blk of ecBlocks) {
      if (i < blk.length) finalCodewords.push(blk[i]);
    }
  }

  const modules: (boolean | null)[][] = Array.from({ length: size }, () =>
    Array<boolean | null>(size).fill(null)
  );
  const isFunc: boolean[][] = Array.from({ length: size }, () =>
    Array<boolean>(size).fill(false)
  );

  const setFunc = (r: number, c: number, dark: boolean) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    modules[r][c] = dark;
    isFunc[r][c] = true;
  };

  const drawFinder = (top: number, left: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const nr = top + r;
        const nc = left + c;
        if (nr < 0 || nc < 0 || nr >= size || nc >= size) continue;
        if (r === -1 || r === 7 || c === -1 || c === 7) {
          setFunc(nr, nc, false);
        } else {
          const border = r === 0 || r === 6 || c === 0 || c === 6;
          const center = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          setFunc(nr, nc, border || center);
        }
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Alignment patterns
  for (const r of align) {
    for (const c of align) {
      if (
        (r < 8 && c < 8) ||
        (r < 8 && c >= size - 8) ||
        (r >= size - 8 && c < 8)
      ) {
        continue;
      }
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const edge = Math.abs(dr) === 2 || Math.abs(dc) === 2;
          const center = dr === 0 && dc === 0;
          setFunc(r + dr, c + dc, edge || center);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    if (!isFunc[6][i]) setFunc(6, i, i % 2 === 0);
    if (!isFunc[i][6]) setFunc(i, 6, i % 2 === 0);
  }

  // Dark module & reserve format info slots
  setFunc(size - 8, 8, true);
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      if (!isFunc[8][i]) setFunc(8, i, false);
      if (!isFunc[i][8]) setFunc(i, 8, false);
    }
  }
  for (let i = 0; i < 8; i++) {
    if (!isFunc[8][size - 1 - i]) setFunc(8, size - 1 - i, false);
    if (i < 7 && !isFunc[size - 1 - i][8]) setFunc(size - 1 - i, 8, false);
  }
  if (version >= 7) {
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 3; c++) {
        setFunc(r, size - 11 + c, false);
        setFunc(size - 11 + c, r, false);
      }
    }
  }

  // Place data bits in zig-zag columns (Mask 0: (r + c) % 2 === 0)
  const bitStream: number[] = [];
  for (const cw of finalCodewords) {
    for (let b = 7; b >= 0; b--) bitStream.push((cw >> b) & 1);
  }

  let bitIdx = 0;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = right - dx;
        if (!isFunc[r][c]) {
          const bit = bitIdx < bitStream.length ? bitStream[bitIdx++] : 0;
          const mask = (r + c) % 2 === 0 ? 1 : 0;
          modules[r][c] = (bit ^ mask) === 1;
        }
      }
    }
    upward = !upward;
  }

  // Encode format bits for Error Correction L (01) + Mask 0 (000) -> 01000
  // Precomputed BCH(15,5) masked with 101010000010010 = 111011111000100 (0x77C4)
  const formatBits = 0x77c4;
  for (let i = 0; i < 15; i++) {
    const bit = ((formatBits >> (14 - i)) & 1) === 1;
    if (i < 6) setFunc(8, i, bit);
    else if (i === 6) setFunc(8, 7, bit);
    else if (i === 7) setFunc(8, 8, bit);
    else if (i === 8) setFunc(7, 8, bit);
    else setFunc(14 - i, 8, bit);

    if (i < 7) setFunc(size - 1 - i, 8, bit);
    else setFunc(8, size - 15 + i, bit);
  }

  // Version info for >= 7 (7: 0x07C94, 8: 0x085BC)
  if (version === 7 || version === 8) {
    const vBits = version === 7 ? 0x07c94 : 0x085bc;
    for (let i = 0; i < 18; i++) {
      const bit = ((vBits >> i) & 1) === 1;
      const r = Math.floor(i / 3);
      const c = size - 11 + (i % 3);
      setFunc(r, c, bit);
      setFunc(c, r, bit);
    }
  }

  return modules.map((row) => row.map((cell) => Boolean(cell)));
}

export interface QrCodeSvgProps {
  value: string;
  size?: number;
  className?: string;
  svgRef?: React.RefObject<SVGSVGElement>;
}

export function QrCodeSvg({
  value,
  size = 112,
  className,
  svgRef,
}: QrCodeSvgProps) {
  const matrix = React.useMemo(
    () => buildQrMatrix(value || "https://bn911.com"),
    [value]
  );
  const dim = matrix.length;
  const quiet = 2;
  const viewDim = dim + quiet * 2;

  return (
    <svg
      ref={svgRef}
      width={size}
      height={size}
      viewBox={`0 0 ${viewDim} ${viewDim}`}
      shapeRendering="crispEdges"
      className={className}
      role="img"
      aria-label="BN911 Invite QR Code"
    >
      <rect x="0" y="0" width={viewDim} height={viewDim} fill="#FFFFFF" />
      {matrix.map((row, r) =>
        row.map((dark, c) =>
          dark ? (
            <rect
              key={`${r}-${c}`}
              x={c + quiet}
              y={r + quiet}
              width={1}
              height={1}
              fill="#0F172A"
            />
          ) : null
        )
      )}
    </svg>
  );
}
