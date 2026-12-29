import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader';
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';
import { selectQrCard, type QrCandidate } from './qrSelect';

// Serve the wasm from our own build output instead of the default jsDelivr CDN.
prepareZXingModule({
  overrides: {
    locateFile: (path: string, prefix: string) =>
      path.endsWith('.wasm') ? wasmUrl : prefix + path,
  },
});

const MAX_CARDS_PER_FRAME = 8;

export async function decodeQrCandidates(imageData: ImageData): Promise<QrCandidate[]> {
  const results = await readBarcodes(imageData, {
    formats: ['QRCode'],
    tryHarder: true,
    maxNumberOfSymbols: MAX_CARDS_PER_FRAME,
  });
  return results
    .filter((result) => result.isValid && result.text)
    .map((result) => ({ text: result.text, position: result.position }));
}

export async function decodeQr(imageData: ImageData): Promise<string | null> {
  const candidates = await decodeQrCandidates(imageData);
  return selectQrCard(candidates, imageData.width, imageData.height);
}
