using PrograIIISolucion.Data.Models;

namespace PrograIIISolucion.Logica
{
    public interface IEstudianteSystem
    {
        List<Estudiante> ObtenerTodos();
        Estudiante? ObtenerPorId(int id);
        Estudiante Crear(string nombre, string email, string carrera, List<int> cursoIds);
        bool Actualizar(int id, string nombre, string email, string carrera, List<int> cursoIds);
        bool Eliminar(int id);
    }

    public class EstudianteSystem : IEstudianteSystem
    {
        private static int _nextId = 8;
        private readonly IMatriculaSystem _matriculaSystem;

        public EstudianteSystem(IMatriculaSystem matriculaSystem)
        {
            _matriculaSystem = matriculaSystem;
        }
        
        private static List<Estudiante> _estudiantes = new List<Estudiante>
        {
            new Estudiante { Id = 1, Nombre = "Charlie Ramírez", Email = "charlie@uia.ac.cr", Carrera = "Ing. Software" },
            new Estudiante { Id = 2, Nombre = "Jorge Méndez",    Email = "jorge@uia.ac.cr",   Carrera = "Ing. Software" },
            new Estudiante { Id = 3, Nombre = "Jean Castro",     Email = "jean@uia.ac.cr",    Carrera = "Ing. Software" },
            new Estudiante { Id = 4, Nombre = "Jaime Solano",   Email = "jaime@uia.ac.cr",   Carrera = "Ing. Software" },
            new Estudiante { Id = 5, Nombre = "Jostyn Vargas",  Email = "jostyn@uia.ac.cr",  Carrera = "Ing. Software" },
            new Estudiante { Id = 6, Nombre = "Jose Pérez",     Email = "jose@uia.ac.cr",    Carrera = "Ing. Software" },
            new Estudiante { Id = 7, Nombre = "Fabian Mora",    Email = "fabian@uia.ac.cr",  Carrera = "Ing. Software" },
        };

        public List<Estudiante> ObtenerTodos() => _estudiantes;

        public Estudiante? ObtenerPorId(int id) =>
            _estudiantes.FirstOrDefault(e => e.Id == id);

        public Estudiante Crear(string nombre, string email, string carrera, List<int> cursoIds)
        {
            if (_estudiantes.Any(e => e.Email.Equals(email, StringComparison.OrdinalIgnoreCase)))
                throw new InvalidOperationException("Ya existe un estudiante con ese email.");

            if (cursoIds == null || cursoIds.Count == 0)
                throw new InvalidOperationException("Debe seleccionar al menos un curso para matricular al estudiante.");

            var nuevo = new Estudiante
            {
                Id      = _nextId++,
                Nombre  = nombre,
                Email   = email,
                Carrera = carrera
            };
            _estudiantes.Add(nuevo);

            // Matricular en los cursos seleccionados
            _matriculaSystem.MatricularEstudianteEnCursos(nuevo.Id, cursoIds);

            return nuevo;
        }

        public bool Actualizar(int id, string nombre, string email, string carrera, List<int> cursoIds)
        {
            var est = _estudiantes.FirstOrDefault(e => e.Id == id);
            if (est is null) return false;

            if (cursoIds == null || cursoIds.Count == 0)
                throw new InvalidOperationException("Debe seleccionar al menos un curso para matricular al estudiante.");

            est.Nombre  = nombre;
            est.Email   = email;
            est.Carrera = carrera;

            _matriculaSystem.EliminarMatriculasPorEstudiante(id);
            _matriculaSystem.MatricularEstudianteEnCursos(id, cursoIds);

            return true;
        }

        public bool Eliminar(int id)
        {
            var est = _estudiantes.FirstOrDefault(e => e.Id == id);
            if (est is null) return false;
            _estudiantes.Remove(est);
            // Limpiar matrículas del estudiante eliminado
            _matriculaSystem.EliminarMatriculasPorEstudiante(id);
            return true;
        }
    }
}
