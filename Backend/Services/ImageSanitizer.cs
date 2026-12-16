using System;
using System.Buffers.Binary;
using System.IO;
using System.Text;

namespace reLeaf.Services
{
    /// <summary>
    /// Yüklenen dosyanın gerçekten resim olduğunu içeriğinden doğrular ve fotoğrafın
    /// içine gömülü kişisel bilgileri (GPS konumu, cihaz, tarih, yorum) çıkarır.
    /// Görüntü yeniden sıkıştırılmaz, kalite değişmez.
    /// </summary>
    public static class ImageSanitizer
    {
        private static readonly byte[] PngSignature = { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A };
        private const string InvalidImage = "Dosya geçerli bir resim değil.";

        /// <returns>Temizlenmiş içerik ve içeriğe göre belirlenen uzantı (.jpg, .png, .gif)</returns>
        /// <exception cref="ArgumentException">Dosya desteklenen bir resim değilse</exception>
        public static (byte[] Content, string Extension) Sanitize(byte[] data)
        {
            if (data.Length > 3 && data[0] == 0xFF && data[1] == 0xD8 && data[2] == 0xFF)
            {
                return (SanitizeJpeg(data), ".jpg");
            }

            if (data.AsSpan().StartsWith(PngSignature))
            {
                return (SanitizePng(data), ".png");
            }

            // GIF biçiminde EXIF/GPS bulunmaz; içerik doğrulaması yeterlidir
            if (data.Length > 13 && (data.AsSpan().StartsWith("GIF87a"u8) || data.AsSpan().StartsWith("GIF89a"u8)))
            {
                return (data, ".gif");
            }

            throw new ArgumentException(InvalidImage);
        }

        private static byte[] SanitizeJpeg(byte[] data)
        {
            using var output = new MemoryStream(data.Length);
            output.Write(data, 0, 2);
            var pos = 2;
            var scanSeen = false;

            while (true)
            {
                if (pos + 1 >= data.Length || data[pos] != 0xFF)
                {
                    throw new ArgumentException(InvalidImage);
                }

                var marker = data[pos + 1];
                if (marker == 0xFF)
                {
                    pos++; // dolgu baytı
                    continue;
                }
                pos += 2;

                if (marker == 0xD9) // resim sonu; sonrasına eklenmiş veriler atılır
                {
                    if (!scanSeen)
                    {
                        throw new ArgumentException(InvalidImage);
                    }
                    output.Write(new byte[] { 0xFF, 0xD9 });
                    return output.ToArray();
                }

                if (pos + 2 > data.Length)
                {
                    throw new ArgumentException(InvalidImage);
                }
                var length = BinaryPrimitives.ReadUInt16BigEndian(data.AsSpan(pos, 2));
                if (length < 2 || pos + length > data.Length)
                {
                    throw new ArgumentException(InvalidImage);
                }

                var payload = data.AsSpan(pos + 2, length - 2);
                if (marker == 0xE1 && payload.StartsWith("Exif\0\0"u8))
                {
                    // Yalnızca yön bilgisi korunur, yoksa telefon fotoğrafları yan görünür
                    var orientation = ReadOrientation(payload[6..]);
                    if (orientation is > 1 and <= 8)
                    {
                        WriteOrientation(output, orientation);
                    }
                }
                else if (ShouldKeepJpegSegment(marker, payload))
                {
                    output.WriteByte(0xFF);
                    output.WriteByte(marker);
                    output.Write(data, pos, length);
                }
                pos += length;

                if (marker != 0xDA)
                {
                    continue;
                }

                // Sıkıştırılmış görüntü verisi: bir sonraki gerçek işaretçiye kadar kopyala
                scanSeen = true;
                var start = pos;
                while (pos + 1 < data.Length && !(data[pos] == 0xFF && IsMarkerAfterScan(data[pos + 1])))
                {
                    pos++;
                }

                if (pos + 1 >= data.Length)
                {
                    // Sonu eksik ama görüntülenebilir dosya: kapanışı ekle
                    output.Write(data, start, data.Length - start);
                    output.Write(new byte[] { 0xFF, 0xD9 });
                    return output.ToArray();
                }
                output.Write(data, start, pos - start);
            }
        }

