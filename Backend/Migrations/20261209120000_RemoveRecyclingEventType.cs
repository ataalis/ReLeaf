using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using reLeaf.Data;

#nullable disable

namespace reLeaf.Migrations
{
    /// <summary>
    /// "geridonusum" etkinlik türü kaldırıldı; bu türdeki etkinlikler "temizlik" türüne taşınır.
    /// Yalnızca veri güncellenir, tablo yapısı değişmez.
    /// </summary>
    [DbContext(typeof(ApplicationDbContext))]
    [Migration("20261209120000_RemoveRecyclingEventType")]
    public partial class RemoveRecyclingEventType : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "UPDATE [dbo].[Events] SET [event_type] = N'temizlik' WHERE [event_type] = N'geridonusum';");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Geri alınamaz: hangi etkinliklerin önceden "geridonusum" olduğu bilgisi saklanmıyor.
        }
    }
}
