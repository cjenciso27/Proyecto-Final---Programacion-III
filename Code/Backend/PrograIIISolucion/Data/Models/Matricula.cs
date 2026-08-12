namespace PrograIIISolucion.Data.Models;

public class Matricula
{
    public int      Id             { get; set; }
    public int      EstudianteId   { get; set; }
    public int      CursoId        { get; set; }
    public DateTime FechaMatricula { get; set; } = DateTime.Now;
}
