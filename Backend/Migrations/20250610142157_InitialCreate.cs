using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace reLeaf.Migrations
{
    public partial class InitialCreate : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "dbo");

            migrationBuilder.CreateTable(
                name: "Badges",
                schema: "dbo",
                columns: table => new
                {
                    badge_id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    badge_name = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    badge_description = table.Column<string>(type: "nvarchar(max)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Badges", x => x.badge_id);
                });

            migrationBuilder.CreateTable(
                name: "Events",
                schema: "dbo",
                columns: table => new
                {
                    event_id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    event_date = table.Column<DateTime>(type: "datetime2", nullable: false),
                    location = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    latitude = table.Column<decimal>(type: "decimal(9,6)", nullable: false),
                    longitude = table.Column<decimal>(type: "decimal(9,6)", nullable: false),
                    title = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    description = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    created_at = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETDATE()"),
                    is_completed = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Events", x => x.event_id);
                });

            migrationBuilder.CreateTable(
                name: "EventComments",
                schema: "dbo",
                columns: table => new
                {
                    comment_id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    event_id = table.Column<int>(type: "int", nullable: false),
                    user_id = table.Column<int>(type: "int", nullable: false),
                    comment_content = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    commented_at = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EventComments", x => x.comment_id);
                    table.ForeignKey(
                        name: "FK_EventComments_Events_event_id",
                        column: x => x.event_id,
                        principalSchema: "dbo",
                        principalTable: "Events",
                        principalColumn: "event_id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "EventCommentReactions",
                schema: "dbo",
                columns: table => new
                {
                    reaction_id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    comment_id = table.Column<int>(type: "int", nullable: false),
                    user_id = table.Column<int>(type: "int", nullable: false),
                    is_liked = table.Column<bool>(type: "bit", nullable: false),
                    reacted_at = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EventCommentReactions", x => x.reaction_id);
                    table.ForeignKey(
                        name: "FK_EventCommentReactions_EventComments_comment_id",
                        column: x => x.comment_id,
                        principalSchema: "dbo",
                        principalTable: "EventComments",
                        principalColumn: "comment_id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "EventParticipants",
                schema: "dbo",
                columns: table => new
                {
                    event_id = table.Column<int>(type: "int", nullable: false),
                    user_id = table.Column<int>(type: "int", nullable: false),
                    joined_at = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EventParticipants", x => new { x.event_id, x.user_id });
                    table.ForeignKey(
                        name: "FK_EventParticipants_Events_event_id",
                        column: x => x.event_id,
                        principalSchema: "dbo",
                        principalTable: "Events",
                        principalColumn: "event_id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "EventPoints",
                schema: "dbo",
                columns: table => new
                {
                    point_id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    user_id = table.Column<int>(type: "int", nullable: false),
                    event_id = table.Column<int>(type: "int", nullable: false),
                    points_earned = table.Column<int>(type: "int", nullable: false),
                    earned_at = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EventPoints", x => x.point_id);
                    table.ForeignKey(
                        name: "FK_EventPoints_Events_event_id",
                        column: x => x.event_id,
                        principalSchema: "dbo",
                        principalTable: "Events",
                        principalColumn: "event_id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Media",
                schema: "dbo",
                columns: table => new
                {
                    media_id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    user_id = table.Column<int>(type: "int", nullable: false),
                    event_id = table.Column<int>(type: "int", nullable: true),
                    file_path = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    media_type = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    uploaded_at = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Media", x => x.media_id);
                    table.ForeignKey(
                        name: "FK_Media_Events_event_id",
                        column: x => x.event_id,
                        principalSchema: "dbo",
                        principalTable: "Events",
                        principalColumn: "event_id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "Users",
                schema: "dbo",
                columns: table => new
                {
                    user_id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    name = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    surname = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    email = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    password = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    created_at = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETDATE()"),
                    profile_media_id = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Users", x => x.user_id);
                    table.ForeignKey(
                        name: "FK_Users_Media_profile_media_id",
                        column: x => x.profile_media_id,
                        principalSchema: "dbo",
                        principalTable: "Media",
                        principalColumn: "media_id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "UserBadges",
                schema: "dbo",
                columns: table => new
                {
                    userbadge_id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    user_id = table.Column<int>(type: "int", nullable: false),
                    badge_id = table.Column<int>(type: "int", nullable: false),
                    earned_at = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETDATE()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UserBadges", x => x.userbadge_id);
                    table.ForeignKey(
                        name: "FK_UserBadges_Badges_badge_id",
                        column: x => x.badge_id,
                        principalSchema: "dbo",
                        principalTable: "Badges",
                        principalColumn: "badge_id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_UserBadges_Users_user_id",
                        column: x => x.user_id,
                        principalSchema: "dbo",
                        principalTable: "Users",
                        principalColumn: "user_id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_EventCommentReactions_comment_id_user_id",
                schema: "dbo",
                table: "EventCommentReactions",
                columns: new[] { "comment_id", "user_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_EventCommentReactions_user_id",
                schema: "dbo",
                table: "EventCommentReactions",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "IX_EventComments_event_id",
                schema: "dbo",
                table: "EventComments",
                column: "event_id");

            migrationBuilder.CreateIndex(
                name: "IX_EventComments_user_id",
                schema: "dbo",
                table: "EventComments",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "IX_EventParticipants_user_id",
                schema: "dbo",
                table: "EventParticipants",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "IX_EventPoints_event_id",
                schema: "dbo",
                table: "EventPoints",
                column: "event_id");

            migrationBuilder.CreateIndex(
                name: "IX_EventPoints_user_id",
                schema: "dbo",
                table: "EventPoints",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "IX_Media_event_id",
                schema: "dbo",
                table: "Media",
                column: "event_id");

            migrationBuilder.CreateIndex(
                name: "IX_Media_user_id",
                schema: "dbo",
                table: "Media",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "IX_UserBadges_badge_id",
                schema: "dbo",
                table: "UserBadges",
                column: "badge_id");

            migrationBuilder.CreateIndex(
                name: "IX_UserBadges_user_id_badge_id",
                schema: "dbo",
                table: "UserBadges",
                columns: new[] { "user_id", "badge_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Users_email",
                schema: "dbo",
                table: "Users",
                column: "email",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Users_profile_media_id",
                schema: "dbo",
                table: "Users",
                column: "profile_media_id");

            migrationBuilder.AddForeignKey(
                name: "FK_EventComments_Users_user_id",
                schema: "dbo",
                table: "EventComments",
                column: "user_id",
                principalSchema: "dbo",
                principalTable: "Users",
                principalColumn: "user_id");

            migrationBuilder.AddForeignKey(
                name: "FK_EventCommentReactions_Users_user_id",
                schema: "dbo",
                table: "EventCommentReactions",
                column: "user_id",
                principalSchema: "dbo",
                principalTable: "Users",
                principalColumn: "user_id");

            migrationBuilder.AddForeignKey(
                name: "FK_EventParticipants_Users_user_id",
                schema: "dbo",
                table: "EventParticipants",
                column: "user_id",
                principalSchema: "dbo",
                principalTable: "Users",
                principalColumn: "user_id");

            migrationBuilder.AddForeignKey(
                name: "FK_EventPoints_Users_user_id",
                schema: "dbo",
                table: "EventPoints",
                column: "user_id",
                principalSchema: "dbo",
                principalTable: "Users",
                principalColumn: "user_id");

            migrationBuilder.AddForeignKey(
                name: "FK_Media_Users_user_id",
                schema: "dbo",
                table: "Media",
                column: "user_id",
                principalSchema: "dbo",
                principalTable: "Users",
                principalColumn: "user_id");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Media_Users_user_id",
                schema: "dbo",
                table: "Media");

            migrationBuilder.DropTable(
                name: "EventCommentReactions",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "EventParticipants",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "EventPoints",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "UserBadges",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "EventComments",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "Badges",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "Users",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "Media",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "Events",
                schema: "dbo");
        }
    }
}
