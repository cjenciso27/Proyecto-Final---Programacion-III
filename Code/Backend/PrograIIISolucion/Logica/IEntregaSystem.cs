using PrograIIISolucion.Data.Models;

namespace PrograIIISolucion.Logica
{
    public interface IEntregaSystem
    {
        List<Entrega>   ObtenerTodas();
        Entrega?        ObtenerPorId(int id);
        List<Entrega>   ObtenerPorEstudiante(int estudianteId);
        List<Entrega>   ObtenerPorTarea(int tareaId);
        Entrega         CrearEntrega(int tareaId, int estudianteId, double puntaje);
        NotaResultado?  CalcularNotaFinal(int entregaId);

        IEnumerable<Entrega> FiltrarEntregas(int? estudianteId, int? cursoId, EstadoEntrega? estado);
    }

    public class EntregaSystem : IEntregaSystem
    {
        // ─── CONSTANTES DE PENALIZACIÓN POR RANGO ────────────────────────────────
        public const double PenalizacionRango1 = 5.0;   // 1–3 días de atraso
        public const double PenalizacionRango2 = 7.5;   // 4–6 días de atraso
        public const double PenalizacionRango3 = 10.0;  // 7 o más días de atraso
        public const double PuntajeMinimo      = 0.0;

        private static int _nextEntregaId = 15;
        private static List<Entrega> _entregas = InicializarEntregas();

        private readonly ICursoTareaSystem _cursoTareaSystem;
        private readonly IEstudianteSystem _estudianteSystem;

        public EntregaSystem(ICursoTareaSystem cursoTareaSystem, IEstudianteSystem estudianteSystem)
        {
            _cursoTareaSystem = cursoTareaSystem;
            _estudianteSystem = estudianteSystem;
        }

        // ─── DATOS INICIALES ─────────────────────────────────────────────────────
        private static List<Entrega> InicializarEntregas()
        {
            var hoy      = DateTime.Today;
            var entregas = new List<Entrega>();
            int id       = 1;

            // Charlie – buen rendimiento
            entregas.Add(Crear(id++, 1, 1, hoy.AddDays(-10), 90, EstadoEntrega.Entregada));
            entregas.Add(Crear(id++, 2, 1, hoy.AddDays(-1),  75, EstadoEntrega.Atrasada));

            // Jorge – rendimiento medio
            entregas.Add(Crear(id++, 1, 2, hoy.AddDays(-9), 55, EstadoEntrega.Atrasada));
            entregas.Add(Crear(id++, 2, 2, hoy.AddDays(-4), 68, EstadoEntrega.Atrasada));

            // Jean – bajo rendimiento
            entregas.Add(Crear(id++, 1, 3, hoy.AddDays(-5), 40, EstadoEntrega.Atrasada));

            // Jaime – rendimiento alto
            entregas.Add(Crear(id++, 1, 4, hoy.AddDays(-10), 95, EstadoEntrega.Entregada));
            entregas.Add(Crear(id++, 2, 4, hoy.AddDays(-3),  88, EstadoEntrega.Entregada));

            // Jostyn – rendimiento medio-alto
            entregas.Add(Crear(id++, 1, 5, hoy.AddDays(-10), 78, EstadoEntrega.Entregada));
            entregas.Add(Crear(id++, 2, 5, hoy.AddDays(-2),  72, EstadoEntrega.Atrasada));

            // Jose – bajo rendimiento
            entregas.Add(Crear(id++, 1, 6, hoy.AddDays(-8), 65, EstadoEntrega.Atrasada));

            // Fabian – sin entregas (caso de riesgo)
            return entregas;
        }

        private static Entrega Crear(int id, int tareaId, int estudianteId,
            DateTime fechaEntrega, double puntaje, EstadoEntrega estado) =>
            new Entrega
            {
                Id               = id,
                TareaId          = tareaId,
                EstudianteId     = estudianteId,
                FechaEntrega     = fechaEntrega,
                PuntajeObtenido  = puntaje,
                NotaFinal        = puntaje,
                Estado           = estado
            };

        // ─── OPERACIONES CRUD ────────────────────────────────────────────────────

        public List<Entrega> ObtenerTodas() => _entregas;

        public Entrega? ObtenerPorId(int id) =>
            _entregas.FirstOrDefault(e => e.Id == id);

        public List<Entrega> ObtenerPorEstudiante(int estudianteId) =>
            _entregas.Where(e => e.EstudianteId == estudianteId).ToList();

        public List<Entrega> ObtenerPorTarea(int tareaId) =>
            _entregas.Where(e => e.TareaId == tareaId).ToList();

