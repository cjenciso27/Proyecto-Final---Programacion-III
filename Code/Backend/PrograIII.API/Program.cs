using PrograIIISolucion.Logica;

var builder = WebApplication.CreateBuilder(args);

// ─── SERVICIOS ────────────────────────────────────────────────────────────────
builder.Services.AddSingleton<IMatriculaSystem, MatriculaSystem>();
builder.Services.AddScoped<IEstudianteSystem, EstudianteSystem>();
builder.Services.AddScoped<ICursoTareaSystem, CursoTareaSystem>();
builder.Services.AddScoped<IEntregaSystem, EntregaSystem>();
builder.Services.AddScoped<ICumplimientoSystem, CumplimientoSystem>();

// ─── CORS (para que React pueda consumir la API) ──────────────────────────────
builder.Services.AddCors(options =>
{
    options.AddPolicy("PermitirTodo", builder =>
    {
        builder.AllowAnyOrigin()
               .AllowAnyMethod()
               .AllowAnyHeader();
    });
});

builder.Services.AddControllers()
    .AddJsonOptions(opts =>
    {
        opts.JsonSerializerOptions.Converters.Add(
            new System.Text.Json.Serialization.JsonStringEnumConverter());
    });

// ─── PIPELINE ─────────────────────────────────────────────────────────────────
var app = builder.Build();

app.UseCors("PermitirTodo");
app.UseAuthorization();
app.MapControllers();

app.Run();
