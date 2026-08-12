using Microsoft.AspNetCore.Mvc;
using PrograIIISolucion.Logica;

namespace PrograIII.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CursosController : ControllerBase
{
    private readonly ICursoTareaSystem _cursoTareaSystem;
    private readonly IMatriculaSystem  _matriculaSystem;

    public CursosController(ICursoTareaSystem cursoTareaSystem, IMatriculaSystem matriculaSystem)
    {
        _cursoTareaSystem = cursoTareaSystem;
        _matriculaSystem  = matriculaSystem;
    }

    [HttpGet]
    public IActionResult GetAll() => Ok(_cursoTareaSystem.ObtenerTodosCursos());

    [HttpGet("{id}")]
    public IActionResult GetById(int id)
    {
        var curso = _cursoTareaSystem.ObtenerCursoPorId(id);
        return curso is null ? NotFound($"Curso {id} no encontrado.") : Ok(curso);
    }

    [HttpPost]
    public IActionResult Create([FromBody] CrearCursoDto dto)
    {
        var nuevo = _cursoTareaSystem.CrearCurso(dto.Nombre, dto.Descripcion, dto.CreditosMax, dto.TotalTareasProyectadas);
        
        // Si se enviaron estudiantes para matricular, hacerlo
        if (dto.EstudianteIds != null && dto.EstudianteIds.Count > 0)
        {
            _matriculaSystem.MatricularEstudiantesEnCurso(nuevo.Id, dto.EstudianteIds);
        }
        
        return CreatedAtAction(nameof(GetById), new { id = nuevo.Id }, nuevo);
    }

    [HttpPut("{id}")]
    public IActionResult Update(int id, [FromBody] CrearCursoDto dto)
    {
        bool ok = _cursoTareaSystem.ActualizarCurso(id, dto.Nombre, dto.Descripcion, dto.CreditosMax, dto.TotalTareasProyectadas);
        if (!ok) return NotFound($"Curso {id} no encontrado.");

        if (dto.EstudianteIds != null)
        {
            _matriculaSystem.EliminarMatriculasPorCurso(id);
            _matriculaSystem.MatricularEstudiantesEnCurso(id, dto.EstudianteIds);
        }

        return NoContent();
    }

    [HttpDelete("{id}")]
    public IActionResult Delete(int id)
    {
        bool ok = _cursoTareaSystem.EliminarCurso(id);
        return ok ? NoContent() : NotFound($"Curso {id} no encontrado.");
    }
}

[ApiController]
[Route("api/[controller]")]
public class TareasController : ControllerBase
{
    private readonly ICursoTareaSystem _cursoTareaSystem;

    public TareasController(ICursoTareaSystem cursoTareaSystem)
    {
        _cursoTareaSystem = cursoTareaSystem;
    }

    [HttpGet]
    public IActionResult GetAll() => Ok(_cursoTareaSystem.ObtenerTodasTareas());

    [HttpGet("{id}")]
    public IActionResult GetById(int id)
    {
        var tarea = _cursoTareaSystem.ObtenerTareaPorId(id);
        return tarea is null ? NotFound($"Tarea {id} no encontrada.") : Ok(tarea);
    }

    [HttpGet("curso/{cursoId}")]
    public IActionResult GetByCurso(int cursoId) =>
        Ok(_cursoTareaSystem.ObtenerTareasPorCurso(cursoId));

    [HttpPost]
    public IActionResult Create([FromBody] CrearTareaDto dto)
    {
        try 
        {
            var nueva = _cursoTareaSystem.CrearTarea(dto.CursoId, dto.Titulo, dto.Descripcion,
                                                     dto.FechaLimite, dto.PuntajeMaximo, dto.PorcentajeCurso);
            return CreatedAtAction(nameof(GetById), new { id = nueva.Id }, nueva);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { Message = ex.Message });
        }
    }

    [HttpPut("{id}")]
    public IActionResult Update(int id, [FromBody] ActualizarTareaDto dto)
    {
        bool ok = _cursoTareaSystem.ActualizarTarea(id, dto.Titulo, dto.Descripcion,
                                                    dto.FechaLimite, dto.PuntajeMaximo, dto.PorcentajeCurso);
        return ok ? NoContent() : NotFound($"Tarea {id} no encontrada.");
    }

    [HttpDelete("{id}")]
    public IActionResult Delete(int id)
    {
        bool ok = _cursoTareaSystem.EliminarTarea(id);
        return ok ? NoContent() : NotFound($"Tarea {id} no encontrada.");
    }
}

public record CrearCursoDto(string Nombre, string Descripcion, int CreditosMax, int TotalTareasProyectadas, List<int>? EstudianteIds = null);
public record CrearTareaDto(int CursoId, string Titulo, string Descripcion,
                            DateTime FechaLimite, double PuntajeMaximo, double PorcentajeCurso);
public record ActualizarTareaDto(string Titulo, string Descripcion,
                                 DateTime FechaLimite, double PuntajeMaximo, double PorcentajeCurso);
