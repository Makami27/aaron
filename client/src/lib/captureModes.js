// ?record (the TikTok capture mode) and ?quality=full (deterministic stills) are tools for the dev
// server and the capture/record scripts. A production build ignores both, so visitors always get
// the normal page, unless it was built with VITE_ENABLE_RECORD=true on purpose.
export const captureModesEnabled =
  import.meta.env.DEV || import.meta.env.VITE_ENABLE_RECORD === 'true';

export function readCaptureModes(search) {
  const params = new URLSearchParams(search);
  const isRecordMode = captureModesEnabled && params.has('record');
  const isFullQuality = isRecordMode || (captureModesEnabled && params.get('quality') === 'full');
  return { isRecordMode, isFullQuality };
}
