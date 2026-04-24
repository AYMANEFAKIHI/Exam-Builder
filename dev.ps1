$root = Split-Path -Parent $MyInvocation.MyCommand.Definition
Write-Host "Starting Backend..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\server'; npm run dev"
Start-Sleep -Seconds 3
Write-Host "Starting Frontend..." -ForegroundColor Magenta
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\client'; npm run dev"
Write-Host "Open: http://localhost:5173" -ForegroundColor Yellow
