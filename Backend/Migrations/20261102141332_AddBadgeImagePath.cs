using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace reLeaf.Migrations
{
    /// <inheritdoc />
    public partial class AddBadgeImagePath : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "image_path",
                schema: "dbo",
                table: "Badges",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "image_path",
                schema: "dbo",
                table: "Badges");
        }
    }
}
