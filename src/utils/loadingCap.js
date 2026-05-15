export const MAX_LOADING_MS = 0;

export function startLoadingCap(stopLoading, delayMs = MAX_LOADING_MS) {
  if (delayMs <= 0) {
    stopLoading();
    return () => {};
  }

  const timerId = setTimeout(() => {
    stopLoading();
  }, delayMs);

  return () => {
    clearTimeout(timerId);
  };
}
