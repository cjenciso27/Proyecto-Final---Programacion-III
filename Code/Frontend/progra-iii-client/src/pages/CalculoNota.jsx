import { useState, useEffect } from 'react';
import { estudiantesAPI, tareasAPI, cursosAPI, entregasAPI, matriculaAPI } from '../services/api';
import { NotaComparacion, EstadoBadge, LoadingSpinner } from '../components/UI';

export default function CalculoNota() {
  const [estudiantes, setEstudiantes] = useState([]);
  const [cursos,      setCursos]      = useState([]);
  const [tareas,      setTareas]      = useState([]);
  const [entregas,    setEntregas]    = useState([]);
  const [cursosDisponibles, setCursosDisponibles] = useState([]);

  // Formulario (Lab1: idEstudiante, curso, notaOriginal, diasAtraso)
  const [form, setForm] = useState({
    estudianteId: '',
    cursoId:      '',
    tareaId:      '',
    notaOriginal: '',
    diasAtraso:   '',
  });

  const [resultado,  setResultado]  = useState(null);
  const [loading,    setLoading]    = useState(false);
  const [alertMsg,   setAlertMsg]   = useState(null);
  const [historial,  setHistorial]  = useState([]);

  const cargarDatos = () => {
    Promise.all([
      estudiantesAPI.getAll(),
      cursosAPI.getAll(),
      tareasAPI.getAll(),
      entregasAPI.getAll(),
    ]).then(([est, cur, tar, ent]) => {
      setEstudiantes(est.data);
      setCursos(cur.data);
      setCursosDisponibles(cur.data);
      setTareas(tar.data);
      setEntregas(ent.data);
    });
  };

  useEffect(() => { cargarDatos(); }, []);

  // Filtrar cursos según matrícula del estudiante seleccionado
  useEffect(() => {
    if (form.estudianteId) {
      matriculaAPI.getCursosPorEstudiante(form.estudianteId).then(res => {
        const cursoIds = res.data;
        const filtrados = cursos.filter(c => cursoIds.includes(c.id));
        setCursosDisponibles(filtrados);
        if (!cursoIds.includes(parseInt(form.cursoId))) {
          setForm(f => ({ ...f, cursoId: '', tareaId: '' }));
        }
      }).catch(() => setCursosDisponibles(cursos));
    } else {
      setCursosDisponibles(cursos);
    }
  }, [form.estudianteId, cursos]);

  const tareasFiltradas = form.cursoId
    ? tareas.filter(t => String(t.cursoId) === form.cursoId)
    : tareas;

  // Busca entrega existente o hace cálculo local
  const handleCalcular = async (e) => {
    e.preventDefault();
    if (!form.notaOriginal || form.diasAtraso === '') {
      setAlertMsg({ type: 'error', text: 'Complete los campos de nota y días de atraso.' });
      setTimeout(() => setAlertMsg(null), 4000);
      return;
    }

    setLoading(true);
    setResultado(null);

    const entregaExistente = entregas.find(
      en => String(en.estudianteId) === form.estudianteId &&
            String(en.tareaId)      === form.tareaId
    );

    const est   = estudiantes.find(e => String(e.id) === form.estudianteId);
    const tarea = tareas.find(t => String(t.id) === form.tareaId);

    try {
      if (entregaExistente) {
        // ── Consumir el endpoint GET de 1 parámetro: /entregas/{id}/nota ──
        const res  = await entregasAPI.getNota(entregaExistente.id);
        const data = res.data;

        setResultado({
          fuente:              'api',
          notaOriginal:        data.notaOriginal,
          diasAtraso:          data.diasAtraso,
          puntosPenalizacion:  data.puntosPenalizacion,
          notaFinal:           data.notaFinal,
          fueEntregadoATiempo: data.fueEntregadoATiempo,
          tituloTarea:         data.tituloTarea,
          nombreEstudiante:    est?.nombre ?? '—',
          estado:              data.estado,
          intentos:            entregaExistente.intentos ?? 0,
        });
        setHistorial(entregaExistente.historial ?? []);
      } else {
        // ── Cálculo local cuando no existe entrega registrada ──
        const nota = parseFloat(form.notaOriginal);
        const dias = parseInt(form.diasAtraso);

        let pen = 0;
        if (dias >= 1 && dias <= 3) pen = 5.0;
        else if (dias >= 4 && dias <= 6) pen = 7.5;
        else if (dias >= 7) pen = 10.0;

        const notaFinal = Math.max(0, nota - pen);

        setResultado({
          fuente:              'local',
          notaOriginal:        nota,
          diasAtraso:          dias,
          puntosPenalizacion:  pen,
          notaFinal:           notaFinal,
          fueEntregadoATiempo: dias === 0,
          tituloTarea:         tarea?.titulo ?? '—',
          nombreEstudiante:    est?.nombre ?? '—',
          estado:              dias > 0 ? 'Atrasada' : 'Entregada',
          intentos:            0,
        });
        setHistorial([]);
      }
    } catch (err) {
      setAlertMsg({ type: 'error', text: 'Error al consultar la nota desde el servidor.' });
      setTimeout(() => setAlertMsg(null), 4000);
    } finally {
      setLoading(false);
    }
  };

  const handleLimpiar = () => {
    setForm({ estudianteId:'', cursoId:'', tareaId:'', notaOriginal:'', diasAtraso:'' });
    setResultado(null);
    setHistorial([]);
    setAlertMsg(null);
  };

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const getNombreEst  = (id) => estudiantes.find(e => e.id === id)?.nombre ?? `#${id}`;
  const getNombreTarea= (id) => tareas.find(t => t.id === id)?.titulo ?? `#${id}`;
  const fmtFecha = (d) => {
    if (!d) return '—';
    const dt = new Date(d);
    return `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}/${dt.getFullYear()}`;
  };

  // Entregas solo de estudiantes activos
  const idsActivos     = new Set(estudiantes.map(e => e.id));
  const entregasActivas = entregas.filter(e => idsActivos.has(e.estudianteId));

  return (
    <div>
      <div className="page-header">
        <h2>🧮 Módulo 1 – Cálculo de Nota Final</h2>
        <p>Ingrese los datos de la entrega para calcular la nota aplicando penalizaciones por atraso.</p>
      </div>

      <div className="grid-2" style={{ gap: 24, alignItems: 'start' }}>

        {/* ── FORMULARIO (igual estructura que Lab1) ─────────── */}
        <div className="card">
          <div className="card-title">📋 Datos de la Entrega</div>

          {alertMsg && (
            <div className={`alert alert-${alertMsg.type}`} style={{ marginBottom: 12 }}>
              {alertMsg.type === 'success' ? '✅' : '❌'} {alertMsg.text}
            </div>
          )}

          <form onSubmit={handleCalcular}>

            <div className="form-group">
              <label className="form-label">Identificación / Estudiante</label>
              <select className="form-select" required
                value={form.estudianteId} onChange={e => set('estudianteId', e.target.value)}>
                <option value="">Seleccione un estudiante…</option>
                {estudiantes.map(e => (
                  <option key={e.id} value={e.id}>{e.nombre} — {e.email}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">
                Curso {form.estudianteId && <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>(solo cursos matriculados)</span>}
              </label>
              <select className="form-select"
                value={form.cursoId}
                onChange={e => { set('cursoId', e.target.value); set('tareaId', ''); }}>
                <option value="">Todos los cursos</option>
                {cursosDisponibles.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Tarea</label>
              <select className="form-select"
                value={form.tareaId} onChange={e => set('tareaId', e.target.value)}>
                <option value="">Seleccione una tarea…</option>
                {tareasFiltradas.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.titulo} (Fecha límite: {fmtFecha(t.fechaLimite)})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Nota Original (Base 100)</label>
              <input className="form-input" type="number" min="0" max="100" step="0.5" required
                placeholder="Ej. 85" value={form.notaOriginal}
                onChange={e => set('notaOriginal', e.target.value)} />
            </div>

            <div className="form-group">
              <label className="form-label">Días de Atraso en la Entrega</label>
              <input className="form-input" type="number" min="0" required
                placeholder="Ej. 2  (0 = entregado a tiempo)" value={form.diasAtraso}
                onChange={e => set('diasAtraso', e.target.value)} />
              <p style={{ fontSize:'0.75rem', color:'var(--text-muted)', marginTop: 4 }}>
                💡 Penalización por atraso: 1-3 días (-5 pts) | 4-6 días (-7.5 pts) | 7+ días (-10 pts)
              </p>
            </div>

            <div style={{ display:'flex', gap: 10, marginTop: 8 }}>
              <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                🧮 Calcular Nota Final
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleLimpiar}>
                🔄 Limpiar Datos
              </button>
            </div>
          </form>
        </div>

        {/* ── RESULTADO ──────────────────────────────────────── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {loading && <LoadingSpinner text="Calculando…" />}

          {!loading && resultado && (
            <>
              <div className="card" style={{
                border: '1px solid var(--border-accent)',
                background: 'rgba(99,102,241,0.05)',
              }}>
                <div className="card-title">📊 Resultado del Cálculo</div>

                {resultado.fuente === 'api' && (
                  <div className="alert alert-info" style={{ marginBottom: 12, fontSize:'0.8rem' }}>
                    ℹ️ Se encontró una entrega registrada para este estudiante y tarea.
                  </div>
                )}

                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap: 10, marginBottom: 16 }}>
                  {[
                    { label:'Tarea',           val: resultado.tituloTarea },
                    { label:'Días de Atraso',  val: resultado.diasAtraso === 0
                        ? '✅ Entregado a tiempo'
                        : `⏰ ${resultado.diasAtraso} día(s)`,
                      color: resultado.diasAtraso > 0 ? 'var(--red)' : 'var(--green)' },
                    { label:'Penalización',    val: `-${resultado.puntosPenalizacion} pts`,
                      color: 'var(--red)' },
                    { label:'Estado',          val: resultado.estado ?? '—' },
                  ].map(({ label, val, color }) => (
                    <div key={label} style={{ padding:'10px 14px', background:'var(--bg-card-hover)',
                      borderRadius:'var(--radius-sm)' }}>
                      <div className="text-xs text-muted mb-4">{label}</div>
                      <div style={{ fontWeight:700, color: color ?? 'var(--text-primary)' }}>{val}</div>
                    </div>
                  ))}
                </div>

                <NotaComparacion
                  original={resultado.notaOriginal}
                  final={resultado.notaFinal}
                />

                <div style={{
                  marginTop: 16, padding:'14px 20px', borderRadius:'var(--radius-sm)', textAlign:'center',
                  background: resultado.notaFinal >= 70 ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
                  border:`1px solid ${resultado.notaFinal >= 70 ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
                }}>
                  <span style={{ color:'var(--text-muted)', fontSize:'0.85rem' }}>Nota Final: </span>
                  <span style={{
                    fontSize:'2rem', fontWeight:800,
                    color: resultado.notaFinal >= 70 ? 'var(--green)' : 'var(--red)',
                  }}>
                    {resultado.notaFinal.toFixed(1)}
                  </span>
                  <span style={{ color:'var(--text-muted)' }}> / 100</span>
                  <div style={{ fontSize:'0.78rem', color:'var(--text-muted)', marginTop: 4 }}>
                    {resultado.notaFinal >= 70 ? '✅ Aprobado' : '❌ Reprobado (mínimo 70 pts)'}
                  </div>
                </div>
              </div>

              {/* Historial de la entrega si existe */}
              {historial.length > 0 && (
                <div className="card">
                  <div className="card-title">📅 Historial de la Entrega</div>
                  <div style={{ display:'flex', flexDirection:'column', gap: 8 }}>
                    {historial.map((h, i) => (
                      <div key={i} style={{ display:'flex', gap: 10, alignItems:'flex-start',
                        padding:'10px 12px', background:'var(--bg-card-hover)',
                        borderRadius:'var(--radius-sm)', fontSize:'0.8rem' }}>
                        <span style={{ fontSize:'1rem' }}>•</span>
                        <div style={{ flex:1 }}>
                          <div style={{ display:'flex', justifyContent:'space-between' }}>
                            <span style={{ color:'var(--text-muted)' }}>
                              {h.estadoAnterior} → <strong style={{ color:'var(--text-primary)' }}>{h.estadoNuevo}</strong>
                            </span>
                            <span className="text-muted text-xs">
                              {fmtFecha(h.fecha)}
                            </span>
                          </div>
                          <div style={{ color:'var(--text-secondary)', marginTop: 2 }}>{h.descripcion}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {!loading && !resultado && (
            <div className="card" style={{ textAlign:'center', padding: 40, color:'var(--text-muted)' }}>
              <div style={{ fontSize:'3rem', marginBottom: 12 }}>🧮</div>
              <p>Complete el formulario y presione<br /><strong>Calcular Nota Final</strong></p>
            </div>
          )}
        </div>
      </div>

      {/* ── TABLA DE ENTREGAS REGISTRADAS ─────────────────── */}
      <div className="card" style={{ marginTop: 28 }}>
        <div className="card-title">📋 Entregas Registradas</div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>#</th><th>Estudiante</th><th>Tarea</th>
                <th>Nota Original</th><th>Nota Final</th><th>Intentos</th><th>Fecha Entrega</th><th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {entregasActivas.length === 0
                ? <tr><td colSpan={7} style={{ textAlign:'center', color:'var(--text-muted)', padding: 24 }}>Sin entregas registradas</td></tr>
                : entregasActivas.map((e, idx) => (
                  <tr key={e.id}>
                    <td className="text-muted">{idx + 1}</td>
                    <td style={{ fontWeight:600, color:'var(--text-primary)' }}>{getNombreEst(e.estudianteId)}</td>
                    <td className="text-sm">{getNombreTarea(e.tareaId)}</td>
                    <td style={{ color:'var(--text-muted)' }}>{e.puntajeObtenido}</td>
                    <td style={{ fontWeight:800, color: e.notaFinal >= 70 ? 'var(--green)' : 'var(--red)' }}>
                      {e.notaFinal}
                    </td>
                    <td style={{ textAlign:'center' }}>
                      <span className="badge badge-pendiente">{e.intentos}</span>
                    </td>
                    <td className="text-sm">{fmtFecha(e.fechaEntrega)}</td>
                    <td><EstadoBadge estado={e.estado} /></td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
