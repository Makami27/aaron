// Opens the installed Chrome without a window. Shared by the asset and measurement scripts.
import puppeteer from 'puppeteer-core';

const DEFAULT_CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

export const openChrome = () =>
  puppeteer.launch({
    executablePath: process.env.CHROME_PATH ?? DEFAULT_CHROME,
    args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=default', '--enable-webgl'],
  });
