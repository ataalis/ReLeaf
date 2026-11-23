# reLeaf

Çevre gönüllülüğünü teşvik eden bir etkinlik platformu. Kullanıcılar çevre temalı etkinlikler (ağaç dikme, kıyı/park temizliği vb.) oluşturabilir, harita üzerinden bu etkinlikleri görüp katılabilir, etkinliklere fotoğraf yükleyebilir ve katıldıkça puan ile rozet kazanabilir.

## Özellikler

- Kullanıcı kaydı ve JWT tabanlı kimlik doğrulama
- Etkinlik oluşturma, listeleme, güncelleme ve silme
- Etkinliklere katılma / ayrılma
- Harita üzerinde etkinlik konumları (Leaflet)
- Etkinliklere ve profile medya (fotoğraf) yükleme
- Katılıma dayalı puan ve rozet sistemi
- Kullanıcı profili ve etkinlik geçmişi

## Teknolojiler

**Backend**
- ASP.NET Core 6 Web API
- Entity Framework Core 6 (Code First + Migrations)
- SQL Server
- JWT (Microsoft.AspNetCore.Authentication.JwtBearer)
- AutoMapper
- Swagger / OpenAPI (Swashbuckle)

**Frontend**
- React 18 (Create React App)
- React Router v6
- Tailwind CSS
- Leaflet / react-leaflet
- Axios
- react-hot-toast, react-icons, react-dropzone

## Proje Yapısı

```
reLeaf/
├── Backend/            # ASP.NET Core Web API
│   ├── Controllers/
│   ├── Services/
│   ├── Models/
│   ├── DTOs/
│   ├── Mappings/
│   ├── Migrations/
│   ├── Data/
│   └── Program.cs
├── WebApp/             # React web arayüzü
│   └── src/
├── MobileApp/          # Expo mobil uygulama
│   ├── app/
│   └── src/
└── MlService/          # Fotoğraf analizi servisi
    └── app/
```

## Kurulum

### Gereksinimler

- [.NET 6 SDK](https://dotnet.microsoft.com/download/dotnet/6.0)
- [Node.js](https://nodejs.org/) (18+ önerilir)
- SQL Server (LocalDB / Express de olur)

### Backend

```bash
cd Backend

# Bağımlılıkları yükle
dotnet restore

# EF Core aracı kurulu değilse:
dotnet tool install --global dotnet-ef

# Veritabanını oluştur (bağlantı dizesini ayarladıktan sonra)
dotnet ef database update

# API'yi çalıştır
dotnet run
```

API varsayılan olarak `http://localhost:5000` adresinde çalışır. Swagger arayüzü: `http://localhost:5000/swagger`

### Web

```bash
cd WebApp

# Bağımlılıkları yükle
npm install

# Geliştirme sunucusunu başlat
npm start
```

Uygulama `http://localhost:3000` adresinde açılır.

## Yapılandırma

Gizli bilgiler kaynak koda dâhil edilmez. Aşağıdaki değerleri kendi ortamına göre ayarlaman gerekir.

### 1. Veritabanı bağlantısı

`Backend/appsettings.json` içindeki bağlantı dizesini düzenle:

```json
"ConnectionStrings": {
  "DefaultConnection": "Server=localhost;Database=reLeaf;Trusted_Connection=True;MultipleActiveResultSets=true;TrustServerCertificate=True"
}
```

### 2. JWT gizli anahtarı

`Backend/appsettings.json` içindeki `Jwt:Secret` ve `Jwt:Key` alanları **boştur** ve repoya gizli anahtar konmaz.

Yerel geliştirme için `Backend/appsettings.Development.json` dosyasına en az 32 karakterlik rastgele bir anahtar gir (bu dosya `.gitignore` ile hariç tutulmuştur):

```json
{
  "Jwt": {
    "Secret": "buraya-uzun-ve-rastgele-bir-anahtar",
    "Key": "buraya-uzun-ve-rastgele-bir-anahtar"
  }
}
```

Alternatif olarak ortam değişkeni veya .NET user-secrets kullanılabilir.

## Lisans

Bu proje kişisel/eğitim amaçlıdır.
