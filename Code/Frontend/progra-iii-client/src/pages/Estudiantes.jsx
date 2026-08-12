import { useState, useEffect } from 'react';
import { estudiantesAPI, cursosAPI, matriculaAPI } from '../services/api';
import { LoadingSpinner, EmptyState, Modal } from '../components/UI';

export default function Estudiantes() {
  const [lista,   setLista]   = useState([]);
  const [cursos,  setCursos]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal,   setModal]   = useState(false);
  const [editObj, setEditObj] = useState(null);
  const [form,    setForm]    = useState({ nombre:'', email:'', carrera:'', cursoIds: [] });
  const [alert,   setAlert]   = useState(null);

  const cargar = () => {
    setLoading(true);
    Promise.all([estudiantesAPI.getAll(), cursosAPI.getAll()])
      .then(([r, c]) => { setLista(r.data); setCursos(c.data); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { cargar(); }, []);

  const abrirCrear = () => {
    setEditObj(null);
    setForm({ nombre:'', email:'', carrera:'', cursoIds: [] });
    setModal(true);
  };
  const abrirEditar = async (e) => {
    setEditObj(e);
    setForm({ nombre: e.nombre, email: e.email, carrera: e.carrera, cursoIds: [] });
    setModal(true);
    try {
      const res = await matriculaAPI.getCursosPorEstudiante(e.id);
      setForm(f => ({ ...f, cursoIds: res.data }));
    } catch {}
  };

  const toggleCurso = (cursoId) => {
    setForm(f => {
      const ids = f.cursoIds.includes(cursoId)
        ? f.cursoIds.filter(id => id !== cursoId)
        : [...f.cursoIds, cursoId];
      return { ...f, cursoIds: ids };
    });
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    // Validación: mínimo 1 curso
    if (form.cursoIds.length === 0) {
      setAlert({ type:'error', text:'Debe seleccionar al menos 1 curso para matricular.' });
      setTimeout(() => setAlert(null), 4000);
      return;
    }
    try {
      if (editObj) {
        await estudiantesAPI.update(editObj.id, { nombre: form.nombre, email: form.email, carrera: form.carrera, cursoIds: form.cursoIds });
        setAlert({ type:'success', text:'Estudiante actualizado y matrícula guardada.' });
      } else {
        await estudiantesAPI.create({ nombre: form.nombre, email: form.email, carrera: form.carrera, cursoIds: form.cursoIds });
        setAlert({ type:'success', text:'Estudiante registrado y matriculado.' });
      }
      setModal(false);
      cargar();
    } catch (e) {
      setAlert({ type:'error', text: e.response?.data || 'Error al guardar.' });
    }
    setTimeout(() => setAlert(null), 4000);
  };

  const eliminar = async (id) => {
    if (!confirm('¿Eliminar este estudiante?')) return;
    await estudiantesAPI.delete(id);
    cargar();
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h2>👥 Estudiantes</h2>
            <p>Gestión de estudiantes registrados en el sistema</p>
          </div>
          <button className="btn btn-primary" onClick={abrirCrear}>+ Nuevo Estudiante</button>
        </div>
      </div>

      {alert && <div className={`alert alert-${alert.type}`}>{alert.type==='success'?'✅':'❌'} {alert.text}</div>}

      {loading ? <LoadingSpinner /> : (
        <div className="card">
          {lista.length === 0
            ? <EmptyState icon="👥" title="Sin estudiantes" desc="Agregue el primer estudiante." />
            : (
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr><th>#</th><th>Nombre</th><th>Email</th><th>Carrera</th><th>Acciones</th></tr>
                  </thead>
                  <tbody>
                    {lista.map((e, idx) => (
                      <tr key={e.id}>
                        <td className="text-muted">{idx + 1}</td>
                        <td style={{ fontWeight:600, color:'var(--text-primary)' }}>{e.nombre}</td>
                        <td>{e.email}</td>
                        <td>{e.carrera}</td>
                        <td>
                          <div style={{ display:'flex', gap:6 }}>
                            <button className="btn btn-secondary btn-sm" onClick={() => abrirEditar(e)}>✏️ Editar</button>
                            <button className="btn btn-danger btn-sm" onClick={() => eliminar(e.id)}>🗑️</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          }
        </div>
      )}

      {modal && (
        <Modal title={editObj ? '✏️ Editar Estudiante' : '👤 Nuevo Estudiante'}
          onClose={() => setModal(false)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setModal(false)}>Cancelar</button>
              <button className="btn btn-primary" form="form-est" type="submit">
                {editObj ? 'Guardar cambios' : 'Registrar'}
              </button>
            </>
          }
        >
          <form id="form-est" onSubmit={handleSubmit}>
            {[
              { key:'nombre',  label:'Nombre completo',  type:'text',  placeholder:'Ej: Charlie Ramírez' },
              { key:'email',   label:'Email institucional', type:'email', placeholder:'Ej: charlie@uia.ac.cr' },
              { key:'carrera', label:'Carrera',           type:'text',  placeholder:'Ej: Ing. Software' },
            ].map(({ key, label, type, placeholder }) => (
              <div className="form-group" key={key}>
                <label className="form-label">{label}</label>
                <input className="form-input" type={type} required placeholder={placeholder}
                  value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} />
              </div>
            ))}

            {/* Sección de matrícula */}
            <div className="form-group" style={{ marginTop: 8 }}>
              <label className="form-label" style={{ marginBottom: 8 }}>
                📚 Matricular en cursos <span style={{ color: 'var(--red)', fontSize: '0.8rem' }}>(mínimo 1 requerido)</span>
              </label>
              {cursos.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontSize: '0.85rem' }}>
                  No hay cursos disponibles. Cree un curso primero.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {cursos.map(c => (
                    <label key={c.id} style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      padding: '10px 14px',
                      borderRadius: 'var(--radius-sm)',
                      background: form.cursoIds.includes(c.id) ? 'var(--accent-light)' : 'var(--bg-card-hover)',
                      border: form.cursoIds.includes(c.id) ? '1px solid var(--border-accent)' : '1px solid var(--border)',
                      cursor: 'pointer',
                      transition: 'var(--transition)',
                    }}>
                      <input type="checkbox"
                        checked={form.cursoIds.includes(c.id)}
                        onChange={() => toggleCurso(c.id)}
                        style={{ accentColor: 'var(--accent-primary)', width: 18, height: 18 }}
                      />
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{c.nombre}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{c.descripcion}</div>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
