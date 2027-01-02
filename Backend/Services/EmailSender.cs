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
    /// Tek düğmeli ya da tek kodlu e-postaları standart SMTP ile gönderir. Servis (Gmail, Brevo...)
    /// yalnızca "Email" ayarlarıyla değişir. Email:Password boşsa geliştirme ortamında
    /// e-posta yerine bağlantı ya da kod konsola yazılır.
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

        public void Queue(string to, string subject, string text, string buttonLabel, string url) =>
            Send(to, subject, $"""
                <p>{Html(text)}</p>
                <p><a href="{Html(url)}" style="display:inline-block;background:#2D6A4F;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">{Html(buttonLabel)}</a></p>
                """, url);

        /// <summary>6 haneli kod gönderir. Kod konuya yazılmaz: konu hem loglarda hem kilit ekranında görünür.</summary>
        public void QueueCode(string to, string subject, string text, string code, string note) =>
            Send(to, subject, $"""
                <p>{Html(text)}</p>
                <p style="font-size:32px;font-weight:bold;letter-spacing:6px;color:#1B4332;margin:20px 0">{Html(code)}</p>
                <p>{Html(note)}</p>
                """, code);

        /// <summary>
        /// E-postayı arka planda gönderir. İsteği bekletmez; böylece yanıt süresinden bir
        /// adresin kayıtlı olup olmadığı da anlaşılamaz. Hatalar loglanır.
        /// </summary>
        private void Send(string to, string subject, string bodyHtml, string secret)
        {
            var username = _configuration["Email:Username"];
            // Google uygulama şifresini boşluklu gösterir; öyle yapıştırılırsa da çalışsın
            var password = _configuration["Email:Password"]?.Replace(" ", "");
            if (string.IsNullOrEmpty(username) || string.IsNullOrEmpty(password))
            {
                if (_environment.IsDevelopment())
                {
                    _logger.LogWarning("E-posta ayarı yok, gönderilmedi. Alıcı: {To} | {Subject}\n{Secret}", to, subject, secret);
                }
                else
                {
                    // Bağlantı ya da kod hesaba erişim verdiği için yayında loglara yazılmaz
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
                        Body = Wrap(bodyHtml),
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

        private static string Html(string text) => WebUtility.HtmlEncode(text).Replace("\n", "<br>");

        private static string Wrap(string bodyHtml) => $"""
            <div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#1C2822;max-width:520px">
            {bodyHtml}
            <p>ReLeaf</p>
            </div>
            """;
    }
}
