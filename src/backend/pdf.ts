import "server-only";
import puppeteer, { type Browser } from "puppeteer";
import fs from "fs";
import path from "path";
import { execSync } from "child_process";

type GlobalWithBrowser = typeof globalThis & { __autoReportBrowser?: Browser };
const g = globalThis as GlobalWithBrowser;

function findSystemChromePath(): string | null {
  if (process.env.PUPPETEER_EXECUTABLE_PATH && fs.existsSync(process.env.PUPPETEER_EXECUTABLE_PATH)) {
    return process.env.PUPPETEER_EXECUTABLE_PATH;
  }
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }

  const localAppData = process.env.LOCALAPPDATA || "";
  const programFiles = process.env.PROGRAMFILES || "C:\\Program Files";
  const programFilesX86 = process.env["PROGRAMFILES(X86)"] || "C:\\Program Files (x86)";

  const candidates = [
    // Windows Google Chrome
    path.join(programFiles, "Google\\Chrome\\Application\\chrome.exe"),
    path.join(programFilesX86, "Google\\Chrome\\Application\\chrome.exe"),
    localAppData ? path.join(localAppData, "Google\\Chrome\\Application\\chrome.exe") : "",

    // Windows Microsoft Edge
    path.join(programFiles, "Microsoft\\Edge\\Application\\msedge.exe"),
    path.join(programFilesX86, "Microsoft\\Edge\\Application\\msedge.exe"),

    // Linux Chrome/Chromium
    "/usr/bin/google-chrome",
    "/usr/bin/chromium-browser",
    "/usr/bin/chromium",
    "/snap/bin/chromium",

    // macOS Chrome/Chromium
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  return null;
}

async function getBrowser(): Promise<Browser> {
  if (g.__autoReportBrowser && g.__autoReportBrowser.connected) {
    return g.__autoReportBrowser;
  }

  const launchArgs = ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"];

  // 1. Try default bundled Puppeteer Chrome launch
  try {
    const browser = await puppeteer.launch({
      headless: true,
      args: launchArgs,
    });
    g.__autoReportBrowser = browser;
    return browser;
  } catch (err) {
    console.warn("Puppeteer default launch failed, attempting system browser fallback...", err);
  }

  // 2. Try launching with system channels (chrome or msedge)
  for (const channel of ["chrome", "msedge"] as const) {
    try {
      const browser = await puppeteer.launch({
        headless: true,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        channel: channel as any,
        args: launchArgs,
      });
      g.__autoReportBrowser = browser;
      return browser;
    } catch {
      // Ignore channel attempt failure and check next
    }
  }

  // 3. Try finding installed Chrome or Edge executable on disk
  const systemChrome = findSystemChromePath();
  if (systemChrome) {
    try {
      const browser = await puppeteer.launch({
        headless: true,
        executablePath: systemChrome,
        args: launchArgs,
      });
      g.__autoReportBrowser = browser;
      return browser;
    } catch (err) {
      console.warn("Launching discovered Chrome executable failed:", err);
    }
  }

  // 4. Try running puppeteer browser install as last-resort fallback
  try {
    console.log("Installing Puppeteer Chrome automatically...");
    execSync("npx puppeteer browsers install chrome", { stdio: "inherit" });
    const browser = await puppeteer.launch({
      headless: true,
      args: launchArgs,
    });
    g.__autoReportBrowser = browser;
    return browser;
  } catch (installErr) {
    console.error("Auto installation of Puppeteer Chrome failed:", installErr);
  }

  throw new Error(
    "Could not find or launch Chrome. Please run `npx puppeteer browsers install chrome` or set PUPPETEER_EXECUTABLE_PATH."
  );
}

export async function htmlToPdf(html: string): Promise<Buffer> {
  const browser = await getBrowser();
  const page = await browser.newPage();
  try {
    await page.setContent(html, { waitUntil: "networkidle0" });
    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: "0", bottom: "0", left: "0", right: "0" },
    });
    return Buffer.from(pdf);
  } finally {
    await page.close();
  }
}

if (typeof process !== "undefined") {
  const shutdown = async () => {
    if (g.__autoReportBrowser) {
      try {
        await g.__autoReportBrowser.close();
      } catch {
        /* ignore */
      }
      g.__autoReportBrowser = undefined;
    }
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}