        public Entrega CrearEntrega(int tareaId, int estudianteId, double puntaje)
        {
            var tarea = _cursoTareaSystem.ObtenerTareaPorId(tareaId)
                ?? throw new InvalidOperationException($"Tarea {tareaId} no existe.");

            bool yaExiste = _entregas.Any(e => e.TareaId == tareaId && e.EstudianteId == estudianteId);
            if (yaExiste)
                throw new InvalidOperationException("El estudiante ya tiene una entrega registrada para esta tarea.");

            var ahora      = DateTime.Now;
            var diasAtraso = CalcularDiasAtraso(tarea.FechaLimite, ahora);
            var estado     = diasAtraso > 0 ? EstadoEntrega.Atrasada : EstadoEntrega.Entregada;
            var puntosPen  = CalcularPuntosPenalizacion(diasAtraso);
            var notaFinal  = Math.Max(PuntajeMinimo, puntaje - puntosPen);

            var nueva = new Entrega
            {
                Id              = _nextEntregaId++,
                TareaId         = tareaId,
                EstudianteId    = estudianteId,
                FechaEntrega    = ahora,
                PuntajeObtenido = puntaje,
                NotaFinal       = notaFinal,
                Estado          = estado
            };

            _entregas.Add(nueva);
            return nueva;
        }

        // ─── MÓDULO 1: CÁLCULO DE NOTA CON PENALIZACIÓN ──────────────────────────

        public int CalcularDiasAtraso(DateTime fechaLimite, DateTime fechaEntrega)
        {
            int dias = (int)(fechaEntrega.Date - fechaLimite.Date).TotalDays;
            return dias > 0 ? dias : 0;
        }

        public double CalcularPuntosPenalizacion(int diasAtraso) =>
            diasAtraso switch
            {
                0    => 0.0,
                <= 3 => PenalizacionRango1,
                <= 6 => PenalizacionRango2,
                _    => PenalizacionRango3
            };

        public NotaResultado? CalcularNotaFinal(int entregaId)
        {
            var entrega = _entregas.FirstOrDefault(e => e.Id == entregaId);
            if (entrega is null) return null;

            var tarea = _cursoTareaSystem.ObtenerTareaPorId(entrega.TareaId);
            if (tarea is null) return null;

            int    diasAtraso         = CalcularDiasAtraso(tarea.FechaLimite, entrega.FechaEntrega);
            double puntosPenalizacion = CalcularPuntosPenalizacion(diasAtraso);

            return new NotaResultado
            {
                EntregaId           = entregaId,
                EstudianteId        = entrega.EstudianteId,
                TareaId             = entrega.TareaId,
                TituloTarea         = tarea.Titulo,
                NotaOriginal        = entrega.PuntajeObtenido,
                DiasAtraso          = diasAtraso,
                PuntosPenalizacion  = puntosPenalizacion,
                NotaFinal           = Math.Round(entrega.NotaFinal, 2),
                FueEntregadoATiempo = diasAtraso == 0,
                Estado              = entrega.Estado
            };
        }

        public IEnumerable<Entrega> FiltrarEntregas(int? estudianteId, int? cursoId, EstadoEntrega? estado)
        {
            var query = _entregas.AsEnumerable();

            // Filtrar entregas del estudiante
            if (estudianteId.HasValue && estudianteId.Value > 0)
            {
                query = query.Where(e => e.EstudianteId == estudianteId.Value);
            }
            else
            {
                // Solo incluir estudiantes que sigan existiendo (activos)
                var estudiantesActivos = _estudianteSystem.ObtenerTodos().Select(est => est.Id).ToList();
                query = query.Where(e => estudiantesActivos.Contains(e.EstudianteId));
            }

            // Cruzar con las tareas del curso
            var todasLasTareas = _cursoTareaSystem.ObtenerTodasTareas();
            var tareasAFiltrar = todasLasTareas.ToList();

            if (cursoId.HasValue && cursoId.Value > 0)
            {
                tareasAFiltrar = _cursoTareaSystem.ObtenerTareasPorCurso(cursoId.Value).ToList();
                var idsTareas = tareasAFiltrar.Select(t => t.Id).ToList();
                query = query.Where(e => idsTareas.Contains(e.TareaId));
            }

            if (estado.HasValue)
            {
                query = query.Where(e => e.Estado == estado.Value);
            }

            // Procesamiento: Recalcular la nota final dinámicamente con las reglas de penalización actuales
            // para asegurar que los datos estén actualizados al consultarlos.
            var listaResultante = query.ToList();
            foreach (var entrega in listaResultante)
            {
                var tarea = tareasAFiltrar.FirstOrDefault(t => t.Id == entrega.TareaId);
                if (tarea != null)
                {
                    int diasAtraso = CalcularDiasAtraso(tarea.FechaLimite, entrega.FechaEntrega);
                    double penalizacion = CalcularPuntosPenalizacion(diasAtraso);
                    
                    entrega.NotaFinal = Math.Max(0, entrega.PuntajeObtenido - penalizacion);
                }
            }

            // Ordenar por fecha de entrega descendente (más nueva a más vieja)
            return listaResultante.OrderByDescending(e => e.FechaEntrega);
        }
    }

    // ─── DTO RESULTADO DE NOTA ────────────────────────────────────────────────────
    public class NotaResultado
    {
        public int          EntregaId           { get; set; }
        public int          EstudianteId        { get; set; }
        public int          TareaId             { get; set; }
        public string       TituloTarea         { get; set; } = string.Empty;
        public double       NotaOriginal        { get; set; }
        public int          DiasAtraso          { get; set; }
        public double       PuntosPenalizacion  { get; set; }
        public double       NotaFinal           { get; set; }
        public bool         FueEntregadoATiempo { get; set; }
        public EstadoEntrega Estado             { get; set; }
    }
}
