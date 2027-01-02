// Global using ifadelerini ekleyerek .NET 6 top-level statements özelliğini kullanıyoruz
global using Microsoft.AspNetCore.Builder;
global using Microsoft.AspNetCore.Hosting;
global using Microsoft.Extensions.Hosting;
global using Microsoft.Extensions.DependencyInjection;
global using Microsoft.AspNetCore.Authentication.JwtBearer;
global using Microsoft.EntityFrameworkCore;
global using Microsoft.IdentityModel.Tokens;
global using Microsoft.OpenApi;
global using AutoMapper;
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
using System.Threading.RateLimiting;

// Form alanlarındaki ondalık sayılar (ör. enlem 41.015) sunucunun dilinden bağımsız okunsun
System.Globalization.CultureInfo.DefaultThreadCurrentCulture = System.Globalization.CultureInfo.InvariantCulture;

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
var corsOrigins = builder.Configuration.GetSection("Cors:Origins").GetChildren()
    .Select(section => section.Value)
    .Where(value => !string.IsNullOrWhiteSpace(value))
    .Cast<string>()
    .ToArray();
if (corsOrigins.Length == 0)
{
    corsOrigins = new[] { "http://localhost:3000", "https://localhost:3000" };
}

builder.Services.AddCors(options =>
{
    options.AddPolicy("CorsPolicy",
        policy => policy
            .WithOrigins(corsOrigins)
            .AllowAnyMethod()
            .AllowAnyHeader()
            .AllowCredentials()
            .WithExposedHeaders("Content-Disposition", "X-Pagination"));
});

// AutoMapper 15+ kayıt imzası Action parametresi ister. Anahtar yoksa özellikler
// kapanmaz; lisans yalnızca log uyarısı üretir. Anahtar appsettings, user-secrets
// veya AUTOMAPPER_LICENSE_KEY ortam değişkeninden okunabilir.
var autoMapperLicenseKey = builder.Configuration["AutoMapper:LicenseKey"];
builder.Services.AddAutoMapper(cfg =>
{
    if (!string.IsNullOrWhiteSpace(autoMapperLicenseKey))
    {
        cfg.LicenseKey = autoMapperLicenseKey;
    }
}, typeof(Program));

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
            // Hesap silindiyse ya da şifre değiştiyse eldeki token süresi dolmamış olsa bile geçersizdir
            OnTokenValidated = async context =>
            {
                var db = context.HttpContext.RequestServices.GetRequiredService<ApplicationDbContext>();
                // Şifre değişince sürüm artar. Bu alan eklenmeden önce verilmiş token'larda sürüm 0 sayılır.
                int.TryParse(context.Principal?.FindFirst("SessionVersion")?.Value, out var sessionVersion);
                var active = int.TryParse(context.Principal?.FindFirst("UserId")?.Value, out var userId)
                    && await db.Users.AnyAsync(u => u.UserId == userId && u.SessionVersion == sessionVersion && !u.Email.EndsWith(reLeaf.Models.User.DeletedEmailSuffix));
                if (!active)
                {
                    context.Fail("Hesap bulunamadı ya da oturum kapatıldı.");
                }
            },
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

// Şifre deneme saldırılarına karşı: giriş ve kayıt, IP başına dakikada 10 istekle sınırlı.
// Yayında ters vekil (proxy) arkasında çalışacaksa gerçek IP için ForwardedHeaders ayarlanmalı.
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.OnRejected = async (context, cancellationToken) =>
    {
        context.HttpContext.Response.Headers.RetryAfter = "60";
        await context.HttpContext.Response.WriteAsJsonAsync(
            new { message = "Çok fazla deneme yaptınız. Lütfen bir dakika sonra tekrar deneyin." }, cancellationToken);
    };
    options.AddPolicy("auth", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "bilinmiyor",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1) }));
});

