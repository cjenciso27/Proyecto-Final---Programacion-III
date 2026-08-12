using PrograIIISolucion.Data.Models;

namespace PrograIIISolucion.Logica
{
    public interface ICumplimientoSystem
    {
        AvanceEstudiante? CalcularAvanceEstudiante(int estudianteId, int cursoId);
        IEnumerable<AvanceEstudiante> CalcularAvanceCurso(int cursoId);
    }

    public class CumplimientoSystem : ICumplimientoSystem
    {
        private readonly IEstudianteSystem  _estudianteSystem;
        private readonly ICursoTareaSystem  _cursoTareaSystem;
        private readonly IEntregaSystem     _entregaSystem;
        private readonly IMatriculaSystem   _matriculaSystem;

        public CumplimientoSystem(
            IEstudianteSystem  estudianteSystem,
            ICursoTareaSystem  cursoTareaSystem,
            IEntregaSystem     entregaSystem,
            IMatriculaSystem   matriculaSystem)
        {
            _estudianteSystem = estudianteSystem;
            _cursoTareaSystem = cursoTareaSystem;
            _entregaSystem    = entregaSystem;
            _matriculaSystem  = matriculaSystem;
        }

        // ─── MÓDULO 2: AVANCE INDIVIDUAL ─────────────────────────────────────────
        public AvanceEstudiante? CalcularAvanceEstudiante(int estudianteId, int cursoId)
        {
            var estudiante = _estudianteSystem.ObtenerPorId(estudianteId);
            var curso      = _cursoTareaSystem.ObtenerCursoPorId(cursoId);
            if (estudiante is null || curso is null) return null;

            var tareasCurso = _cursoTareaSystem.ObtenerTareasPorCurso(cursoId);
            if (!tareasCurso.Any()) return null;

            var entregasEst = _entregaSystem.ObtenerPorEstudiante(estudianteId)
                .Where(e => tareasCurso.Any(t => t.Id == e.TareaId))
                .ToList();

            int    tareasEntregadas = entregasEst.Count(e => e.Estado != EstadoEntrega.Pendiente);
            int tareasAsignadas = tareasCurso.Count;
            int totalProyectadas = curso.TotalTareasProyectadas;

            double porcentajeCumplimiento = tareasAsignadas > 0
                ? (tareasEntregadas / (double)tareasAsignadas) * 100.0
                : -1; // -1 significa N/A por división por cero

            double porcentajeProgreso = totalProyectadas > 0
                ? (tareasEntregadas / (double)totalProyectadas) * 100.0
                : -1;

            double notaPromedio = 0;
            if (entregasEst.Any())
            {
                double sumaNotas = entregasEst.Sum(e => e.PuntajeObtenido);
                notaPromedio     = sumaNotas / tareasCurso.Count;
            }

            return new AvanceEstudiante
            {
                EstudianteId     = estudianteId,
                NombreEstudiante = estudiante.Nombre,
                CursoId          = cursoId,
                NombreCurso      = curso.Nombre,
                TotalTareasProyectadas = totalProyectadas,
                TotalTareasAsignadas = tareasAsignadas,
                TareasEntregadas = tareasEntregadas,
                PorcentajeCumplimiento = porcentajeCumplimiento < 0 ? -1 : Math.Round(porcentajeCumplimiento, 2),
                PorcentajeProgreso     = porcentajeProgreso < 0 ? -1 : Math.Round(porcentajeProgreso, 2),
                NotaPromedio     = Math.Round(notaPromedio, 2),
                DetalleEntregas  = entregasEst.Select(e =>
                {
                    var tarea = tareasCurso.First(t => t.Id == e.TareaId);
                    return new DetalleEntregaResumen
                    {
                        TareaId      = e.TareaId,
                        TituloTarea  = tarea.Titulo,
                        Estado       = e.Estado,
                        Puntaje      = e.PuntajeObtenido,
                        FechaEntrega = e.FechaEntrega
                    };
                }).ToList()
            };
        }

        public IEnumerable<AvanceEstudiante> CalcularAvanceCurso(int cursoId)
        {
            // Solo incluir estudiantes matriculados en este curso
            var estudianteIdsMatriculados = _matriculaSystem.ObtenerEstudianteIdsPorCurso(cursoId);
            var avances = new List<AvanceEstudiante>();
            
            foreach (var estId in estudianteIdsMatriculados)
            {
                var avance = CalcularAvanceEstudiante(estId, cursoId);
                if (avance != null)
                {
                    avances.Add(avance);
                }
            }
            
            return avances.OrderByDescending(a => a.NotaPromedio);
        }
    }

    // ─── DTOs ─────────────────────────────────────────────────────────────────────
    public class DetalleEntregaResumen
    {
        public int          TareaId      { get; set; }
        public string       TituloTarea  { get; set; } = string.Empty;
        public EstadoEntrega Estado      { get; set; }
        public double       Puntaje      { get; set; }
        public DateTime     FechaEntrega { get; set; }
    }

    public class AvanceEstudiante
    {
        public int    EstudianteId     { get; set; }
        public string NombreEstudiante { get; set; } = string.Empty;
        public int    CursoId          { get; set; }
        public string NombreCurso      { get; set; } = string.Empty;
        public int    TotalTareasProyectadas { get; set; }
        public int    TotalTareasAsignadas { get; set; }
        public int    TareasEntregadas { get; set; }
        public double PorcentajeCumplimiento { get; set; }
        public double PorcentajeProgreso     { get; set; }
        public double NotaPromedio     { get; set; }
        public List<DetalleEntregaResumen> DetalleEntregas { get; set; } = new();
    }
}
