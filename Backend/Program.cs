// Global using ifadelerini ekleyerek .NET 6 top-level statements özelliğini kullanıyoruz
global using Microsoft.AspNetCore.Builder;
global using Microsoft.AspNetCore.Hosting;
global using Microsoft.Extensions.Hosting;
global using Microsoft.Extensions.DependencyInjection;
global using Microsoft.AspNetCore.Authentication.JwtBearer;
global using Microsoft.EntityFrameworkCore;
global using Microsoft.IdentityModel.Tokens;
global using Microsoft.OpenApi.Models;
global using reLeaf.Data;
global using reLeaf.Services;
global using System.Text;
global using System;
global using Microsoft.Extensions.Logging;
global using System.Net;
global using Microsoft.AspNetCore.Diagnostics;
global using Microsoft.AspNetCore.Http;
global using System.Linq;
global using System.Threading.Tasks;
global using System.IO;
global using Microsoft.AspNetCore.Mvc;

var builder = WebApplication.CreateBuilder(args);

// Serilog dosya loglama için NuGet paketi yüklenmelidir
// builder.Logging.AddFile("Logs/reLeaf-{Date}.log");

// .NET kütüphanesi ile basit dosya loglama ekleyelim
var loggerFactory = LoggerFactory.Create(builder =>
{
    builder.AddConsole();
    builder.AddDebug();
    
    // Log dosyalarının tutulacağı dizini oluştur
    Directory.CreateDirectory("Logs");
});

// Logging yapılandırması
builder.Logging.ClearProviders();
builder.Logging.AddConsole();
builder.Logging.AddDebug();

// CORS politikası ekleme - Frontend ile iletişim için
builder.Services.AddCors(options =>
{
    options.AddPolicy("CorsPolicy",
        builder => builder
            .WithOrigins("http://localhost:3000", "https://localhost:3000")  // React uygulamasının çalıştığı adresler
            .AllowAnyMethod()
            .AllowAnyHeader()
            .AllowCredentials()
            .WithExposedHeaders("Content-Disposition", "X-Pagination"));
});

// AutoMapper yapılandırması
builder.Services.AddAutoMapper(typeof(Program));

// JWT Secret Key kontrolü - gizli anahtar yapılandırmadan okunur (appsettings.Development.json,
// ortam değişkeni veya user-secrets). Kaynak koda gömülmez.
var jwtSecret = builder.Configuration["Jwt:Secret"];
if (string.IsNullOrEmpty(jwtSecret))
{
    throw new InvalidOperationException(
        "Jwt:Secret yapılandırılmamış. Lütfen appsettings.Development.json, ortam değişkeni " +
        "veya user-secrets üzerinden en az 32 karakterlik bir gizli anahtar tanımlayın.");
}

// JWT Kimlik Doğrulama Yapılandırması
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"] ?? "reLeafAPI",
            ValidAudience = builder.Configuration["Jwt:Audience"] ?? "reLeafApp",
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret)),
            ClockSkew = TimeSpan.Zero
        };
        
        // JWT token doğrulama hataları için olay işleyici ekle
        options.Events = new JwtBearerEvents
        {
            OnAuthenticationFailed = context =>
            {
                var logger = context.HttpContext.RequestServices.GetRequiredService<ILogger<Program>>();
                logger.LogError("JWT kimlik doğrulama hatası: {Message}", context.Exception.Message);
                return Task.CompletedTask;
            },
            OnChallenge = context =>
            {
                var logger = context.HttpContext.RequestServices.GetRequiredService<ILogger<Program>>();
                logger.LogWarning("JWT yetkilendirme isteği: {Path}", context.Request.Path);
                return Task.CompletedTask;
            }
        };
    });

// Entity Framework DbContext'i SQL Server bağlantısı ile ekleyin
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetSection("ConnectionStrings")["DefaultConnection"])
           .EnableSensitiveDataLogging(builder.Environment.IsDevelopment()) // Geliştirme ortamında EF sorgu günlüğü
           .LogTo(Console.WriteLine, LogLevel.Information)); // EF sorgu günlüğü

// Dependency Injection ile servis bağımlılıklarını kaydedin
builder.Services.AddScoped<IUserService, UserService>();         // Kullanıcı servisi
builder.Services.AddScoped<IMediaService, MediaService>();       // Medya servisi
builder.Services.AddScoped<IEventService, EventService>();       // Etkinlik servisi
builder.Services.AddScoped<IAuthService, AuthService>();         // Kimlik doğrulama servisi
// builder.Services.AddScoped<IBadgeService, BadgeService>();    // Badge servisi - henüz uygulanmadı

// Controller'ları ve JSON serializasyon ayarlarını ekleyin
builder.Services.AddControllers()
    // İlişkilerde sonsuz döngüyü önlemek için referans döngülerini görmezden gel
    .AddNewtonsoftJson(options =>
        options.SerializerSettings.ReferenceLoopHandling = Newtonsoft.Json.ReferenceLoopHandling.Ignore
    );

