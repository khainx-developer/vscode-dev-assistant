export function readAppVersion(): string {
  return document.getElementById('app')?.dataset.appVersion ?? '';
}
