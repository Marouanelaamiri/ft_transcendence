import { getDocument } from "./api/documents.api";

export type ExportFormat = "txt" | "md" | "json" | "csv" | "pdf";

function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function csvToCell(value: string): string {
  const safe = /^[\s]*[=+\-@]/.test(value) ? "'" + value : value;

  return `"${safe.replace(/"/g, '""')}"`;
}

export async function exportDocument(
  documentId: string,
  format: ExportFormat,
  accessToken: string,
) {
  const doc = await getDocument(documentId, accessToken);
  const name =
    doc.title
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, "_")
      .trim()
      .slice(0, 80) || "document";
  const content = doc.content ?? "";

  switch (format) {
    case "txt":
      downloadFile(content, `${name}.txt`, "text/plain");
      break;

    case "md":
      downloadFile(
        `# ${doc.title}\n\n${content}`,
        `${name}.md`,
        "text/markdown",
      );
      break;

    case "json":
      downloadFile(
        JSON.stringify(
          {
            id: doc.id,
            title: doc.title,
            content: content,
            updatedAt: doc.updatedAt,
          },
          null,
          2,
        ),
        `${name}.json`,
        "application/json",
      );
      break;

    case "csv":
      downloadFile(
        "\uFEFF" +
          "Title,Content,Updated At\r\n" +
          [
            csvToCell(doc.title),
            csvToCell(content),
            csvToCell(doc.updatedAt),
          ].join(",") +
          "\r\n",
        `${name}.csv`,
        "text/csv",
      );
      break;

    case "pdf": {
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF();

      pdf.setFontSize(18);
      pdf.text(doc.title, 15, 20);

      pdf.setFontSize(11);

      const lines: string[] = pdf.splitTextToSize(content || " ", 180);
      let y = 35;

      for (const line of lines) {
        if (y > 275) {
          pdf.addPage();
          y = 20;
        }

        pdf.text(line, 15, y);
        y += 6;
      }
      pdf.save(`${name}.pdf`);
      break;
    }
  }
}
