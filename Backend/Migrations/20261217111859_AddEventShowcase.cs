using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace reLeaf.Migrations
{
    /// <inheritdoc />
    public partial class AddEventShowcase : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "showcase_after_media_id",
                schema: "dbo",
                table: "Events",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "showcase_before_media_id",
                schema: "dbo",
                table: "Events",
                type: "int",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "showcase_after_media_id",
                schema: "dbo",
                table: "Events");

            migrationBuilder.DropColumn(
                name: "showcase_before_media_id",
                schema: "dbo",
                table: "Events");
        }
    }
}