// API davranışını yapılandır - modeldeki hataları otomatik döndür
builder.Services.Configure<ApiBehaviorOptions>(options =>
{
    options.InvalidModelStateResponseFactory = actionContext =>
    {
        var errors = actionContext.ModelState
            .Where(e => e.Value.Errors.Count > 0)
            .Select(e => new 
            {
                Field = e.Key,
                Errors = e.Value.Errors.Select(er => er.ErrorMessage).ToArray()
            })
            .ToArray();

        var logger = actionContext.HttpContext.RequestServices.GetRequiredService<ILogger<Program>>();
        logger.LogWarning("Model doğrulama hataları: {@Errors}", errors);

        return new BadRequestObjectResult(new 
        {
            StatusCode = 400,
            Message = "Doğrulama hataları oluştu",
            Errors = errors
        });
    };
});

// Swagger/OpenAPI yapılandırması
builder.Services.AddEndpointsApiExplorer(); // .NET 6'da API explorer ekleyin
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { 
        Title = "reLeaf API", 
        Version = "v1",
        Description = "reLeaf uygulaması için API" 
    });

    // JWT kimlik doğrulama yapılandırması için Swagger UI'da Authorization butonu ekle
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "JWT Yetkilendirme başlığı. Örnek: \"Authorization: Bearer {token}\"",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer"
    });

    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });
});

// Uygulamayı oluştur
var app = builder.Build();

// Geliştirme ortamı yapılandırması
if (app.Environment.IsDevelopment())
{
    app.UseDeveloperExceptionPage();
    app.UseSwagger();
    app.UseSwaggerUI(c => c.SwaggerEndpoint("/swagger/v1/swagger.json", "reLeaf API v1"));
}
else
{
    // Üretim ortamı için global hata işleme
    app.UseExceptionHandler(appBuilder =>
    {
        appBuilder.Run(async context =>
        {
            context.Response.StatusCode = (int)HttpStatusCode.InternalServerError;
            context.Response.ContentType = "application/json";
            
            var contextFeature = context.Features.Get<IExceptionHandlerFeature>();
            if (contextFeature != null)
            {
                var logger = context.RequestServices.GetRequiredService<ILogger<Program>>();
                logger.LogError(contextFeature.Error, "Sunucu hatası oluştu");
                
                await context.Response.WriteAsync(new 
                {
                    StatusCode = context.Response.StatusCode,
                    Message = "Dahili sunucu hatası. Lütfen daha sonra tekrar deneyin."
                }.ToString());
            }
        });
    });
}

// İstek yanıt günlüğü ekle
app.Use(async (context, next) =>
{
    var logger = context.RequestServices.GetRequiredService<ILogger<Program>>();
    var requestMethod = context.Request.Method;
    var requestPath = context.Request.Path;
    var requestQuery = context.Request.QueryString;
    
    logger.LogInformation("API İsteği: {Method} {Path}{QueryString}", requestMethod, requestPath, requestQuery);
    
    var originalBodyStream = context.Response.Body;
    using var responseBody = new MemoryStream();
    context.Response.Body = responseBody;
    
    await next();
    
    responseBody.Seek(0, SeekOrigin.Begin);
    var responseText = await new StreamReader(responseBody).ReadToEndAsync();
    responseBody.Seek(0, SeekOrigin.Begin);
    
    logger.LogInformation("API Yanıtı: {StatusCode} - {Method} {Path}", context.Response.StatusCode, requestMethod, requestPath);
    
    await responseBody.CopyToAsync(originalBodyStream);
});

// HTTPS yönlendirmesini geliştirme ortamında devre dışı bırak
// app.UseHttpsRedirection();

// Middleware pipeline'ını yapılandır
app.UseRouting();

// CORS politikalarını uygula - önemli: UseRouting sonrası, UseAuthentication öncesi
app.UseCors("CorsPolicy");

// Static dosyalar için wwwroot dizinini yapılandır (medya yüklemeleri için)
app.UseStaticFiles(new StaticFileOptions
{
    OnPrepareResponse = ctx =>
    {
        // CORS sorunlarını önlemek için her türlü dosyaya CORS header'ları ekle
        ctx.Context.Response.Headers.Append("Access-Control-Allow-Origin", "*");
        ctx.Context.Response.Headers.Append("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
        ctx.Context.Response.Headers.Append("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept, Authorization");
        
        // Önbellek kontrolü
        ctx.Context.Response.Headers.Append("Cache-Control", "public, max-age=3600");
    }
});

// Kimlik doğrulama ve yetkilendirme middleware'lerini ekle
app.UseAuthentication();
app.UseAuthorization();

// Controller endpoint'lerini yapılandır
app.MapControllers();

// Uygulamayı çalıştır
app.Run(); 