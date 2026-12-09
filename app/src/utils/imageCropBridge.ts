type CropRequest = {
  uri: string;
  width?: number;
  height?: number;
  resolve: (result: { uri: string; width?: number; height?: number } | null) => void;
};

type Listener = (req: CropRequest | null) => void;

let listener: Listener | null = null;
let pending: CropRequest | null = null;

export function setImageCropListener(fn: Listener | null) {
  listener = fn;
  if (fn && pending) {
    fn(pending);
  }
}

/**
 * Opens the free-size crop UI. Resolves with cropped file, original (skip),
 * or null if the user discards.
 */
export function requestImageCrop(input: {
  uri: string;
  width?: number;
  height?: number;
}): Promise<{ uri: string; width?: number; height?: number } | null> {
  return new Promise((resolve) => {
    const req: CropRequest = {
      uri: input.uri,
      width: input.width,
      height: input.height,
      resolve,
    };
    pending = req;
    if (listener) listener(req);
  });
}

export function clearImageCropRequest() {
  pending = null;
  listener?.(null);
}
