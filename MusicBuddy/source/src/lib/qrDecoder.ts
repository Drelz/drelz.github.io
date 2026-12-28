import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader';
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';

// Serve the wasm from our own build output instead of the default jsDelivr CDN.
prepareZXingModule({
  overrides: {
    locateFile: (path: string, prefix: string) =>
      path.endsWith('.wasm') ? wasmUrl : prefix + path,
  },
});

export async function decodeQr(imageData: ImageData): Promise<string | null> {
  const results = await readBarcodes(imageData, {
    formats: ['QRCode'],
    tryHarder: true,
    maxNumberOfSymbols: 1,
  });
  for (const result of results) {
    if (result.isValid && result.text) return result.text;
  }
  return null;
}
