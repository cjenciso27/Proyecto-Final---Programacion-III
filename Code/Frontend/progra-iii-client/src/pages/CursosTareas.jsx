import { useState, useEffect } from 'react';
import { cursosAPI, tareasAPI, estudiantesAPI, matriculaAPI } from '../services/api';
import Swal from 'sweetalert2';
import { LoadingSpinner, EmptyState, Modal } from '../components/UI';

export default function CursosTareas() {
  const [cursos,      setCursos]      = useState([]);
  const [tareas,      setTareas]      = useState([]);
  const [estudiantes, setEstudiantes] = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [cursoSel,    setCursoSel]    = useState(null);
  const [modal,       setModal]       = useState(null); // 'curso' | 'tarea' | null
  const [editObj,     setEditObj]     = useState(null);
  const [form,        setForm]        = useState({});
  const [matricularEst, setMatricularEst] = useState(false);
  const [estSeleccionados, setEstSeleccionados] = useState([]);

  const cargar = () => {
    setLoading(true);
    Promise.all([cursosAPI.getAll(), tareasAPI.getAll(), estudiantesAPI.getAll()])
      .then(([c, t, e]) => { setCursos(c.data); setTareas(t.data); setEstudiantes(e.data); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { cargar(); }, []);

  const showAlert = (type, text) => { 
    Swal.fire({
      icon: type,
      title: type === 'success' ? 'Éxito' : 'Error',
      text: text,
      timer: type === 'success' ? 3000 : undefined,
      showConfirmButton: type !== 'success',
    });
  };

  // Cursos
  const abrirCurso = async (c = null) => {
    setEditObj(c);
    setForm(c ? { nombre: c.nombre, descripcion: c.descripcion, creditosMax: c.creditosMax, totalTareasProyectadas: c.totalTareasProyectadas } : { nombre:'', descripcion:'', creditosMax: 4, totalTareasProyectadas: 10 });
    setMatricularEst(false);
    setEstSeleccionados([]);
    setModal('curso');

    if (c) {
      try {
        const res = await matriculaAPI.getEstudiantesPorCurso(c.id);
        setEstSeleccionados(res.data);
        if (res.data.length > 0) setMatricularEst(true);
      } catch {}
    }
  };

  const submitCurso = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, creditosMax: parseInt(form.creditosMax), totalTareasProyectadas: parseInt(form.totalTareasProyectadas) };
      if (matricularEst) {
        payload.estudianteIds = estSeleccionados;
      } else {
        payload.estudianteIds = [];
      }
      if (editObj) await cursosAPI.update(editObj.id, payload);
      else         await cursosAPI.create(payload);
      setModal(null); cargar(); showAlert('success', editObj ? 'Curso actualizado.' : 'Curso creado.');
    } catch { showAlert('error', 'Error al guardar el curso.'); }
  };

  const eliminarCurso = async (id) => {
    const result = await Swal.fire({
      title: '¿Eliminar este curso?',
      text: "No podrás revertir esto.",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });
    if (!result.isConfirmed) return;
    await cursosAPI.delete(id); cargar();
  };

  // Tareas
  const abrirTarea = (t = null) => {
    setEditObj(t);
    const hoy = new Date().toISOString().slice(0,10);
    setForm(t
      ? { titulo: t.titulo, descripcion: t.descripcion, fechaLimite: t.fechaLimite?.slice(0,10), puntajeMaximo: t.puntajeMaximo, porcentajeCurso: t.porcentajeCurso }
      : { titulo:'', descripcion:'', fechaLimite: hoy, puntajeMaximo:100, porcentajeCurso:20 });
    setModal('tarea');
  };

  const submitTarea = async (e) => {
    e.preventDefault();
    const payload = {
      titulo: form.titulo, descripcion: form.descripcion,
      fechaLimite: new Date(form.fechaLimite).toISOString(),
      puntajeMaximo: parseFloat(form.puntajeMaximo),
      porcentajeCurso: parseFloat(form.porcentajeCurso),
      cursoId: cursoSel,
    };
    try {
      if (editObj) await tareasAPI.update(editObj.id, payload);
      else         await tareasAPI.create(payload);
      setModal(null); cargar(); showAlert('success', editObj ? 'Tarea actualizada.' : 'Tarea creada.');
    } catch (err) { 
      showAlert('error', err.response?.data?.message || 'Error al guardar la tarea.'); 
    }
  };

  const eliminarTarea = async (id) => {
    const result = await Swal.fire({
      title: '¿Eliminar esta tarea?',
      text: "No podrás revertir esto.",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });
    if (!result.isConfirmed) return;
    await tareasAPI.delete(id); cargar();
  };

  const tareasCurso = (cursoId) => tareas.filter(t => t.cursoId === cursoId);

  const fmtFecha = (d) => {
    if (!d) return '—';
    const dt = new Date(d);
    return `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}/${dt.getFullYear()}`;
  };

  const esAtrasada = (d) => d && new Date(d) < new Date();

  return (
    <div>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h2>📚 Cursos y Tareas</h2>
            <p>Gestión de cursos y sus tareas asignadas</p>
          </div>
          <button className="btn btn-primary" onClick={() => abrirCurso()}>+ Nuevo Curso</button>
        </div>
      </div>

      {loading ? <LoadingSpinner /> : (
        <div style={{ display:'flex', flexDirection:'column', gap: 20 }}>
          {cursos.length === 0
            ? <EmptyState icon="📚" title="Sin cursos" desc="Cree el primer curso." />
            : cursos.map(c => (
              <div key={c.id} className="card">
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom: 16 }}>
                  <div>
                    <h3 style={{ fontWeight:700, fontSize:'1.05rem', color:'var(--text-primary)' }}>{c.nombre}</h3>
                    <div className="text-sm text-muted">{c.descripcion}</div>
                    <div style={{ marginTop: 4 }}>
                      <span className="badge badge-entregada">{c.creditosMax} créditos</span>
                      <span className="text-xs text-muted" style={{ marginLeft: 8 }}>
                        {tareasCurso(c.id).length} / {c.totalTareasProyectadas} tarea(s) asignadas
                      </span>
                    </div>
                  </div>
                  <div style={{ display:'flex', gap: 6 }}>
                    <button className="btn btn-primary btn-sm"
                      onClick={() => { setCursoSel(c.id); abrirTarea(); }}>
                      + Tarea
                    </button>
                    <button className="btn btn-secondary btn-sm" onClick={() => abrirCurso(c)}>✏️</button>
                    <button className="btn btn-danger btn-sm" onClick={() => eliminarCurso(c.id)}>🗑️</button>
                  </div>
                </div>

                {tareasCurso(c.id).length > 0 && (
                  <div className="table-wrapper">
                    <table>
                      <thead>
                        <tr><th>Tarea</th><th>Fecha Límite</th><th>Puntaje Máx.</th><th>% del Curso</th><th>Acciones</th></tr>
                      </thead>
                      <tbody>
                        {tareasCurso(c.id).map(t => (
                          <tr key={t.id}>
                            <td style={{ fontWeight:600, color:'var(--text-primary)' }}>{t.titulo}</td>
                            <td style={{ color: esAtrasada(t.fechaLimite) ? 'var(--red)' : 'var(--text-secondary)' }}>
                              {esAtrasada(t.fechaLimite) ? '⏰ ' : ''}{fmtFecha(t.fechaLimite)}
                            </td>
                            <td>{t.puntajeMaximo}</td>
                            <td>
                              <span className="badge badge-reenviada">{t.porcentajeCurso}%</span>
                            </td>
                            <td>
                              <div style={{ display:'flex', gap:6 }}>
                                <button className="btn btn-secondary btn-sm"
                                  onClick={() => { setCursoSel(c.id); abrirTarea(t); }}>✏️</button>
                                <button className="btn btn-danger btn-sm" onClick={() => eliminarTarea(t.id)}>🗑️</button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))
          }
        </div>
      )}

      {/* MODAL CURSO */}
      {modal === 'curso' && (
        <Modal title={editObj ? '✏️ Editar Curso' : '📚 Nuevo Curso'}
          onClose={() => setModal(null)}
          footer={<>
            <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancelar</button>
            <button className="btn btn-primary" form="form-curso" type="submit">
              {editObj ? 'Guardar' : 'Crear Curso'}
            </button>
          </>}
        >
          <form id="form-curso" onSubmit={submitCurso}>
            <div className="form-group">
              <label className="form-label">Nombre del Curso</label>
              <input className="form-input" required placeholder="Ej: Programación III"
                value={form.nombre || ''} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Descripción</label>
              <input className="form-input" placeholder="Breve descripción..."
                value={form.descripcion || ''} onChange={e => setForm(f => ({ ...f, descripcion: e.target.value }))} />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Créditos</label>
                <input className="form-input" type="number" min="1" max="6" required
                  value={form.creditosMax || 4} onChange={e => setForm(f => ({ ...f, creditosMax: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Total Tareas Proyectadas</label>
                <input className="form-input" type="number" min="1" max="50" required
                  value={form.totalTareasProyectadas || 10} onChange={e => setForm(f => ({ ...f, totalTareasProyectadas: e.target.value }))} />
              </div>
            </div>

            {/* Sección de matrícula */}
            <div className="form-group" style={{ marginTop: 8 }}>
              <label className="form-label" style={{ marginBottom: 10 }}>👥 ¿Desea matricular estudiantes?</label>
              <div style={{ display: 'flex', gap: 10, marginBottom: matricularEst ? 12 : 0 }}>
                <button type="button" className={`btn btn-sm ${matricularEst ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setMatricularEst(true)}>Sí</button>
                <button type="button" className={`btn btn-sm ${!matricularEst ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => { setMatricularEst(false); setEstSeleccionados([]); }}>No</button>
              </div>

              {matricularEst && (
                estudiantes.length === 0 ? (
                  <div style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontSize: '0.85rem' }}>
                    No hay estudiantes registrados.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {estudiantes.map(est => (
                      <label key={est.id} style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        padding: '10px 14px',
                        borderRadius: 'var(--radius-sm)',
                        background: estSeleccionados.includes(est.id) ? 'var(--accent-light)' : 'var(--bg-card-hover)',
                        border: estSeleccionados.includes(est.id) ? '1px solid var(--border-accent)' : '1px solid var(--border)',
                        cursor: 'pointer',
                        transition: 'var(--transition)',
                      }}>
                        <input type="checkbox"
                          checked={estSeleccionados.includes(est.id)}
                          onChange={() => {
                            setEstSeleccionados(prev =>
                              prev.includes(est.id) ? prev.filter(id => id !== est.id) : [...prev, est.id]
                            );
                          }}
                          style={{ accentColor: 'var(--accent-primary)', width: 18, height: 18 }}
                        />
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{est.nombre}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{est.email} · {est.carrera}</div>
                        </div>
                      </label>
                    ))}
                  </div>
                )
              )}
            </div>
          </form>
        </Modal>
      )}

      {/* MODAL TAREA */}
      {modal === 'tarea' && (
        <Modal title={editObj ? '✏️ Editar Tarea' : '📝 Nueva Tarea'}
          onClose={() => setModal(null)}
          footer={<>
            <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancelar</button>
            <button className="btn btn-primary" form="form-tarea" type="submit">
              {editObj ? 'Guardar' : 'Crear Tarea'}
            </button>
          </>}
        >
          <form id="form-tarea" onSubmit={submitTarea}>
            <div className="form-group">
              <label className="form-label">Título de la Tarea</label>
              <input className="form-input" required placeholder="Ej: API REST con C#"
                value={form.titulo || ''} onChange={e => setForm(f => ({ ...f, titulo: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Descripción</label>
              <input className="form-input" placeholder="Descripción de la tarea..."
                value={form.descripcion || ''} onChange={e => setForm(f => ({ ...f, descripcion: e.target.value }))} />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Fecha Límite</label>
                <input className="form-input" type="date" required
                  value={form.fechaLimite || ''} onChange={e => setForm(f => ({ ...f, fechaLimite: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Puntaje Máximo</label>
                <input className="form-input" type="number" min="1" max="100" required
                  value={form.puntajeMaximo || 100} onChange={e => setForm(f => ({ ...f, puntajeMaximo: e.target.value }))} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Porcentaje del Curso (%)</label>
              <input className="form-input" type="number" min="1" max="100" required
                value={form.porcentajeCurso || 20} onChange={e => setForm(f => ({ ...f, porcentajeCurso: e.target.value }))} />
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
