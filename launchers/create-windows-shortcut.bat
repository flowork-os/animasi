@echo off
setlocal
set "SCRIPT_DIR=%~dp0"
for %%I in ("%SCRIPT_DIR%..") do set "ROOT_DIR=%%~fI"
set "TARGET=%ROOT_DIR%\start-windows.bat"

powershell -NoProfile -ExecutionPolicy Bypass -Command "$ws = New-Object -ComObject WScript.Shell; $desk = [Environment]::GetFolderPath('Desktop'); $lnk = $ws.CreateShortcut((Join-Path $desk 'FLOW-ANIMATION.lnk')); $lnk.TargetPath = '%TARGET%'; $lnk.WorkingDirectory = '%ROOT_DIR%'; $lnk.Description = 'FLOW-ANIMATION Desktop Studio'; $lnk.Save(); Write-Host '[OK] Shortcut Desktop dibuat di:' (Join-Path $desk 'FLOW-ANIMATION.lnk')"
pause
