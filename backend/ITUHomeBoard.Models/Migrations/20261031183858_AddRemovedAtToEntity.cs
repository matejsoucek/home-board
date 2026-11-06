using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ITUHomeBoard.Models.Migrations
{
    /// <inheritdoc />
    public partial class AddRemovedAtToEntity : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "RemovedAtDate",
                table: "ShoppingLists",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "RemovedAtDate",
                table: "ShoppingItems",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "RemovedAtDate",
                table: "ShoppingCategories",
                type: "timestamp with time zone",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "RemovedAtDate",
                table: "ShoppingLists");

            migrationBuilder.DropColumn(
                name: "RemovedAtDate",
                table: "ShoppingItems");

            migrationBuilder.DropColumn(
                name: "RemovedAtDate",
                table: "ShoppingCategories");
        }
    }
}
