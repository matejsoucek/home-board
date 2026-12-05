// Author: xbondao00

using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ITUHomeBoard.Models.Migrations
{
    /// <inheritdoc />
    public partial class SimplifyKanban : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_KanbanTasks_KanbanColumns_ColumnId",
                table: "KanbanTasks");

            migrationBuilder.DropTable(
                name: "KanbanColumns");

            migrationBuilder.DropTable(
                name: "KanbanTaskAssignees");

            migrationBuilder.DropIndex(
                name: "IX_KanbanTasks_ColumnId",
                table: "KanbanTasks");

            migrationBuilder.DropColumn(
                name: "ArchivedAt",
                table: "KanbanTasks");

            migrationBuilder.DropColumn(
                name: "ColumnId",
                table: "KanbanTasks");

            migrationBuilder.DropColumn(
                name: "CompletedAt",
                table: "KanbanTasks");

            migrationBuilder.DropColumn(
                name: "Deadline",
                table: "KanbanTasks");

            migrationBuilder.DropColumn(
                name: "IsArchived",
                table: "KanbanTasks");

            migrationBuilder.DropColumn(
                name: "Position",
                table: "KanbanTasks");

            migrationBuilder.DropColumn(
                name: "Price",
                table: "KanbanTasks");

            migrationBuilder.DropColumn(
                name: "Weight",
                table: "KanbanTasks");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "ArchivedAt",
                table: "KanbanTasks",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "ColumnId",
                table: "KanbanTasks",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.AddColumn<DateTime>(
                name: "CompletedAt",
                table: "KanbanTasks",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "Deadline",
                table: "KanbanTasks",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsArchived",
                table: "KanbanTasks",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<int>(
                name: "Position",
                table: "KanbanTasks",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<decimal>(
                name: "Price",
                table: "KanbanTasks",
                type: "numeric(10,2)",
                precision: 10,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Weight",
                table: "KanbanTasks",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.CreateTable(
                name: "KanbanColumns",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    AutoArchiveAfterMinutes = table.Column<int>(type: "integer", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    IsDone = table.Column<bool>(type: "boolean", nullable: false),
                    Name = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    Position = table.Column<int>(type: "integer", nullable: false),
                    RemovedAtDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_KanbanColumns", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "KanbanTaskAssignees",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TaskId = table.Column<Guid>(type: "uuid", nullable: false),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    RemovedAtDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_KanbanTaskAssignees", x => x.Id);
                    table.ForeignKey(
                        name: "FK_KanbanTaskAssignees_KanbanTasks_TaskId",
                        column: x => x.TaskId,
                        principalTable: "KanbanTasks",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_KanbanTaskAssignees_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_KanbanTasks_ColumnId",
                table: "KanbanTasks",
                column: "ColumnId");

            migrationBuilder.CreateIndex(
                name: "IX_KanbanTaskAssignees_TaskId_UserId",
                table: "KanbanTaskAssignees",
                columns: new[] { "TaskId", "UserId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_KanbanTaskAssignees_UserId",
                table: "KanbanTaskAssignees",
                column: "UserId");

            migrationBuilder.AddForeignKey(
                name: "FK_KanbanTasks_KanbanColumns_ColumnId",
                table: "KanbanTasks",
                column: "ColumnId",
                principalTable: "KanbanColumns",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }
    }
}
