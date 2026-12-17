using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace reLeaf.Migrations
{
    /// <inheritdoc />
    public partial class AddOrganizations : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "organization_id",
                schema: "dbo",
                table: "Events",
                type: "int",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "Organizations",
                schema: "dbo",
                columns: table => new
                {
                    organization_id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    name = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    slug = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    type = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    description = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    website = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    country_code = table.Column<string>(type: "nvarchar(2)", maxLength: 2, nullable: true),
                    city = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: true),
                    is_verified = table.Column<bool>(type: "bit", nullable: false),
                    verified_at = table.Column<DateTime>(type: "datetime2", nullable: true),
                    created_by = table.Column<int>(type: "int", nullable: false),
                    created_at = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Organizations", x => x.organization_id);
                });

            migrationBuilder.CreateTable(
                name: "OrganizationMembers",
                schema: "dbo",
                columns: table => new
                {
                    organization_id = table.Column<int>(type: "int", nullable: false),
                    user_id = table.Column<int>(type: "int", nullable: false),
                    role = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    joined_at = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OrganizationMembers", x => new { x.organization_id, x.user_id });
                    table.ForeignKey(
                        name: "FK_OrganizationMembers_Organizations_organization_id",
                        column: x => x.organization_id,
                        principalSchema: "dbo",
                        principalTable: "Organizations",
                        principalColumn: "organization_id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_OrganizationMembers_Users_user_id",
                        column: x => x.user_id,
                        principalSchema: "dbo",
                        principalTable: "Users",
                        principalColumn: "user_id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Events_organization_id",
                schema: "dbo",
                table: "Events",
                column: "organization_id");

            migrationBuilder.CreateIndex(
                name: "IX_OrganizationMembers_user_id",
                schema: "dbo",
                table: "OrganizationMembers",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "IX_Organizations_slug",
                schema: "dbo",
                table: "Organizations",
                column: "slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Organizations_type",
                schema: "dbo",
                table: "Organizations",
                column: "type");

            migrationBuilder.AddForeignKey(
                name: "FK_Events_Organizations_organization_id",
                schema: "dbo",
                table: "Events",
                column: "organization_id",
                principalSchema: "dbo",
                principalTable: "Organizations",
                principalColumn: "organization_id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Events_Organizations_organization_id",
                schema: "dbo",
                table: "Events");

            migrationBuilder.DropTable(
                name: "OrganizationMembers",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "Organizations",
                schema: "dbo");

            migrationBuilder.DropIndex(
                name: "IX_Events_organization_id",
                schema: "dbo",
                table: "Events");

            migrationBuilder.DropColumn(
                name: "organization_id",
                schema: "dbo",
                table: "Events");
        }
    }
}
