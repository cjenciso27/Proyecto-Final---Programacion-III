using PrograIIISolucion.Data.Models;

namespace PrograIIISolucion.Logica
{
    public interface IMatriculaSystem
    {
        List<Matricula> ObtenerTodas();
        List<int> ObtenerCursoIdsPorEstudiante(int estudianteId);
        List<int> ObtenerEstudianteIdsPorCurso(int cursoId);
        void MatricularEstudianteEnCursos(int estudianteId, List<int> cursoIds);
        void MatricularEstudiantesEnCurso(int cursoId, List<int> estudianteIds);
        void EliminarMatriculasPorEstudiante(int estudianteId);
        void EliminarMatriculasPorCurso(int cursoId);
    }

    public class MatriculaSystem : IMatriculaSystem
    {
        private static int _nextId = 22;

        // Datos iniciales: todos los 7 estudiantes matriculados en los 3 cursos
        private static List<Matricula> _matriculas = InicializarMatriculas();

        private static List<Matricula> InicializarMatriculas()
        {
            var lista = new List<Matricula>();
            int id = 1;
            // Estudiantes 1-7, Cursos 1-3
            for (int est = 1; est <= 7; est++)
            {
                for (int curso = 1; curso <= 3; curso++)
                {
                    lista.Add(new Matricula
                    {
                        Id = id++,
                        EstudianteId = est,
                        CursoId = curso,
                        FechaMatricula = DateTime.Today.AddDays(-30)
                    });
                }
            }
            return lista;
        }

        public List<Matricula> ObtenerTodas() => _matriculas;

        public List<int> ObtenerCursoIdsPorEstudiante(int estudianteId) =>
            _matriculas
                .Where(m => m.EstudianteId == estudianteId)
                .Select(m => m.CursoId)
                .ToList();

        public List<int> ObtenerEstudianteIdsPorCurso(int cursoId) =>
            _matriculas
                .Where(m => m.CursoId == cursoId)
                .Select(m => m.EstudianteId)
                .ToList();

        public void MatricularEstudianteEnCursos(int estudianteId, List<int> cursoIds)
        {
            foreach (var cursoId in cursoIds)
            {
                bool yaExiste = _matriculas.Any(m => m.EstudianteId == estudianteId && m.CursoId == cursoId);
                if (!yaExiste)
                {
                    _matriculas.Add(new Matricula
                    {
                        Id = _nextId++,
                        EstudianteId = estudianteId,
                        CursoId = cursoId,
                        FechaMatricula = DateTime.Now
                    });
                }
            }
        }

        public void MatricularEstudiantesEnCurso(int cursoId, List<int> estudianteIds)
        {
            foreach (var estudianteId in estudianteIds)
            {
                bool yaExiste = _matriculas.Any(m => m.EstudianteId == estudianteId && m.CursoId == cursoId);
                if (!yaExiste)
                {
                    _matriculas.Add(new Matricula
                    {
                        Id = _nextId++,
                        EstudianteId = estudianteId,
                        CursoId = cursoId,
                        FechaMatricula = DateTime.Now
                    });
                }
            }
        }

        public void EliminarMatriculasPorEstudiante(int estudianteId) =>
            _matriculas.RemoveAll(m => m.EstudianteId == estudianteId);

        public void EliminarMatriculasPorCurso(int cursoId) =>
            _matriculas.RemoveAll(m => m.CursoId == cursoId);
    }
}
