import { useEffect, useRef, useState } from 'react';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip as ChartTooltip,
  type ChartConfiguration
} from 'chart.js';
import { Table } from 'lucide-react';

Chart.register(
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  DoughnutController,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  ChartTooltip
);

export interface ChartAccessibleRow {
  label: string;
  values: Array<{ series: string; value: string }>;
}

export function ChartCanvas({
  config,
  height = 280,
  ariaLabel,
  summaryText,
  tableRows,
  emptyMessage = 'No data available for this period yet.'
}: {
  config: ChartConfiguration | null;
  height?: number;
  ariaLabel: string;
  summaryText: string;
  tableRows?: ChartAccessibleRow[];
  emptyMessage?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);
  const [showTable, setShowTable] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !config || showTable) {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
      return;
    }

    if (chartRef.current) {
      chartRef.current.destroy();
      chartRef.current = null;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const mergedConfig: ChartConfiguration = {
      ...config,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: prefersReducedMotion ? false : { duration: 400 },
        ...config.options
      }
    };

    chartRef.current = new Chart(canvas, mergedConfig);

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [config, showTable]);

  if (!config) {
    return (
      <div
        style={{
          height,
          display: 'grid',
          placeItems: 'center',
          textAlign: 'center',
          padding: '1rem',
          color: 'var(--text-muted)',
          background: 'var(--bg-subtle)',
          borderRadius: 'var(--radius-md)'
        }}
      >
        <p className="t-secondary">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div>
      {tableRows && tableRows.length > 0 && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.5rem' }}>
          <button
            type="button"
            className="sw-btn sw-btn-ghost sw-btn-sm"
            onClick={() => setShowTable((v) => !v)}
            aria-pressed={showTable}
          >
            <Table size={14} aria-hidden="true" />
            <span>{showTable ? 'Show chart' : 'View data table'}</span>
          </button>
        </div>
      )}

      {showTable && tableRows ? (
        <div className="sw-table-wrap" style={{ maxHeight: height, overflowY: 'auto' }}>
          <table className="sw-table" aria-label={`${ariaLabel} data table`}>
            <thead>
              <tr>
                <th>Label</th>
                {tableRows[0]?.values.map((v) => (
                  <th key={v.series} style={{ textAlign: 'right' }}>
                    {v.series}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tableRows.map((row) => (
                <tr key={row.label}>
                  <td>{row.label}</td>
                  {row.values.map((v) => (
                    <td key={v.series} className="t-money" style={{ textAlign: 'right' }}>
                      {v.value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ position: 'relative', height, width: '100%', minWidth: 0 }}>
          <canvas ref={canvasRef} role="img" aria-label={`${ariaLabel}. ${summaryText}`} />
        </div>
      )}
    </div>
  );
}
