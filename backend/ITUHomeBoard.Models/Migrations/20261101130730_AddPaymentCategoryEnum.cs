using ITUHomeBoard.Models.Enums;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ITUHomeBoard.Models.Migrations
{
    /// <inheritdoc />
    public partial class AddPaymentCategoryEnum : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterDatabase()
                .Annotation("Npgsql:Enum:payment_category", "food,housing,utilities,entertainment,transport,health,services,other")
                .Annotation("Npgsql:Enum:shopping_unit", "piece,gram,kilogram,milliliter,liter,package,roll")
                .Annotation("Npgsql:Enum:user_gender", "male,female,other")
                .OldAnnotation("Npgsql:Enum:shopping_unit", "piece,gram,kilogram,milliliter,liter,package,roll")
                .OldAnnotation("Npgsql:Enum:user_gender", "male,female,other");

            migrationBuilder.AddColumn<PaymentCategory>(
                name: "Category",
                table: "Payments",
                type: "payment_category",
                nullable: false,
                defaultValue: PaymentCategory.Food);

            migrationBuilder.AddColumn<string>(
                name: "Name",
                table: "Payments",
                type: "text",
                nullable: false,
                defaultValue: "");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Category",
                table: "Payments");

            migrationBuilder.DropColumn(
                name: "Name",
                table: "Payments");

            migrationBuilder.AlterDatabase()
                .Annotation("Npgsql:Enum:shopping_unit", "piece,gram,kilogram,milliliter,liter,package,roll")
                .Annotation("Npgsql:Enum:user_gender", "male,female,other")
                .OldAnnotation("Npgsql:Enum:payment_category", "food,housing,utilities,entertainment,transport,health,services,other")
                .OldAnnotation("Npgsql:Enum:shopping_unit", "piece,gram,kilogram,milliliter,liter,package,roll")
                .OldAnnotation("Npgsql:Enum:user_gender", "male,female,other");
        }
    }
}
