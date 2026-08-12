using Microsoft.AspNetCore.Mvc;
using PrograIIISolucion.Logica;

namespace PrograIII.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class MatriculaController : ControllerBase
{
    private readonly IMatriculaSystem _matriculaSystem;

    public MatriculaController(IMatriculaSystem matriculaSystem)
    {
        _matriculaSystem = matriculaSystem;
    }

    [HttpGet("estudiante/{estudianteId}")]
    public IActionResult GetCursosPorEstudiante(int estudianteId) =>
        Ok(_matriculaSystem.ObtenerCursoIdsPorEstudiante(estudianteId));

    [HttpGet("curso/{cursoId}")]
    public IActionResult GetEstudiantesPorCurso(int cursoId) =>
        Ok(_matriculaSystem.ObtenerEstudianteIdsPorCurso(cursoId));
}
