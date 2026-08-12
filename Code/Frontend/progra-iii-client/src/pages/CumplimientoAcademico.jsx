import { useState, useEffect } from 'react';
import { cumplimientoAPI, cursosAPI, estudiantesAPI, matriculaAPI, tareasAPI } from '../services/api';
import Swal from 'sweetalert2';
import { LoadingSpinner, ProgressBar } from '../components/UI';

const fmtFecha = (v) => {
  if (!v) return '—';
  const d = new Date(v);
  return isNaN(d) ? '—' : d.toLocaleDateString('es-CR');
};

export default function CumplimientoAcademico() {
  const [cursos,      setCursos]      = useState([]);
  const [estudiantes, setEstudiantes] = useState([]);
  const [tareas,      setTareas]      = useState([]);

  const [form, setForm] = useState({
    estudianteId: '',
    cursoId:      '',
    fecha:        new Date().toISOString().slice(0, 10),
  });

  const [avanceInd,  setAvanceInd]  = useState(null);
  const [avanceCur,  setAvanceCur]  = useState([]);
  const [loading,    setLoading]    = useState(false);

  // Cursos filtrados por matrícula del estudiante seleccionado
  const [cursosDisponibles, setCursosDisponibles] = useState([]);

  useEffect(() => {
    Promise.all([cursosAPI.getAll(), estudiantesAPI.getAll(), tareasAPI.getAll()]).then(([c, e, t]) => {
      setCursos(c.data);
      setEstudiantes(e.data);
      setCursosDisponibles(c.data);
      setTareas(t.data);
    });
  }, []);

  // Cuando cambia el estudiante, filtrar cursos por matrícula
  useEffect(() => {
    if (form.estudianteId) {
      matriculaAPI.getCursosPorEstudiante(form.estudianteId).then(res => {
        const cursoIds = res.data;
        const filtrados = cursos.filter(c => cursoIds.includes(c.id));
        setCursosDisponibles(filtrados);
        // Si el curso seleccionado no está en la lista, resetear
        if (!cursoIds.includes(parseInt(form.cursoId))) {
          setForm(f => ({ ...f, cursoId: filtrados.length > 0 ? String(filtrados[0].id) : '' }));
        }
      }).catch(() => setCursosDisponibles(cursos));
    } else {
      setCursosDisponibles(cursos);
    }
  }, [form.estudianteId, cursos]);

  const handleRegistrar = async (e) => {
    e.preventDefault();
    if (!form.cursoId) return; // estudiante es opcional ahora

    const cursoSeleccionado = cursos.find(c => c.id === parseInt(form.cursoId));

    try {
      // 1) Verificar si el curso tiene estudiantes matriculados
      const resEstudiantes = await matriculaAPI.getEstudiantesPorCurso(form.cursoId);
      if (!resEstudiantes.data || resEstudiantes.data.length === 0) {
        Swal.fire('Atención', `El curso ${cursoSeleccionado?.nombre || `#${form.cursoId}`} no tiene estudiantes matriculados`, 'warning');
        return;
      }
    } catch (err) {
      Swal.fire('Error', 'No se pudo verificar la matrícula del curso', 'error');
      return;
    }

    // 2) Verificar si el curso tiene tareas asignadas
    const tareasDelCurso = tareas.filter(t => t.cursoId === parseInt(form.cursoId));
    
    if (tareasDelCurso.length === 0) {
      Swal.fire('Atención', `El curso ${cursoSeleccionado?.nombre || `#${form.cursoId}`} no tiene tareas asignadas`, 'warning');
      return;
    }

    setLoading(true);
    setAvanceInd(null);
    setAvanceCur([]);
    try {
      if (form.estudianteId) {
        const ind = await cumplimientoAPI.getAvanceIndividual(form.estudianteId, form.cursoId);
        setAvanceInd(ind.data);
      } else {
        const cur = await cumplimientoAPI.getComparativa(form.cursoId);
        setAvanceCur(cur.data);
      }
    } catch {
      // sin datos
    } finally {
      setLoading(false);
    }
  };

  const handleLimpiar = () => {
    setForm(f => ({ ...f, estudianteId: '', cursoId: cursos.length > 0 ? String(cursos[0].id) : '' }));
    setCursosDisponibles(cursos);
    setAvanceInd(null);
    setAvanceCur([]);
  };

  return (
    <div>
      <div className="page-header">
        <h2>📊 Módulo 2 – Evaluación de Cumplimiento Académico</h2>
        <p>Calcule el porcentaje de avance de un estudiante en un curso (tareas entregadas vs. total).</p>
      </div>

      <div className="grid-2" style={{ gap: 24, alignItems: 'start' }}>

        {/* ── FORMULARIO ── */}
        <div className="card">
          <div className="card-title">📝 Registrar Evaluación</div>

          <form onSubmit={handleRegistrar}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Estudiante</label>
              <select className="form-select"
                value={form.estudianteId} onChange={e => setForm(f => ({ ...f, estudianteId: e.target.value }))}>
                <option value="">-- Ver todos los del curso --</option>
                {estudiantes.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">
                Curso {form.estudianteId && <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>(solo cursos matriculados)</span>}
              </label>
              <select className="form-select" required
                value={form.cursoId} onChange={e => setForm(f => ({ ...f, cursoId: e.target.value }))}>
                <option value="">Seleccione un curso…</option>
                {cursosDisponibles.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Fecha de Evaluación</label>
              <input className="form-input" type="date" required
                value={form.fecha} onChange={e => setForm(f => ({ ...f, fecha: e.target.value }))} />
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
              <button type="submit" className="btn btn-primary" style={{ flex: 1 }}
                disabled={!form.cursoId}>
                📈 Registrar Evaluación
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleLimpiar}>
                🔄 Limpiar
              </button>
            </div>
          </form>
        </div>

        {/* ── RESULTADO ── */}
        <div>
          {loading && <LoadingSpinner text="Calculando avance…" />}

          {!loading && avanceInd && (
            <div className="card" style={{ border: '1px solid var(--border-accent)', background: 'rgba(59,130,246,0.05)' }}>
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>{avanceInd.nombreEstudiante}</div>
                <div className="text-sm text-muted">{avanceInd.nombreCurso} · {form.fecha}</div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: '0.85rem' }}>
                  <span style={{ fontWeight: 600 }}>Cumplimiento (Tareas entregadas vs asignadas: {avanceInd.tareasEntregadas}/{avanceInd.totalTareasAsignadas})</span>
                </div>
                {avanceInd.porcentajeCumplimiento === -1 ? (
                  <div style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontSize: '0.8rem' }}>No hay tareas asignadas aún.</div>
                ) : (
                  <ProgressBar value={avanceInd.porcentajeCumplimiento} />
                )}
              </div>

              <div style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: '0.85rem' }}>
                  <span style={{ fontWeight: 600 }}>Progreso del Curso (Tareas entregadas vs proyectadas: {avanceInd.tareasEntregadas}/{avanceInd.totalTareasProyectadas})</span>
                </div>
                {avanceInd.porcentajeProgreso === -1 ? (
                  <div style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontSize: '0.8rem' }}>Total de tareas no proyectado.</div>
                ) : (
                  <ProgressBar value={avanceInd.porcentajeProgreso} color="var(--blue)" />
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 10, marginBottom: 16 }}>
                <div style={{ textAlign: 'center', padding: 12, background: 'var(--bg-card-hover)', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: avanceInd.notaPromedio >= 70 ? 'var(--green)' : 'var(--red)' }}>
                    {avanceInd.notaPromedio.toFixed(1)}
                  </div>
                  <div className="text-xs text-muted">Nota prom.</div>
                </div>
              </div>

              <div className="card mt-16">
                <div className="card-title">📝 Detalle de Tareas</div>
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr><th>Tarea</th><th>Estado</th><th>Fecha Entrega</th><th>Puntaje</th></tr>
                    </thead>
                    <tbody>
                      {avanceInd.detalleEntregas.map(d => (
                        <tr key={d.tareaId}>
                          <td style={{ fontWeight: 600 }}>{d.tituloTarea}</td>
                          <td><span className={`badge badge-${d.estado.toLowerCase()}`}>{d.estado}</span></td>
                          <td className="text-sm">{fmtFecha(d.fechaEntrega)}</td>
                          <td style={{ fontWeight: 800 }}>{d.puntaje} / 100</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {!loading && avanceCur && avanceCur.length > 0 && (
            <div className="card">
              <div className="card-title">📊 Comparativa del Curso</div>
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Estudiante</th>
                      <th>Tareas Entregadas</th>
                      <th>Cumplimiento Asignado</th>
                      <th>Progreso Curso</th>
                      <th>Nota Promedio</th>
                      <th>Riesgo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {avanceCur.map((a) => (
                      <tr key={a.estudianteId} style={a.notaPromedio < 70 ? { background: 'rgba(239,68,68,0.05)' } : {}}>
                        <td style={{ fontWeight: 600 }}>{a.nombreEstudiante}</td>
                        <td>{a.tareasEntregadas} / {a.totalTareasProyectadas}</td>
                        <td>{a.porcentajeCumplimiento >= 0 ? `${a.porcentajeCumplimiento}%` : 'N/A'}</td>
                        <td>{a.porcentajeProgreso >= 0 ? `${a.porcentajeProgreso}%` : 'N/A'}</td>
                        <td style={{ fontWeight: 800, color: a.notaPromedio >= 70 ? 'var(--green)' : 'var(--red)' }}>
                          {a.notaPromedio}
                        </td>
                        <td>
                          {a.notaPromedio < 70 ? (
                            <span className="badge badge-rechazada">En Riesgo</span>
                          ) : (
                            <span className="badge badge-aprobada">Al Día</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {!loading && !avanceInd && avanceCur.length === 0 && (
            <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
              <div style={{ fontSize: '3rem', marginBottom: 12 }}>📊</div>
              <p>Complete el formulario y presione<br /><strong>Registrar Evaluación</strong></p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
