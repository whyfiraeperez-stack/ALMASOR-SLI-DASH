import express from 'express';
import fs from 'fs';
import https from 'https';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { LiveSheetPayload } from './src/types';
import {
  DEFAULT_DAILY_BULLETIN,
  DEFAULT_DAILY_REPORT_TARGETS,
  DEFAULT_SUMMARY_RUNRATES,
} from './src/utils/almasorEngine';
import {
  GOOGLE_SHEET_ID,
  GOOGLE_SHEET_URL,
  parseDailyReportGvizTable,
  parseJoCsvText,
  parseJoGvizTable,
  parseSliDailyCsvText,
  parseSummaryGvizTable,
} from './src/utils/googleSheetClient';

const PORT = 3000;

const DATA_DIR = path.join(process.cwd(), 'data');
const CACHE_FILE = path.join(DATA_DIR, 'live_sheets_cache.json');
const PUBLIC_CACHE_FILE = path.join(process.cwd(), 'public', 'live_sheets_cache.json');
const ATTACHED_SLI_CSV = path.join(
  process.cwd(),
  'public',
  'assets',
  'aistudio',
  'ALMASOR_SLI_MONITORING_5699579f'
);

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

let cachedPayload: LiveSheetPayload | null = null;
let lastLiveFetchEpoch = 0;
let syncInProgress: Promise<LiveSheetPayload> | null = null;

try {
  if (fs.existsSync(CACHE_FILE)) {
    const bootCache = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf-8'));
    if (bootCache?.joRecords?.length > 1000) {
      cachedPayload = bootCache;
    }
  }
} catch {
  // Ignore boot cache read errors
}

function readAttachedSliCsv(): LiveSheetPayload['sliDailyPivot'] | undefined {
  try {
    if (!fs.existsSync(ATTACHED_SLI_CSV)) return undefined;
    const raw = fs.readFileSync(ATTACHED_SLI_CSV, 'utf-8');
    return parseSliDailyCsvText(raw);
  } catch {
    return undefined;
  }
}

function fetchUrlIpv6First(url: string, redirectsLeft = 5): Promise<string> {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        family: 6,
        headers: { Accept: 'text/plain, text/csv, */*' },
        timeout: 15000,
      },
      (res) => {
        if (
          res.statusCode &&
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location &&
          redirectsLeft > 0
        ) {
          res.resume();
          resolve(fetchUrlIpv6First(res.headers.location, redirectsLeft - 1));
          return;
        }
        if (res.statusCode && (res.statusCode < 200 || res.statusCode >= 300)) {
          res.resume();
          reject(new Error(`HTTP ${res.statusCode}`));
          return;
        }
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => resolve(body));
      }
    );
    req.on('timeout', () => {
      req.destroy(new Error('IPv6 request timeout'));
    });
    req.on('error', reject);
  });
}

