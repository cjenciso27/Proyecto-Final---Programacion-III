namespace PrograIIISolucion.Data.Models;

public class Entrega
{
    public int    Id              { get; set; }
    public int    TareaId         { get; set; }
    public int    EstudianteId    { get; set; }
    public DateTime FechaEntrega  { get; set; }
    public double PuntajeObtenido { get; set; }
    public double NotaFinal       { get; set; }
    public EstadoEntrega Estado   { get; set; } = EstadoEntrega.Entregada;
}
