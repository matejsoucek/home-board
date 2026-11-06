// Author: xbondao00

using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ITUHomeBoard.Models.Migrations
{
    /// <inheritdoc />
    public partial class AddKanbanColumnIsDone : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsDone",
                table: "KanbanColumns",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.Sql(
                """
                UPDATE "KanbanColumns" SET "IsDone" = TRUE
                WHERE "Id" = (
                    SELECT "Id" FROM "KanbanColumns"
                    WHERE "RemovedAtDate" IS NULL
                    ORDER BY "Position" DESC
                    LIMIT 1
                );
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsDone",
                table: "KanbanColumns");
        }
    }
}
