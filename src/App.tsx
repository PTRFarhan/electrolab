import { useEffect, useState } from 'react';
import { CableSizingTool, type ReportEntryInput } from './components/CableSizingTool';
import { FilterDividerTool } from './components/FilterDividerTool';
import { PfcTool } from './components/PfcTool';
import { ReportView, type SavedReportEntry } from './components/ReportView';
import { RlcBodeTool } from './components/RlcBodeTool';

type TabKey = 'cable' | 'pfc' | 'rlc' | 'filter' | 'report';
const REPORT_STORAGE_KEY = 'electrolab-report-v1';

function readInitialTheme(): 'light' | 'dark' {
  const saved = window.localStorage.getItem('electrolab-theme');
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function readInitialReport(): SavedReportEntry[] {
  try {
    const raw = window.localStorage.getItem(REPORT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function App() {
  const [tab, setTab] = useState<TabKey>('cable');
  const [theme, setTheme] = useState<'light' | 'dark'>(readInitialTheme);
  const [entries, setEntries] = useState<SavedReportEntry[]>(readInitialReport);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem('electrolab-theme', theme);
  }, [theme]);

  useEffect(() => {
    window.localStorage.setItem(REPORT_STORAGE_KEY, JSON.stringify(entries));
  }, [entries]);

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(null), 2600);
    return () => window.clearTimeout(id);
  }, [notice]);

  function addEntry(input: ReportEntryInput) {
    const entry: SavedReportEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      ...input,
    };
    setEntries((prev) => [entry, ...prev]);
    setNotice(`Added "${input.module}" to Report Sheet.`);
  }

  return (
    <div>
      <header className="topbar">
        <div className="topbar-inner">
          <a
            href="#cable"
            className="brand"
            onClick={(e) => {
              e.preventDefault();
              setTab('cable');
            }}
          >
            <span className="brand-mark" aria-hidden="true">
              EL
            </span>
            <span>ElectroLab</span>
          </a>

          <nav className="nav-tabs" aria-label="Calculator modules">
            <button
              type="button"
              className="tab-btn"
              aria-current={tab === 'cable' ? 'page' : undefined}
              onClick={() => setTab('cable')}
            >
              Cable Sizing
            </button>
            <button
              type="button"
              className="tab-btn"
              aria-current={tab === 'pfc' ? 'page' : undefined}
              onClick={() => setTab('pfc')}
            >
              3-Phase PFC
            </button>
            <button
              type="button"
              className="tab-btn"
              aria-current={tab === 'rlc' ? 'page' : undefined}
              onClick={() => setTab('rlc')}
            >
              RLC Bode
            </button>
            <button
              type="button"
              className="tab-btn"
              aria-current={tab === 'filter' ? 'page' : undefined}
              onClick={() => setTab('filter')}
            >
              RC &amp; Divider
            </button>
            <button
              type="button"
              className="tab-btn"
              aria-current={tab === 'report' ? 'page' : undefined}
              onClick={() => setTab('report')}
            >
              Report ({entries.length})
            </button>
          </nav>

          <button
            type="button"
            className="btn"
            onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
          >
            {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
          </button>
        </div>
      </header>

      <main className="container">
        {notice && (
          <div className="status-banner is-pass no-print" role="status" aria-live="polite">
            {notice}
          </div>
        )}

        {tab === 'cable' && <CableSizingTool onAddToReport={addEntry} />}
        {tab === 'pfc' && <PfcTool onAddToReport={addEntry} />}
        {tab === 'rlc' && <RlcBodeTool onAddToReport={addEntry} />}
        {tab === 'filter' && <FilterDividerTool onAddToReport={addEntry} />}
        {tab === 'report' && (
          <ReportView
            entries={entries}
            onRemove={(id) => setEntries((prev) => prev.filter((e) => e.id !== id))}
            onClearAll={() => {
              if (window.confirm('Clear all saved calculations from the report sheet?')) {
                setEntries([]);
              }
            }}
            onOpenCable={() => setTab('cable')}
          />
        )}
      </main>
    </div>
  );
}
