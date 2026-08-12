import axios from 'axios';

const API_BASE = 'http://localhost:5265/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

// ─── ESTUDIANTES ──────────────────────────────────────────────────────
export const estudiantesAPI = {
  getAll:   ()             => api.get('/estudiantes'),
  getById:  (id)           => api.get(`/estudiantes/${id}`),
  create:   (data)         => api.post('/estudiantes', data),
  update:   (id, data)     => api.put(`/estudiantes/${id}`, data),
  delete:   (id)           => api.delete(`/estudiantes/${id}`),
};

// ─── CURSOS ───────────────────────────────────────────────────────────
export const cursosAPI = {
  getAll:   ()             => api.get('/cursos'),
  getById:  (id)           => api.get(`/cursos/${id}`),
  create:   (data)         => api.post('/cursos', data),
  update:   (id, data)     => api.put(`/cursos/${id}`, data),
  delete:   (id)           => api.delete(`/cursos/${id}`),
};

// ─── TAREAS ───────────────────────────────────────────────────────────
export const tareasAPI = {
  getAll:       ()         => api.get('/tareas'),
  getByCurso:   (cursoId)  => api.get(`/tareas/curso/${cursoId}`),
  getById:      (id)       => api.get(`/tareas/${id}`),
  create:       (data)     => api.post('/tareas', data),
  update:       (id, data) => api.put(`/tareas/${id}`, data),
  delete:       (id)       => api.delete(`/tareas/${id}`),
};

// ─── ENTREGAS (Módulo 1) ──────────────────────────────────────────────
export const entregasAPI = {
  getAll:           ()              => api.get('/entregas'),
  getById:          (id)            => api.get(`/entregas/${id}`),
  getByEstudiante:  (estId)         => api.get(`/entregas/estudiante/${estId}`),
  getByTarea:       (tareaId)       => api.get(`/entregas/tarea/${tareaId}`),
  getNota:          (id)            => api.get(`/entregas/${id}/nota`),
  create:           (data)          => api.post('/entregas', data),
  filtrar:          (estId, curId, est) => {
    let params = [];
    if (estId) params.push(`estudianteId=${estId}`);
    if (curId) params.push(`cursoId=${curId}`);
    if (est)   params.push(`estado=${est}`);
    return api.get(`/entregas/filtrar?${params.join('&')}`);
  }
};

// ─── MATRÍCULA ────────────────────────────────────────────────────────
export const matriculaAPI = {
  getCursosPorEstudiante: (estId) => api.get(`/matricula/estudiante/${estId}`),
  getEstudiantesPorCurso: (cursoId) => api.get(`/matricula/curso/${cursoId}`),
};

// ─── CUMPLIMIENTO (Módulo 2) ──────────────────────────────────────────
export const cumplimientoAPI = {
  getAvanceIndividual: (estId, cursoId) => api.get(`/cumplimiento/estudiante/${estId}/curso/${cursoId}`),
  getComparativa:      (cursoId)        => api.get(`/cumplimiento/curso/${cursoId}`),
  getRiesgo:           (cursoId)        => api.get(`/cumplimiento/riesgo/${cursoId}`),
};

export default api;
