using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using reLeaf.Data;

#nullable disable

namespace reLeaf.Migrations
{
    /// <summary>
    /// Profil için isteğe bağlı kısa tanıtım (bio) ve şehir alanları eklendi.
    /// </summary>
    [DbContext(typeof(ApplicationDbContext))]
    [Migration("20261216120000_AddUserBioCity")]
    public partial class AddUserBioCity : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "bio",
                schema: "dbo",
                table: "Users",
                type: "nvarchar(300)",
                maxLength: 300,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "city",
                schema: "dbo",
                table: "Users",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(name: "bio", schema: "dbo", table: "Users");
            migrationBuilder.DropColumn(name: "city", schema: "dbo", table: "Users");
        }
    }
}
