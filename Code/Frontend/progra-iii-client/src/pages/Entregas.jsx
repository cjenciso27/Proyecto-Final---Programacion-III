import { useState, useEffect } from 'react';
import { entregasAPI, estudiantesAPI, tareasAPI, cursosAPI, matriculaAPI } from '../services/api';
import { LoadingSpinner, EstadoBadge, EmptyState } from '../components/UI';
import Swal from 'sweetalert2';

export default function Entregas() {
  const [entregas,    setEntregas]    = useState([]);
  const [estudiantes, setEstudiantes] = useState([]);
  const [tareas,      setTareas]      = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [submitting,  setSubmitting]  = useState(false);
  const [filtroEst,   setFiltroEst]   = useState('');
  const [filtroCur,   setFiltroCur]   = useState('');
  const [filtroEstd,  setFiltroEstd]  = useState('');
  const [cursos,      setCursos]      = useState([]);
  const [form,        setForm]        = useState({ estudianteId: '', tareaId: '', puntajeObtenido: '' });

  // Cursos y tareas filtrados por matrícula
  const [cursosMatriculados, setCursosMatriculados] = useState([]);
  const [tareasDisponibles,  setTareasDisponibles]  = useState([]);

  const cargar = () => {
    setLoading(true);
    Promise.all([
      entregasAPI.filtrar(filtroEst, filtroCur, filtroEstd), 
      estudiantesAPI.getAll(), 
      tareasAPI.getAll(),
      cursosAPI.getAll()
    ])
      .then(([e, est, t, cur]) => { 
        setEntregas(e.data); 
        setEstudiantes(est.data); 
        setTareas(t.data); 
        setCursos(cur.data);
      })
      .catch(err => Swal.fire('Error', 'No se pudieron cargar los datos', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { cargar(); }, []);

  // Cuando cambia el estudiante seleccionado en el form, cargar sus cursos matriculados
  useEffect(() => {
    if (form.estudianteId) {
      matriculaAPI.getCursosPorEstudiante(form.estudianteId).then(res => {
        const cursoIds = res.data; // array de IDs
        const cursosDelEst = cursos.filter(c => cursoIds.includes(c.id));
        setCursosMatriculados(cursosDelEst);
        // Filtrar tareas a solo las de esos cursos
        const tareasDelEst = tareas.filter(t => cursoIds.includes(t.cursoId));
        setTareasDisponibles(tareasDelEst);
        // Resetear tarea seleccionada si no está en la lista
        setForm(f => ({ ...f, tareaId: '' }));
      }).catch(() => {
        setCursosMatriculados(cursos);
        setTareasDisponibles(tareas);
      });
    } else {
      setCursosMatriculados(cursos);
      setTareasDisponibles(tareas);
    }
  }, [form.estudianteId, cursos, tareas]);

  // Filtro de cursos del dropdown por matrícula del estudiante seleccionado en los filtros
  const [cursosFiltro, setCursosFiltro] = useState([]);
  useEffect(() => {
    if (filtroEst) {
      matriculaAPI.getCursosPorEstudiante(filtroEst).then(res => {
        const cursoIds = res.data;
        setCursosFiltro(cursos.filter(c => cursoIds.includes(c.id)));
      }).catch(() => setCursosFiltro(cursos));
    } else {
      setCursosFiltro(cursos);
    }
  }, [filtroEst, cursos]);

  const handleCrear = async (e) => {
    e.preventDefault();
    if (!form.estudianteId || !form.tareaId || form.puntajeObtenido === '') return;
    setSubmitting(true);
    try {
      const res = await entregasAPI.create({
        estudianteId: parseInt(form.estudianteId),
        tareaId: parseInt(form.tareaId),
        puntajeObtenido: parseFloat(form.puntajeObtenido)
      });
      if (res.data.codigo < 0) {
        Swal.fire('Error', res.data.mensaje, 'error');
      } else {
        Swal.fire('Éxito', res.data.mensaje, 'success');
        setForm({ estudianteId: '', tareaId: '', puntajeObtenido: '' });
        cargar();
      }
    } catch (err) {
      Swal.fire('Error', err.response?.data?.mensaje || 'Error al registrar la entrega', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const getNombre = (id) => estudiantes.find(e => e.id === id)?.nombre ?? `#${id}`;
  const getTarea  = (id) => tareas.find(t => t.id === id)?.titulo ?? `#${id}`;
  const getCurso  = (id) => cursos.find(c => c.id === id)?.nombre ?? `#${id}`;
  const fmtFecha  = (d) => {
    if (!d) return '—';
    const dt = new Date(d);
    return `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}/${dt.getFullYear()}`;
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h2>📋 Entregas</h2>
            <p>Registro completo de todas las entregas del sistema</p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <select className="form-select" value={filtroEst} onChange={e => setFiltroEst(e.target.value)}>
              <option value="">Todos los estudiantes</option>
              {estudiantes.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
            </select>
            <select className="form-select" value={filtroCur} onChange={e => setFiltroCur(e.target.value)}>
              <option value="">Todos los cursos</option>
              {cursosFiltro.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
            <select className="form-select" value={filtroEstd} onChange={e => setFiltroEstd(e.target.value)}>
              <option value="">Todos los estados</option>
              <option value="1">Entregada</option>
              <option value="2">Atrasada</option>
            </select>
            <button className="btn btn-primary" onClick={cargar}>Filtrar</button>
          </div>
        </div>
      </div>

      {/* ── FORMULARIO REGISTRAR ENTREGA ── */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-title">📝 Registrar Nueva Entrega</div>
        <form onSubmit={handleCrear} className="grid-3" style={{ alignItems: 'end', gap: 16 }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Estudiante</label>
            <select className="form-select" required
              value={form.estudianteId} onChange={e => setForm(f => ({ ...f, estudianteId: e.target.value }))}>
              <option value="">Seleccione estudiante…</option>
              {estudiantes.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Tarea {form.estudianteId && <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>(solo cursos matriculados)</span>}</label>
            <select className="form-select" required
              value={form.tareaId} onChange={e => setForm(f => ({ ...f, tareaId: e.target.value }))}>
              <option value="">Seleccione tarea…</option>
              {tareasDisponibles.map(t => <option key={t.id} value={t.id}>{t.titulo} ({getCurso(t.cursoId)})</option>)}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Puntaje Obtenido</label>
            <input type="number" className="form-input" min="0" max="100" step="0.5" required
              placeholder="Ej: 85"
              value={form.puntajeObtenido} onChange={e => setForm(f => ({ ...f, puntajeObtenido: e.target.value }))} />
          </div>
          <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Registrando...' : '✅ Registrar Entrega'}
            </button>
          </div>
        </form>
      </div>

      {loading ? <LoadingSpinner /> : (
        <div className="card">
          {entregas.length === 0
            ? <EmptyState icon="📋" title="Sin entregas" desc="No hay entregas registradas que coincidan con el filtro." />
            : (
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>#</th><th>Estudiante</th><th>Tarea</th>
                      <th>Nota Original</th><th>Nota Final</th><th>Fecha Entrega</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entregas.map((e, idx) => (
                      <tr key={e.id}>
                        <td className="text-muted">{idx + 1}</td>
                        <td style={{ fontWeight:600, color:'var(--text-primary)' }}>{getNombre(e.estudianteId)}</td>
                        <td className="text-sm">{getTarea(e.tareaId)}</td>
                        <td style={{ color:'var(--text-muted)' }}>{e.puntajeObtenido}</td>
                        <td style={{ fontWeight:800, color: e.notaFinal >= 70 ? 'var(--green)' : 'var(--red)' }}>
                          {e.notaFinal}
                        </td>
                        <td className="text-sm">{fmtFecha(e.fechaEntrega)}</td>
                        <td><EstadoBadge estado={e.estado} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          }
        </div>
      )}
    </div>
  );
}
