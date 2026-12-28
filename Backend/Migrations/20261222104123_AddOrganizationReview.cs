using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace reLeaf.Migrations
{
    /// <inheritdoc />
    public partial class AddOrganizationReview : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "application_note",
                schema: "dbo",
                table: "Organizations",
                type: "nvarchar(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "official_email",
                schema: "dbo",
                table: "Organizations",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "official_email_verified_at",
                schema: "dbo",
                table: "Organizations",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "rejected_at",
                schema: "dbo",
                table: "Organizations",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "rejection_reason",
                schema: "dbo",
                table: "Organizations",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "application_note",
                schema: "dbo",
                table: "Organizations");

            migrationBuilder.DropColumn(
                name: "official_email",
                schema: "dbo",
                table: "Organizations");

            migrationBuilder.DropColumn(
                name: "official_email_verified_at",
                schema: "dbo",
                table: "Organizations");

            migrationBuilder.DropColumn(
                name: "rejected_at",
                schema: "dbo",
                table: "Organizations");

            migrationBuilder.DropColumn(
                name: "rejection_reason",
                schema: "dbo",
                table: "Organizations");
        }
    }
}
