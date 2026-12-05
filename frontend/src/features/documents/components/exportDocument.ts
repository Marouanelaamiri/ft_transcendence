import { getDocument } from "./api/documents.api";
import { saveAs } from "file-saver";
import { convertDocument, DEFAULT_DOC_SETTINGS } from "@unisim/doc";

export type ExportFormat = "txt" | "md" | "json" | "csv" | "pdf";

export async function exportDocument(documentId: string, format: ExportFormat) {
  const doc = await getDocument(documentId);

  const file = new File([doc.content ?? ""], `${doc.title}.txt`, {
    type: "text/plain",
  });

  const { blob, ext, notices } = await convertDocument(file, {
    ...DEFAULT_DOC_SETTINGS,
    format: format,
  });
  console.log("Conversion notices:", notices);

  saveAs(blob, `${doc.title}.${ext}`);
}
