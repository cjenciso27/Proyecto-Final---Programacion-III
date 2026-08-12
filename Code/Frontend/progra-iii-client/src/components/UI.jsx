// ─── BADGE DE ESTADO DE ENTREGA ──────────────────────────────────────
export function EstadoBadge({ estado }) {
  // Enums mapped to integers: 1 = Entregada, 2 = Atrasada.
  // We keep string matching for flexibility just in case.
  const map = {
    1: { cls: 'badge-entregada', icon: '📬', name: 'Entregada' },
    2: { cls: 'badge-atrasada',  icon: '⏰', name: 'Atrasada' },
    Entregada: { cls: 'badge-entregada', icon: '📬', name: 'Entregada' },
    Atrasada:  { cls: 'badge-atrasada',  icon: '⏰', name: 'Atrasada' },
  };
  const { cls, icon, name } = map[estado] ?? { cls: 'badge-pendiente', icon: '❓', name: estado };
  return <span className={`badge ${cls}`}>{icon} {name}</span>;
}

// ─── BADGE DE NIVEL DE RIESGO ─────────────────────────────────────────
export function RiesgoBadge({ nivel }) {
  const map = {
    Seguro:      { cls: 'badge-seguro',      icon: '✅', text: 'Seguro' },
    Advertencia: { cls: 'badge-advertencia', icon: '🔶', text: 'Advertencia' },
    EnRiesgo:    { cls: 'badge-riesgo',      icon: '🚨', text: 'En Riesgo' },
  };
  const { cls, icon, text } = map[nivel] ?? { cls: 'badge-pendiente', icon: '❓', text: nivel };
  return <span className={`badge ${cls}`}>{icon} {text}</span>;
}

// ─── SPINNER DE CARGA ─────────────────────────────────────────────────
export function LoadingSpinner({ text = 'Cargando...' }) {
  return (
    <div className="loading-spinner">
      <div className="spinner" />
      <span>{text}</span>
    </div>
  );
}

// ─── ESTADO VACÍO ─────────────────────────────────────────────────────
export function EmptyState({ icon = '📭', title = 'Sin datos', desc = 'No hay información disponible.' }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon}</div>
      <h3>{title}</h3>
      <p>{desc}</p>
    </div>
  );
}

// ─── MODAL ────────────────────────────────────────────────────────────
export function Modal({ title, children, onClose, footer }) {
  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <h3 className="modal-title" style={{ flexShrink: 0 }}>{title}</h3>
        <div style={{ flex: 1, overflowY: 'auto', paddingRight: '8px', margin: '0 -8px' }}>
          <div style={{ padding: '0 8px' }}>
            {children}
          </div>
        </div>
        {footer && <div className="modal-footer" style={{ flexShrink: 0, marginTop: '24px' }}>{footer}</div>}
      </div>
    </div>
  );
}

// ─── BARRA DE PROGRESO ────────────────────────────────────────────────
export function ProgressBar({ value, max = 100 }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const cls  = pct >= 75 ? 'progress-success' : pct >= 60 ? 'progress-warning' : 'progress-danger';
  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', marginBottom: 4 }}>
        <span className="text-xs text-muted">{pct.toFixed(1)}%</span>
      </div>
      <div className="progress-bar">
        <div className={`progress-fill ${cls}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

// ─── CARD DE ESTADÍSTICA ──────────────────────────────────────────────
export function StatCard({ icon, value, label, gradient }) {
  return (
    <div className="stat-card" style={{ '--accent-gradient': gradient }}>
      <div className="stat-icon">{icon}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

// ─── BARRA DE NOTA (comparación visual) ──────────────────────────────
export function NotaComparacion({ original, final, max = 100 }) {
  const pctOrig  = (original / max) * 100;
  const pctFinal = (final    / max) * 100;
  return (
    <div>
      <div style={{ marginBottom: 8 }}>
        <div style={{ display:'flex', justifyContent:'space-between', marginBottom: 4 }}>
          <span className="text-xs text-muted">Nota Original</span>
          <span className="text-xs font-bold" style={{ color: 'var(--blue)' }}>{original.toFixed(1)}</span>
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width:`${pctOrig}%`, background:'var(--blue)' }} />
        </div>
      </div>
      <div>
        <div style={{ display:'flex', justifyContent:'space-between', marginBottom: 4 }}>
          <span className="text-xs text-muted">Nota Final (con penalización)</span>
          <span className="text-xs font-bold" style={{ color: final >= 70 ? 'var(--green)' : 'var(--red)' }}>
            {final.toFixed(1)}
          </span>
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{
            width:`${pctFinal}%`,
            background: final >= 70 ? 'linear-gradient(90deg,var(--green),#34d399)' : 'linear-gradient(90deg,var(--red),#f87171)'
          }} />
        </div>
      </div>
    </div>
  );
}
