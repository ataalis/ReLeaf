using System;
using System.IO;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;

namespace reLeaf.Services
{
    /// <summary>
    /// Yüklenen resimleri wwwroot/uploads altına kaydeder ve oradan siler
    /// </summary>
    public static class UploadStorage
    {
        public const long MaxFileBytes = 5 * 1024 * 1024;

        // Dosya sınırına form alanları için küçük bir pay eklenir
        public const long MaxRequestBytes = 6 * 1024 * 1024;

        private const string PublicPrefix = "/uploads/";

        private static string WebRoot => Path.Combine(Directory.GetCurrentDirectory(), "wwwroot");

        /// <summary>
        /// Resmi doğrular, gömülü kişisel bilgilerini temizler ve kaydeder
        /// </summary>
        /// <param name="file">Yüklenen dosya</param>
        /// <param name="folder">uploads altındaki klasör, örn. "users"</param>
        /// <returns>Dosyanın herkese açık yolu, örn. /uploads/users/abc.jpg</returns>
        /// <exception cref="ArgumentException">Dosya boş, çok büyük ya da geçerli bir resim değilse</exception>
        public static async Task<string> SaveImageAsync(IFormFile? file, string folder)
        {
            if (file == null || file.Length == 0)
            {
                throw new ArgumentException("Dosya yüklenemedi.");
            }
            if (file.Length > MaxFileBytes)
            {
                throw new ArgumentException("Dosya boyutu 5 MB'ı aşamaz.");
            }

            using var buffer = new MemoryStream((int)file.Length);
            await file.CopyToAsync(buffer);
            // Uzantı, kullanıcının verdiği addan değil dosyanın içeriğinden belirlenir
            var (content, extension) = ImageSanitizer.Sanitize(buffer.ToArray());

            var publicPath = $"{PublicPrefix}{folder}/{Guid.NewGuid():N}{extension}";
            var absolutePath = Path.Combine(WebRoot, publicPath.TrimStart('/'));
            Directory.CreateDirectory(Path.GetDirectoryName(absolutePath)!);
            await File.WriteAllBytesAsync(absolutePath, content);
            return publicPath;
        }

        /// <summary>
        /// Yüklenmiş dosyayı diskten siler; uploads klasörü dışındaki yollara dokunmaz
        /// </summary>
        public static void Delete(string? publicPath)
        {
            if (string.IsNullOrEmpty(publicPath) || !publicPath.StartsWith(PublicPrefix, StringComparison.Ordinal))
            {
                return;
            }

            var uploadsRoot = Path.GetFullPath(Path.Combine(WebRoot, "uploads")) + Path.DirectorySeparatorChar;
            var absolutePath = Path.GetFullPath(Path.Combine(WebRoot, publicPath.TrimStart('/')));
            if (absolutePath.StartsWith(uploadsRoot, StringComparison.Ordinal) && File.Exists(absolutePath))
            {
                File.Delete(absolutePath);
            }
        }
    }
}
