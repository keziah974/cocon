import { extractText, getDocumentProxy } from 'unpdf';

export interface TextExtractor {
  supports(mimeType: string): boolean;
  extract(data: Buffer): Promise<string>;
}

/** Extraction du texte des PDF « natifs » (la majorité des factures électroniques). */
export class PdfTextExtractor implements TextExtractor {
  supports(mimeType: string): boolean {
    return mimeType === 'application/pdf';
  }

  async extract(data: Buffer): Promise<string> {
    const pdf = await getDocumentProxy(new Uint8Array(data));
    const { text } = await extractText(pdf, { mergePages: true });
    return text;
  }
}
