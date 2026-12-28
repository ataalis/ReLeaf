using System;
using System.Net;
using System.Net.Mail;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace reLeaf.Services
{
    /// <summary>
    /// Tek düğmeli bilgilendirme e-postalarını standart SMTP ile gönderir. Servis (Gmail, Brevo...)
    /// yalnızca "Email" ayarlarıyla değişir. Email:Password boşsa geliştirme ortamında
    /// e-posta yerine bağlantı konsola yazılır.
    /// </summary>
    public class EmailSender
    {
        private static readonly TimeSpan SendTimeout = TimeSpan.FromSeconds(30);

        private readonly IConfiguration _configuration;
        private readonly IHostEnvironment _environment;
        private readonly ILogger<EmailSender> _logger;

        public EmailSender(IConfiguration configuration, IHostEnvironment environment, ILogger<EmailSender> logger)
        {
            _configuration = configuration;
            _environment = environment;
            _logger = logger;
        }

        /// <summary>E-postalardaki bağlantılar için web sitesindeki tam adres (App:WebUrl ayarı)</summary>
        public string WebUrl(string path) =>
            $"{(_configuration["App:WebUrl"] ?? "http://localhost:3000").TrimEnd('/')}/{path}";

        /// <summary>
        /// E-postayı arka planda gönderir. İsteği bekletmez; böylece yanıt süresinden bir
        /// adresin kayıtlı olup olmadığı da anlaşılamaz. Hatalar loglanır.
        /// </summary>
        public void Queue(string to, string subject, string text, string buttonLabel, string url)
        {
            var username = _configuration["Email:Username"];
            // Google uygulama şifresini boşluklu gösterir; öyle yapıştırılırsa da çalışsın
            var password = _configuration["Email:Password"]?.Replace(" ", "");
            if (string.IsNullOrEmpty(username) || string.IsNullOrEmpty(password))
            {
                if (_environment.IsDevelopment())
                {
                    _logger.LogWarning("E-posta ayarı yok, gönderilmedi. Alıcı: {To} | {Subject}\n{Url}", to, subject, url);
                }
                else
                {
                    // Bağlantı hesaba erişim verdiği için yayında loglara yazılmaz
                    _logger.LogError("E-posta gönderilemedi: Email:Username ve Email:Password ayarlanmamış.");
                }
                return;
            }

            _ = Task.Run(async () =>
            {
                try
                {
                    using var client = new SmtpClient(_configuration["Email:Host"], _configuration.GetValue("Email:Port", 587))
                    {
                        EnableSsl = true,
                        Credentials = new NetworkCredential(username, password),
                    };
                    var from = _configuration["Email:From"];
                    using var message = new MailMessage
                    {
                        From = new MailAddress(string.IsNullOrEmpty(from) ? username : from, "ReLeaf", Encoding.UTF8),
                        Subject = subject,
                        SubjectEncoding = Encoding.UTF8,
                        Body = BuildHtml(text, buttonLabel, url),
                        BodyEncoding = Encoding.UTF8,
                        IsBodyHtml = true,
                    };
                    message.To.Add(to);
                    using var timeout = new CancellationTokenSource(SendTimeout);
                    await client.SendMailAsync(message, timeout.Token);
                    _logger.LogInformation("E-posta gönderildi: {Subject}", subject);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "E-posta gönderilemedi: {Subject}", subject);
                }
            });
        }

        private static string BuildHtml(string text, string buttonLabel, string url)
        {
            var paragraphs = WebUtility.HtmlEncode(text).Replace("\n", "<br>");
            return $"""
                <div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#1C2822;max-width:520px">
                <p>{paragraphs}</p>
                <p><a href="{WebUtility.HtmlEncode(url)}" style="display:inline-block;background:#2D6A4F;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">{WebUtility.HtmlEncode(buttonLabel)}</a></p>
                <p>ReLeaf</p>
                </div>
                """;
        }
    }
}
