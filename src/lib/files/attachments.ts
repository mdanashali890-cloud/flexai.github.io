import {
  getDownloadURL,
  ref,
  uploadBytesResumable,
  type FirebaseStorage,
} from "firebase/storage";
import type { AttachmentMetadata } from "@/lib/types";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const DOCUMENT_TYPES = new Set([
  "application/pdf",
  "text/plain",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);
const IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

export function validateAttachment(file: File) {
  if (file.size > MAX_FILE_SIZE) {
    throw new Error("File size must be 10 MB or smaller.");
  }
  if (!DOCUMENT_TYPES.has(file.type) && !IMAGE_TYPES.has(file.type)) {
    throw new Error("Upload a PDF, TXT, DOCX, PNG, JPEG, or WebP file.");
  }
}

export async function extractAttachmentText(file: File) {
  if (file.type === "text/plain") {
    return file.text();
  }

  if (file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({
      arrayBuffer: await file.arrayBuffer(),
    });
    return result.value;
  }

  if (file.type === "application/pdf") {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/legacy/build/pdf.worker.mjs",
      import.meta.url,
    ).toString();
    const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
    const pages: string[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      pages.push(content.items.map((item) => "str" in item ? item.str : "").join(" "));
    }
    return pages.join("\n\n");
  }

  return "";
}

export async function uploadAttachment(
  storage: FirebaseStorage,
  uid: string,
  conversationId: string,
  file: File,
  onProgress?: (percentage: number) => void,
): Promise<AttachmentMetadata> {
  validateAttachment(file);
  const id = crypto.randomUUID();
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath = `users/${uid}/attachments/${conversationId}/${id}-${safeName}`;
  const upload = uploadBytesResumable(ref(storage, storagePath), file, {
    contentType: file.type,
  });

  await new Promise<void>((resolve, reject) => {
    upload.on(
      "state_changed",
      (snapshot) => {
        onProgress?.(
          Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100),
        );
      },
      reject,
      () => resolve(),
    );
  });

  const downloadUrl = await getDownloadURL(upload.snapshot.ref);
  const extractedText = DOCUMENT_TYPES.has(file.type)
    ? await extractAttachmentText(file)
    : undefined;

  return {
    id,
    name: file.name,
    type: IMAGE_TYPES.has(file.type) ? "image" : "document",
    mimeType: file.type,
    size: file.size,
    storagePath,
    downloadUrl,
    extractedText,
  };
}
