$sqlFilePath = Join-Path $PSScriptRoot "fix_vietnamese_font.sql"
$sqlContent = [System.IO.File]::ReadAllText($sqlFilePath, [System.Text.Encoding]::UTF8)

$connectionString = "Server=.\SQLEXPRESS;Database=AcademicWarningDb;Integrated Security=True;TrustServerCertificate=True;"
$connection = New-Object System.Data.SqlClient.SqlConnection($connectionString)
$connection.Open()

# Split batches by GO
$batches = $sqlContent -split "(?m)^\s*GO\s*$"

foreach ($batch in $batches) {
    $trimmed = $batch.Trim()
    if ($trimmed.Length -gt 0) {
        $cmd = $connection.CreateCommand()
        $cmd.CommandText = $trimmed
        $cmd.ExecuteNonQuery() | Out-Null
    }
}

$connection.Close()
Write-Host "Da cap nhat thanh cong toan bo font chu tieng Viet co dau trong CSDL!"
