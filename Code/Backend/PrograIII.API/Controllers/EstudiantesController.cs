using Microsoft.AspNetCore.Mvc;
using PrograIIISolucion.Logica;

namespace PrograIII.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class EstudiantesController : ControllerBase
{
    private readonly IEstudianteSystem _estudianteSystem;

    public EstudiantesController(IEstudianteSystem estudianteSystem)
    {
        _estudianteSystem = estudianteSystem;
    }

    [HttpGet]
    public IActionResult GetAll() => Ok(_estudianteSystem.ObtenerTodos());

    [HttpGet("{id}")]
    public IActionResult GetById(int id)
    {
        var est = _estudianteSystem.ObtenerPorId(id);
        return est is null ? NotFound($"Estudiante {id} no encontrado.") : Ok(est);
    }

    [HttpPost]
    public IActionResult Create([FromBody] CrearEstudianteDto dto)
    {
        try
        {
            var nuevo = _estudianteSystem.Crear(dto.Nombre, dto.Email, dto.Carrera, dto.CursoIds);
            return CreatedAtAction(nameof(GetById), new { id = nuevo.Id }, nuevo);
        }
        catch (InvalidOperationException ex) { return Conflict(ex.Message); }
    }

    [HttpPut("{id}")]
    public IActionResult Update(int id, [FromBody] ActualizarEstudianteDto dto)
    {
        try
        {
            bool ok = _estudianteSystem.Actualizar(id, dto.Nombre, dto.Email, dto.Carrera, dto.CursoIds);
            return ok ? NoContent() : NotFound($"Estudiante {id} no encontrado.");
        }
        catch (InvalidOperationException ex) { return Conflict(ex.Message); }
    }

    [HttpDelete("{id}")]
    public IActionResult Delete(int id)
    {
        bool ok = _estudianteSystem.Eliminar(id);
        return ok ? NoContent() : NotFound($"Estudiante {id} no encontrado.");
    }
}

public record CrearEstudianteDto(string Nombre, string Email, string Carrera, List<int> CursoIds);
public record ActualizarEstudianteDto(string Nombre, string Email, string Carrera, List<int> CursoIds);