        // FF 00 (kaçış) ve FF D0-D7 (yeniden başlatma) görüntü verisinin parçasıdır
        private static bool IsMarkerAfterScan(byte value) => value != 0x00 && value is not (>= 0xD0 and <= 0xD7);

        private static bool ShouldKeepJpegSegment(byte marker, ReadOnlySpan<byte> payload)
        {
            if (marker == 0xFE)
            {
                return false; // yorum
            }
            if (marker is < 0xE0 or > 0xEF)
            {
                return true; // görüntünün kendisi için gerekli bölümler
            }

            // APP bölümlerinden yalnızca görüntüleme için gerekenler: JFIF, renk profili, Adobe renk dönüşümü
            return marker == 0xE0
                || marker == 0xEE
                || (marker == 0xE2 && payload.StartsWith("ICC_PROFILE\0"u8));
        }

        private static int ReadOrientation(ReadOnlySpan<byte> tiff)
        {
            if (tiff.Length < 8)
            {
                return 1;
            }

            var littleEndian = tiff[0] == (byte)'I';
            ushort U16(ReadOnlySpan<byte> s) => littleEndian
                ? BinaryPrimitives.ReadUInt16LittleEndian(s) : BinaryPrimitives.ReadUInt16BigEndian(s);
            uint U32(ReadOnlySpan<byte> s) => littleEndian
                ? BinaryPrimitives.ReadUInt32LittleEndian(s) : BinaryPrimitives.ReadUInt32BigEndian(s);

            var offset = U32(tiff[4..]);
            if (offset > tiff.Length - 2)
            {
                return 1;
            }

            var ifd = tiff[(int)offset..];
            var count = U16(ifd);
            for (var i = 0; i < count && 2 + (i + 1) * 12 <= ifd.Length; i++)
            {
                var entry = ifd.Slice(2 + i * 12, 12);
                if (U16(entry) == 0x0112)
                {
                    return U16(entry[8..]);
                }
            }
            return 1;
        }

        private static void WriteOrientation(Stream output, int orientation)
        {
            // Tek alanlı (Orientation) en küçük EXIF bölümü
            output.Write(new byte[]
            {
                0xFF, 0xE1, 0x00, 0x22,
                (byte)'E', (byte)'x', (byte)'i', (byte)'f', 0, 0,
                (byte)'M', (byte)'M', 0x00, 0x2A, 0x00, 0x00, 0x00, 0x08,
                0x00, 0x01,
                0x01, 0x12, 0x00, 0x03, 0x00, 0x00, 0x00, 0x01, 0x00, (byte)orientation, 0x00, 0x00,
                0x00, 0x00, 0x00, 0x00
            });
        }

        private static byte[] SanitizePng(byte[] data)
        {
            using var output = new MemoryStream(data.Length);
            output.Write(PngSignature);
            var pos = PngSignature.Length;
            var first = true;
            var imageSeen = false;

            while (pos + 12 <= data.Length)
            {
                var length = BinaryPrimitives.ReadUInt32BigEndian(data.AsSpan(pos, 4));
                if (length > data.Length - pos - 12)
                {
                    break;
                }

                var type = Encoding.ASCII.GetString(data, pos + 4, 4);
                if (first && type != "IHDR")
                {
                    break;
                }
                first = false;
                imageSeen |= type == "IDAT";

                var total = (int)length + 12;
                if (type is not ("eXIf" or "tEXt" or "zTXt" or "iTXt" or "tIME"))
                {
                    output.Write(data, pos, total);
                }
                pos += total;

                if (type == "IEND")
                {
                    if (!imageSeen)
                    {
                        break;
                    }
                    return output.ToArray();
                }
            }

            throw new ArgumentException(InvalidImage);
        }
    }
}
