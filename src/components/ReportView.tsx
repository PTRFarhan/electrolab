export interface SavedReportEntry {
  id: string;
  timestamp: string;
  module: string;
  title: string;
  rows: [string, string][];
}

interface Props {
  entries: SavedReportEntry[];
  onRemove: (id: string) => void;
  onClearAll: () => void;
  onOpenCable: () => void;
}

export function ReportView({ entries, onRemove, onClearAll, onOpenCable }: Props) {
  function exportMarkdown() {
    const lines = [
      '# ElectroLab Engineering Calculation Sheet',
      '',
      `Generated: ${new Date().toISOString()}`,
      '',
    ];
    for (const item of entries) {
      lines.push(`## ${item.module}: ${item.title}`);
      lines.push(`_Recorded: ${item.timestamp}_`, '');
      lines.push('| Parameter | Value |');
      lines.push('| :--- | :--- |');
      for (const [k, v] of item.rows) {
        lines.push(`| ${k} | ${v} |`);
      }
      lines.push('');
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'electrolab-calculation-sheet.md';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">Calculation Report Sheet</h1>
          <p className="page-subtitle">
            Saved engineering calculations stored locally in your browser. Print to PDF or export as Markdown.
          </p>
        </div>
        <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {entries.length > 0 && (
            <>
              <button type="button" className="btn btn-primary" onClick={exportMarkdown}>
                Export Markdown
              </button>
              <button type="button" className="btn" onClick={() => window.print()}>
                Print / Save PDF
              </button>
              <button type="button" className="btn" onClick={onClearAll}>
                Clear Sheet
              </button>
            </>
          )}
        </div>
      </header>

      {entries.length === 0 ? (
        <div className="panel">
          <h2 className="section-heading">No calculations saved yet</h2>
          <p className="page-subtitle" style={{ marginBottom: 14 }}>
            Run any calculator (Cable Sizing, 3-Phase PFC, RLC Resonance, or RC Filter) and click
            Add to Report to compile a printable engineering sheet.
          </p>
          <button type="button" className="btn btn-primary" onClick={onOpenCable}>
            Open Cable Sizing Calculator
          </button>
        </div>
      ) : (
        <div className="report-list">
          {entries.map((entry) => (
            <article key={entry.id} className="report-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                <div>
                  <div className="readout-label">{entry.module}</div>
                  <h2 className="section-heading" style={{ margin: '2px 0 0' }}>
                    {entry.title}
                  </h2>
                  <div className="readout-label mono">{entry.timestamp}</div>
                </div>
                <button
                  type="button"
                  className="btn no-print"
                  onClick={() => onRemove(entry.id)}
                  aria-label={`Remove ${entry.title} from report`}
                >
                  Remove
                </button>
              </div>

              <table className="report-table">
                <thead>
                  <tr>
                    <th>Parameter</th>
                    <th>Computed Value</th>
                  </tr>
                </thead>
                <tbody>
                  {entry.rows.map(([param, val]) => (
                    <tr key={param}>
                      <td>{param}</td>
                      <td>{val}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
