import type { FileUIPart } from "ai";

function readAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error(`Could not read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

/**
 * Same result as the AI SDK's convertFileListToFileUIParts, but takes an array
 * because the picker's FileList has already been filtered by then.
 */
export function toFileUIParts(files: File[]): Promise<FileUIPart[]> {
  return Promise.all(
    files.map(async (file) => ({
      type: "file" as const,
      // Some systems report PDFs with an empty type; they pass isAcceptedFile by extension.
      mediaType: file.type || "application/pdf",
      filename: file.name,
      url: await readAsDataUrl(file),
    }))
  );
}
