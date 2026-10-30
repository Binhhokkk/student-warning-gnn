param(
    [string]$File = "seed_student_real_data.sql"
)

$targetPath = Join-Path $PSScriptRoot $File
if (-not (Test-Path $targetPath)) {
    Write-Error "File not found: $targetPath"
    exit 1
}

$sqlContent = [System.IO.File]::ReadAllText($targetPath, [System.Text.Encoding]::UTF8)

$connString = "Server=.\SQLEXPRESS;Database=AcademicWarningDb;Integrated Security=True;TrustServerCertificate=True;"
$conn = New-Object System.Data.SqlClient.SqlConnection($connString)
$conn.Open()

$cmd = $conn.CreateCommand()
$cmd.CommandText = $sqlContent
$rows = $cmd.ExecuteNonQuery()
$conn.Close()

Write-Host "Execution completed successfully! Rows affected: $rows"
