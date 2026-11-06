// Author: xbondao00

using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ITUHomeBoard.Models.Migrations
{
    /// <inheritdoc />
    public partial class AddKanbanArchive : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "ArchivedAt",
                table: "KanbanTasks",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "CompletedAt",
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
                name: "AutoArchiveAfterMinutes",
                table: "KanbanColumns",
                type: "integer",
                nullable: true);

            migrationBuilder.Sql(
                """
                UPDATE "KanbanTasks" SET "CompletedAt" = NOW()
                WHERE "ColumnId" IN (SELECT "Id" FROM "KanbanColumns" WHERE "IsDone");
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ArchivedAt",
                table: "KanbanTasks");

            migrationBuilder.DropColumn(
                name: "CompletedAt",
                table: "KanbanTasks");

            migrationBuilder.DropColumn(
                name: "IsArchived",
                table: "KanbanTasks");

            migrationBuilder.DropColumn(
                name: "AutoArchiveAfterMinutes",
                table: "KanbanColumns");
        }
    }
}
