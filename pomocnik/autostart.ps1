# Dodaje do autostartu Windows zwykły skrót, który uruchamia pomocnika tapety
# w zminimalizowanym oknie. Żeby wyłączyć autostart, usuń skrót "Pomocnik tapety"
# z folderu otwieranego przez: shell:startup
$node = (Get-Command node -ErrorAction Stop).Source
$target = Join-Path ([Environment]::GetFolderPath('Startup')) 'Pomocnik tapety.lnk'

$shortcut = (New-Object -ComObject WScript.Shell).CreateShortcut($target)
$shortcut.TargetPath = $node
$shortcut.Arguments = '"' + (Join-Path $PSScriptRoot 'server.js') + '"'
$shortcut.WorkingDirectory = Split-Path $PSScriptRoot
$shortcut.WindowStyle = 7   # 7 = zminimalizowane
$shortcut.Description = 'Pomocnik tapety: Linear, Slack, kalendarz'
$shortcut.Save()

Write-Output "OK: skrot zapisany: $target"
