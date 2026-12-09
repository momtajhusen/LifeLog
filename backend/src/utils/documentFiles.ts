export type DocumentFileInput = {
  name: string;
  mimeType?: string;
  size?: number;
  uri?: string;
};

/** Normalize `files[]` + legacy single-file fields into a consistent shape. */
export function normalizeDocumentFiles(input: {
  files?: DocumentFileInput[] | null;
  fileName?: string | null;
  mimeType?: string | null;
  size?: number | null;
  uri?: string | null;
}): DocumentFileInput[] {
  if (input.files?.length) {
    return input.files
      .filter((f) => f?.name?.trim())
      .map((f) => ({
        name: f.name.trim(),
        mimeType: f.mimeType || undefined,
        size: f.size ?? undefined,
        uri: f.uri || undefined,
      }));
  }
  if (input.fileName?.trim()) {
    return [
      {
        name: input.fileName.trim(),
        mimeType: input.mimeType || undefined,
        size: input.size ?? undefined,
        uri: input.uri || undefined,
      },
    ];
  }
  return [];
}

export function primaryFileFields(files: DocumentFileInput[]) {
  const first = files[0];
  return {
    fileName: first?.name ?? '',
    mimeType: first?.mimeType,
    size: first?.size,
    uri: first?.uri,
  };
}
