import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, ChevronRight, FileText, Plus } from "lucide-react";
import { exportDocument, type ExportFormat } from "./exportDocument";
import Button from "../../../components/ui/Button";
import {
  listDocuments,
  createDocument,
  type DocumentSummary,
} from "./api/documents.api";

type Props = {
  workspaceId: string;
  role?: "ADMIN" | "EDITOR" | "VIEWER";

  /// [START] iaskour added by to triggle the update on the workspace details when the documents change
  onDocumentsChange?: () => void;
  /// [END] end of my changes
};

export default function WorkspaceDocuments({
  workspaceId,
  role,
  onDocumentsChange,
}: Props) {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  /// [START] added by askour for export feature
  const [exportingId, setExportingId] = useState<string | null>(null);
  /// [END] end of my changes
  const canCreate = role === "ADMIN" || role === "EDITOR";

  // Load documents for the selected workspace.
  useEffect(() => {
    let active = true;
    let latestRequest = 0;
    let hasLoaded = false;

    setLoading(true);
    setDocuments([]);
    setError("");

    async function refreshDocuments() {
      const requestId = ++latestRequest;
      try {
        const result = await listDocuments(workspaceId);
        if (!active || requestId !== latestRequest) return;
        if (!hasLoaded) setError("");
        hasLoaded = true;
        setDocuments(result);
      } catch (err) {
        if (active && requestId === latestRequest && !hasLoaded) {
          setError(
            err instanceof Error ? err.message : "Failed to load documents",
          );
        }
      } finally {
        if (active && requestId === latestRequest) setLoading(false);
      }
    }

    void refreshDocuments();
    window.addEventListener("focus", refreshDocuments);
    return () => {
      active = false;
      window.removeEventListener("focus", refreshDocuments);
    };
  }, [workspaceId]);

  function openDocument(documentId: string) {
    navigate(`/workspace/document/${documentId}`);
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const name = title.trim();
    if (!canCreate || !name || creating) return;

    setCreating(true);
    setError("");

    try {
      const document = await createDocument(workspaceId, name);

      ///[START] iaskour, am try to notify workspace details that a document was create
      onDocumentsChange?.();
      //[END] end of my changes
      openDocument(document.id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create document",
      );
    } finally {
      setCreating(false);
    }
  }
  /// [START] added by askour for export feature
  async function handleExport(documentId: string, format: ExportFormat) {
    if (exportingId) return; // Prevent multiple exports at the same time
    setExportingId(documentId);
    setError("");

    try {
      await exportDocument(documentId, format);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Failed to export document",
      );
    } finally {
      setExportingId(null);
    }
  }
  ///[END] end of my changes

  return (
    <section aria-labelledby="workspace-documents-heading" className="min-w-0">
      <div className="mb-5">
        <div>
          <h2
            id="workspace-documents-heading"
            className="flex items-center gap-2 text-lg font-semibold text-[#F2F3F7]"
          >
            Documents
            <span className="rounded-full bg-[#30265C] px-2 py-0.5 text-xs font-medium text-[#D9C9FF]">
              {documents.length}
            </span>
          </h2>
          <p className="mt-1 text-sm text-[#9CAABD]">
            Open or create a workspace document.
          </p>
        </div>
      </div>

      {canCreate && (
        <form
          onSubmit={handleCreate}
          className="mb-6 flex flex-col gap-3 sm:flex-row"
        >
          <input
            className="min-w-0 flex-1 rounded-lg border border-[#354151] bg-[#192029] px-3 py-2.5 text-sm text-[#F2F3F7] placeholder:text-[#9CAABD] focus:border-[#A88AFF] focus:outline-none disabled:opacity-60"
            type="text"
            placeholder="New document title"
            aria-label="New document title"
            maxLength={120}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            disabled={creating}
            required
          />

          <Button
            variant="docflow"
            type="submit"
            disabled={creating || !title.trim()}
            className="shrink-0 whitespace-nowrap"
          >
            <Plus size={16} />
            {creating ? "Creating..." : "New Document"}
          </Button>
        </form>
      )}

      {error && (
        <p
          className="mb-4 rounded-lg border border-[#6E3340] bg-[#321D28] px-4 py-3 text-sm text-[#FFB0BC]"
          role="alert"
        >
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-[#9CAABD]" role="status">
          Loading documents...
        </p>
      ) : documents.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#354151] px-4 py-8 text-center text-sm text-[#9CAABD]">
          No documents in this workspace yet.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#354151]">
          <table className="w-full min-w-[420px] table-fixed border-collapse text-left text-sm">
            <thead className="bg-[#121A23] text-[#C8D1E1] [&_th]:px-4 [&_th]:py-3 [&_th]:font-medium">
              <tr>
                <th scope="col">Document</th>
                <th scope="col" className="w-28">
                  Updated
                </th>
                <th scope="col" className="w-48 text-right">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="[&_td]:border-t [&_td]:border-[#26303D] [&_td]:px-4 [&_td]:py-3 [&_td]:align-middle">
              {documents.map((document) => (
                <tr
                  key={document.id}
                  className="cursor-pointer hover:bg-[#192029]"
                  onClick={(event) => {
                    if (
                      event.target instanceof Element &&
                      event.target.closest("button, select, a, input, label")
                    )
                      return;

                    openDocument(document.id);
                  }}
                >
                  <td>
                    <div className="flex min-w-0 items-center gap-3">
                      <FileText
                        size={18}
                        aria-hidden="true"
                        className="shrink-0 text-[#A88AFF]"
                      />
                      <strong className="min-w-0 break-words font-medium text-[#F2F3F7]">
                        {document.title}
                      </strong>
                    </div>
                  </td>

                  <td className="whitespace-nowrap text-[#9CAABD]">
                    {new Date(document.updatedAt).toLocaleDateString()}
                  </td>

                  <td>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        className="rounded-md border border-[#354151] bg-[#192029] px-3 py-2 text-xs font-medium text-[#F2F3F7] hover:bg-[#26303D]"
                        onClick={() => openDocument(document.id)}
                      >
                        Open
                      </button>

                      {/* [START] added by askour for export feature */}

                      <div className="relative">
                        <select
                          defaultValue=""
                          disabled={exportingId !== null}
                          onChange={(event) => {
                            const format = event.target.value as ExportFormat;
                            event.target.value = "";
                            if (format) {
                              handleExport(document.id, format);
                            }
                          }}
                          className="w-[94px] appearance-none min-w-0 cursor-pointer rounded-md border border-[#354151] bg-[#192029] px-2 py-2 text-xs text-[#F2F3F7] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <option value="" disabled>
                            {exportingId === document.id
                              ? "Exporting..."
                              : "Export"}
                          </option>
                          <option value="txt">TXT</option>
                          <option value="md">Markdown</option>
                          <option value="json">JSON</option>
                          <option value="csv">CSV</option>
                          <option value="pdf">PDF</option>
                        </select>

                        <ChevronDown
                          size={18}
                          className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2"
                        />
                      </div>
                      {/* /// [END] end of my changes */}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