// Entity Framework DbContext'i SQL Server bağlantısı ile ekleyin
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetSection("ConnectionStrings")["DefaultConnection"]));

// Dependency Injection ile servis bağımlılıklarını kaydedin
builder.Services.AddScoped<IUserService, UserService>();         // Kullanıcı servisi
builder.Services.AddScoped<IMediaService, MediaService>();       // Medya servisi
builder.Services.AddScoped<IEventService, EventService>();       // Etkinlik servisi
builder.Services.AddScoped<IAuthService, AuthService>();         // Kimlik doğrulama servisi
builder.Services.AddMemoryCache();
builder.Services.AddSingleton<EmailCodes>();                     // E-postadaki 6 haneli kodlar
builder.Services.AddSingleton<EmailSender>();                    // E-posta gönderimi (SMTP)
builder.Services.AddScoped<AccountService>();                    // E-posta doğrulama ve şifre sıfırlama
builder.Services.AddScoped<OrganizationReviewService>();         // Kuruluş onay süreci
builder.Services.AddScoped<IObservationService, ObservationService>();
builder.Services.AddScoped<IWasteAnalysisClient, PendingWasteAnalysisClient>();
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
            .Where(e => e.Value != null && e.Value.Errors.Count > 0)
            .Select(e => new 
            {
                Field = e.Key,
                Errors = e.Value!.Errors.Select(er => er.ErrorMessage).ToArray()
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

    c.AddSecurityRequirement(document => new OpenApiSecurityRequirement
    {
        [new OpenApiSecuritySchemeReference("Bearer", document)] = []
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
                
                var body = new 
                {
                    StatusCode = context.Response.StatusCode,
                    Message = "Dahili sunucu hatası. Lütfen daha sonra tekrar deneyin."
                }.ToString();
                await context.Response.WriteAsync(body ?? string.Empty);
            }
        });
    });
}

// Güvenlik başlıkları: içerik türü tahminini ve sayfanın başka sitelere gömülmesini engeller
app.Use(async (context, next) =>
{
    context.Response.Headers.XContentTypeOptions = "nosniff";
    context.Response.Headers.XFrameOptions = "DENY";
    context.Response.Headers["Referrer-Policy"] = "no-referrer";
    await next();
});

app.Use(async (context, next) =>
{
    await next();

    if (context.Response.StatusCode < StatusCodes.Status400BadRequest)
    {
        return;
    }

    var path = context.Request.Path.Value ?? string.Empty;
    if (path.Equals("/json/version", StringComparison.OrdinalIgnoreCase)
        || path.Equals("/favicon.ico", StringComparison.OrdinalIgnoreCase))
    {
        return;
    }

    var logger = context.RequestServices.GetRequiredService<ILogger<Program>>();
    logger.LogWarning(
        "{Method} {Path}{QueryString} -> {StatusCode}",
        context.Request.Method,
        context.Request.Path,
        context.Request.QueryString,
        context.Response.StatusCode);
});

// HTTPS yönlendirmesini geliştirme ortamında devre dışı bırak
// app.UseHttpsRedirection();

// Middleware pipeline'ını yapılandır
app.UseRouting();

// CORS politikalarını uygula - önemli: UseRouting sonrası, UseAuthentication öncesi
app.UseCors("CorsPolicy");

app.UseRateLimiter();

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

app.MapGet("/", () => Results.Ok(new
{
    name = "ReLeaf API",
    status = "çalışıyor",
    swagger = "/swagger"
}));

app.Lifetime.ApplicationStarted.Register(() =>
{
    var logger = app.Services.GetRequiredService<ILogger<Program>>();
    var address = app.Urls.FirstOrDefault() ?? "http://localhost:5000";
    logger.LogInformation(
        "ReLeaf API hazır. Adres: {Address} | Swagger: {Swagger}",
        address,
        $"{address.TrimEnd('/')}/swagger");
});

// Uygulamayı çalıştır
app.Run(); 