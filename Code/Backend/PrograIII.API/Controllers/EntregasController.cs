using Microsoft.AspNetCore.Mvc;
using PrograIIISolucion.Data.Models;
using PrograIIISolucion.Logica;

namespace PrograIII.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class EntregasController : ControllerBase
{
    private readonly IEntregaSystem _entregaSystem;

    public EntregasController(IEntregaSystem entregaSystem)
    {
        _entregaSystem = entregaSystem;
    }

    [HttpGet]
    public IActionResult GetAll() => Ok(_entregaSystem.ObtenerTodas());

    [HttpGet("{id}")]
    public IActionResult GetById(int id)
    {
        var entrega = _entregaSystem.ObtenerPorId(id);
        return entrega is null ? NotFound($"Entrega {id} no encontrada.") : Ok(entrega);
    }

    [HttpGet("estudiante/{estudianteId}")]
    public IActionResult GetByEstudiante(int estudianteId) =>
        Ok(_entregaSystem.ObtenerPorEstudiante(estudianteId));

    [HttpGet("tarea/{tareaId}")]
    public IActionResult GetByTarea(int tareaId) =>
        Ok(_entregaSystem.ObtenerPorTarea(tareaId));

    [HttpGet("{id}/nota")]
    public IActionResult GetNota(int id)
    {
        var resultado = _entregaSystem.CalcularNotaFinal(id);
        return resultado is null
            ? NotFound($"No se encontró la entrega {id}.")
            : Ok(resultado);
    }

    [HttpPost]
    public IActionResult Create([FromBody] CrearEntregaDto dto)
    {
        try
        {
            var nueva = _entregaSystem.CrearEntrega(dto.TareaId, dto.EstudianteId, dto.PuntajeObtenido);
            return Ok(new MensajeRespuesta(0, "Entrega registrada exitosamente."));
        }
        catch (InvalidOperationException ex) 
        { 
            return Ok(new MensajeRespuesta(-1, ex.Message)); 
        }
    }

    [HttpGet("filtrar")]
    public IActionResult Filtrar([FromQuery] int? estudianteId, [FromQuery] int? cursoId, [FromQuery] EstadoEntrega? estado)
    {
        try
        {
            var entregas = _entregaSystem.FiltrarEntregas(estudianteId, cursoId, estado);
            return Ok(entregas);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new MensajeRespuesta(-1, ex.Message));
        }
    }
}

public record CrearEntregaDto(int TareaId, int EstudianteId, double PuntajeObtenido);