async function fetchRawFromGoogle(url: string): Promise<string> {
  try {
    return await fetchUrlIpv6First(url);
  } catch {
    const res = await fetch(url, {
      headers: { Accept: 'text/plain, text/csv, */*' },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      throw new Error(`Google Sheet returned HTTP ${res.status}`);
    }
    return await res.text();
  }
}

async function fetchGvizJsonServer(sheetName: string, range?: string, tq?: string): Promise<any> {
  let url = `${GOOGLE_SHEET_URL}/gviz/tq?sheet=${encodeURIComponent(
    sheetName
  )}&headers=0&tqx=out:json&_=${Date.now()}`;
  if (range) url += `&range=${encodeURIComponent(range)}`;
  if (tq) url += `&tq=${encodeURIComponent(tq)}`;

  const text = await fetchRawFromGoogle(url);
  const match = text.match(/google\.visualization\.Query\.setResponse\(([\s\S]*)\);?\s*$/);
  if (!match) {
    throw new Error(`Invalid GViz response format for ${sheetName}`);
  }
  return JSON.parse(match[1]);
}

async function fetchJoRecordsServer() {
  const tq = 'select A, G, Q, S, T, U, Y, AA, AC, AE, AF, AU';
  const csvUrl = `${GOOGLE_SHEET_URL}/gviz/tq?sheet=${encodeURIComponent(
    'JO ACTIVATED'
  )}&tq=${encodeURIComponent(tq)}&tqx=out:csv&_=${Date.now()}`;

  try {
    const csvText = await fetchRawFromGoogle(csvUrl);
    const records = parseJoCsvText(csvText);
    if (records.length > 0) return records;
  } catch (err) {
    console.warn('Server CSV fetch fallback to GViz JSON:', err);
  }

  const joJson = await fetchGvizJsonServer('JO ACTIVATED', undefined, tq);
  return parseJoGvizTable(joJson);
}

async function syncLiveGoogleSheets(): Promise<LiveSheetPayload> {
  if (syncInProgress) return syncInProgress;

  syncInProgress = (async () => {
    try {
      const [drJson, sumJson, joRecords] = await Promise.all([
        fetchGvizJsonServer('DAILY REPORT ALMASOR', 'A1:AN45'),
        fetchGvizJsonServer('SUMMARY', 'A1:H75'),
        fetchJoRecordsServer(),
      ]);

      const { targets, dailyBulletin, sliTrackerRows } = parseDailyReportGvizTable(drJson);
      const runRates = parseSummaryGvizTable(sumJson);
      const sliDailyPivot = readAttachedSliCsv();
      const now = new Date().toISOString();

      const payload: LiveSheetPayload = {
        success: true,
        sheetId: GOOGLE_SHEET_ID,
        sourceName: 'Live Google Sheet (ALMASOR SLI Monitoring)',
        lastSynced: now,
        reportingMonth: dailyBulletin.reportingMonth || 'November',
        asOfDateLabel: dailyBulletin.reportLabel || now,
        joRecords,
        targets,
        runRates,
        dailyBulletin,
        sliTrackerRows,
        sliDailyPivot,
      };

      cachedPayload = payload;
      lastLiveFetchEpoch = Date.now();

      fs.writeFile(CACHE_FILE, JSON.stringify(payload, null, 2), () => {});
      fs.writeFile(PUBLIC_CACHE_FILE, JSON.stringify(payload, null, 2), () => {});

      return payload;
    } catch (err) {
      if (cachedPayload) {
        return cachedPayload;
      }
      if (fs.existsSync(CACHE_FILE)) {
        cachedPayload = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf-8'));
        return cachedPayload!;
      }
      throw err;
    } finally {
      syncInProgress = null;
    }
  })();

  return syncInProgress;
}

// Immediately fetch live data on server start and refresh every 20 seconds
syncLiveGoogleSheets().catch((e) => console.error('Initial live sync error:', e));
setInterval(() => {
  syncLiveGoogleSheets().catch(() => {});
}, 20_000);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '50mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      hasCache: Boolean(cachedPayload),
      recordCount: cachedPayload?.joRecords?.length || 0,
      lastSynced: cachedPayload?.lastSynced || null,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/live-data', async (req, res) => {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    try {
      const force = req.query.force === '1' || req.query.force === 'true';
      const isStale = Date.now() - lastLiveFetchEpoch > 15_000;

      if (force) {
        const timeoutPromise = new Promise<LiveSheetPayload | null>((resolve) =>
          setTimeout(() => resolve(cachedPayload), 4000)
        );
        const fresh = await Promise.race([syncLiveGoogleSheets(), timeoutPromise]);
        if (fresh) return res.json(fresh);
      }

      if (isStale) {
        syncLiveGoogleSheets().catch(() => {});
      }

      if (cachedPayload) {
        return res.json(cachedPayload);
      }

      const fresh = await syncLiveGoogleSheets();
      return res.json(fresh);
    } catch (err: any) {
      if (cachedPayload) {
        return res.json(cachedPayload);
      }
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/live-data/refresh', async (_req, res) => {
    try {
      const data = await syncLiveGoogleSheets();
      return res.json(data);
    } catch (err: any) {
      if (cachedPayload) return res.json(cachedPayload);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/custom-records', (req, res) => {
    try {
      const { joRecords, targets, runRates, sourceName } = req.body;
      if (!Array.isArray(joRecords) || joRecords.length === 0) {
        return res.status(400).json({ success: false, error: 'joRecords array is required' });
      }
      const now = new Date().toISOString();
      cachedPayload = {
        ...(cachedPayload || {
          success: true,
          sheetId: GOOGLE_SHEET_ID,
          reportingMonth: 'November',
          asOfDateLabel: now,
          targets: DEFAULT_DAILY_REPORT_TARGETS,
          runRates: DEFAULT_SUMMARY_RUNRATES,
          dailyBulletin: DEFAULT_DAILY_BULLETIN,
          sliTrackerRows: [],
        }),
        sourceName: sourceName || 'Imported Workbook / Custom Dataset',
        lastSynced: now,
        joRecords,
        targets: targets || cachedPayload?.targets || DEFAULT_DAILY_REPORT_TARGETS,
        runRates: runRates || cachedPayload?.runRates || DEFAULT_SUMMARY_RUNRATES,
      };
      lastLiveFetchEpoch = Date.now();
      fs.writeFile(CACHE_FILE, JSON.stringify(cachedPayload, null, 2), () => {});
      res.json(cachedPayload);
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/custom-records/reset', async (_req, res) => {
    try {
      const fresh = await syncLiveGoogleSheets();
      res.json(fresh);
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ALMASOR SLI & Sales Performance Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
