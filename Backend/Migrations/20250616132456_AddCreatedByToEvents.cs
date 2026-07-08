using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace reLeaf.Migrations
{
    public partial class AddCreatedByToEvents : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Önce Events tablosuna created_by sütununu ekle, nullable olarak
            migrationBuilder.AddColumn<int>(
                name: "created_by",
                schema: "dbo",
                table: "Events",
                type: "int",
                nullable: true);  // Başlangıçta null değerlere izin ver

            // Mevcut kayıtlar için varsayılan bir kullanıcı ID'si ata
            migrationBuilder.Sql(@"
                UPDATE e
                SET e.created_by = (
                    SELECT TOP 1 p.user_id 
                    FROM dbo.EventParticipants p 
                    WHERE p.event_id = e.event_id 
                    ORDER BY p.joined_at
                )
                FROM dbo.Events e
                WHERE e.created_by IS NULL");

            // Artık sütunu not null yap
            migrationBuilder.AlterColumn<int>(
                name: "created_by",
                schema: "dbo",
                table: "Events",
                type: "int",
                nullable: false);

            // Index ve foreign key ekle
            migrationBuilder.CreateIndex(
                name: "IX_Events_created_by",
                schema: "dbo",
                table: "Events",
                column: "created_by");

            migrationBuilder.AddForeignKey(
                name: "FK_Events_Users_created_by",
                schema: "dbo",
                table: "Events",
                column: "created_by",
                principalSchema: "dbo",
                principalTable: "Users",
                principalColumn: "user_id",
                onDelete: ReferentialAction.Cascade);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Events_Users_created_by",
                schema: "dbo",
                table: "Events");

            migrationBuilder.DropIndex(
                name: "IX_Events_created_by",
                schema: "dbo",
                table: "Events");

            migrationBuilder.DropColumn(
                name: "created_by",
                schema: "dbo",
                table: "Events");
        }
    }
}
