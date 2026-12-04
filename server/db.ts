import fs from 'fs';
import path from 'path';
import {
  AuditEntry,
  BusinessPolicies,
  CustomerRecord,
  OrderWorkflowRecord,
  ProductRecord,
} from '../src/types/vynera.ts';
import {
  DEFAULT_POLICIES,
  INITIAL_SEED_WORKFLOWS,
  SEED_CUSTOMERS,
  SEED_PRODUCTS,
} from './seedData.ts';

interface PersistedDatabase {
  customers: CustomerRecord[];
  products: ProductRecord[];
  workflows: OrderWorkflowRecord[];
  auditLogs: AuditEntry[];
  policies: BusinessPolicies;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'vynera-db.json');

function createInitialDb(): PersistedDatabase {
  const initialAuditLogs: AuditEntry[] = INITIAL_SEED_WORKFLOWS.flatMap((w) => w.auditTrail).sort((a, b) =>
    b.timestamp.localeCompare(a.timestamp)
  );
  return {
    customers: structuredClone(SEED_CUSTOMERS),
    products: structuredClone(SEED_PRODUCTS),
    workflows: structuredClone(INITIAL_SEED_WORKFLOWS),
    auditLogs: initialAuditLogs,
    policies: structuredClone(DEFAULT_POLICIES),
  };
}

let dbCache: PersistedDatabase | null = null;

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadDb(): PersistedDatabase {
  if (dbCache) {
    return dbCache;
  }
  ensureDataDir();
  if (fs.existsSync(DB_PATH)) {
    try {
      const raw = fs.readFileSync(DB_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as PersistedDatabase;
      dbCache = {
        customers: parsed.customers || structuredClone(SEED_CUSTOMERS),
        products: parsed.products || structuredClone(SEED_PRODUCTS),
        workflows: parsed.workflows || structuredClone(INITIAL_SEED_WORKFLOWS),
        auditLogs: parsed.auditLogs || [],
        policies: { ...DEFAULT_POLICIES, ...(parsed.policies || {}) },
      };
      return dbCache;
    } catch {
      dbCache = createInitialDb();
      saveDb(dbCache);
      return dbCache;
    }
  }
  dbCache = createInitialDb();
  saveDb(dbCache);
  return dbCache;
}

export function saveDb(data: PersistedDatabase): void {
  ensureDataDir();
  dbCache = data;
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function resetDbToSeed(): PersistedDatabase {
  const fresh = createInitialDb();
  saveDb(fresh);
  return fresh;
}

export function appendAuditLog(entry: Omit<AuditEntry, 'id' | 'timestamp'>): AuditEntry {
  const db = loadDb();
  const fullEntry: AuditEntry = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  db.auditLogs.unshift(fullEntry);
  if (entry.workflowId) {
    const wf = db.workflows.find((w) => w.id === entry.workflowId);
    if (wf) {
      wf.auditTrail.push(fullEntry);
      wf.updatedAt = fullEntry.timestamp;
    }
  }
  saveDb(db);
  return fullEntry;
}
