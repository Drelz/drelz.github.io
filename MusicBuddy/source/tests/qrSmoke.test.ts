import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { prepareZXingModule as prepareReader } from 'zxing-wasm/reader';
import { prepareZXingModule as prepareWriter, writeBarcode } from 'zxing-wasm/writer';
import { decodeQr } from '../src/lib/qrDecoder';

// Verify the exact reader options used by the app against a generated QR code.
describe('QR decoder smoke test', () => {
  it('decodes a generated Spotify track QR code', async () => {
    const url = 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC?si=abc123';

    await prepareWriter({
      overrides: { wasmBinary: readFileSync('node_modules/zxing-wasm/dist/writer/zxing_writer.wasm') },
      fireImmediately: true,
    });
    const written = await writeBarcode(url, { format: 'QRCode', scale: 4 });
    expect(written.error).toBe('');

    const { data, width, height } = written.symbol;
    const rgba = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < data.length; i++) {
      rgba[i * 4] = data[i];
      rgba[i * 4 + 1] = data[i];
      rgba[i * 4 + 2] = data[i];
      rgba[i * 4 + 3] = 255;
    }

    prepareReader({
      overrides: {
        wasmBinary: readFileSync('node_modules/zxing-wasm/dist/reader/zxing_reader.wasm'),
        locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? 'unused.wasm' : prefix + path),
      },
      fireImmediately: true,
    });

    const image = { data: rgba, width, height, colorSpace: 'srgb' } as ImageData;
    expect(await decodeQr(image)).toBe(url);
  });
});
