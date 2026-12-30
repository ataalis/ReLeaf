using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using reLeaf.Data;

#nullable disable

namespace reLeaf.Migrations
{
    /// <summary>
    /// Gözleme bildirenin seçtiği kirlilik miktarı eklendi (1 az, 2 orta, 3 çok). Eski kayıtlarda boş kalır.
    /// </summary>
    [DbContext(typeof(ApplicationDbContext))]
    [Migration("20261230120000_AddObservationWasteAmount")]
    public partial class AddObservationWasteAmount : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<byte>(
                name: "waste_amount",
                schema: "dbo",
                table: "Observations",
                type: "tinyint",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(name: "waste_amount", schema: "dbo", table: "Observations");
        }
    }
}
