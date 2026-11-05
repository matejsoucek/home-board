// Author: Filip Vondrák (xvondr00)

using ITUHomeBoard.Models.Enums;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ITUHomeBoard.Models.Migrations
{
    /// <inheritdoc />
    public partial class SaveGenderAsEnumType : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                """
                ALTER TABLE "Users" 
                          ALTER COLUMN "Gender" TYPE user_gender 
                          USING (CASE "Gender" 
                              WHEN 0 THEN 'male'::user_gender 
                              WHEN 1 THEN 'female'::user_gender 
                              ELSE 'other'::user_gender 
                          END);
                """
            );
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                """
                ALTER TABLE "Users" 
                          ALTER COLUMN "Gender" TYPE integer 
                          USING (CASE "Gender" 
                              WHEN 'male'::user_gender THEN 0 
                              WHEN 'female'::user_gender THEN 1 
                              ELSE 2 
                          END);
                """
            );
        }
    }
}
