$dir = Join-Path $env:USERPROFILE '.standup'
New-Item -ItemType Directory -Force $dir | Out-Null
$log = Join-Path $dir 'last-run.log'
$record = Join-Path $dir 'last-posted.txt'
$message = Join-Path $dir 'message.json'
$today = Get-Date -Format 'yyyy-MM-dd'

if ((Test-Path $record) -and ((Get-Content $record -TotalCount 1) -like "$today*")) {
    "Skipped $(Get-Date -Format 'yyyy-MM-dd HH:mm'): today's standup already went out" | Out-File -Encoding utf8 $log
    exit 0
}

$claude = (Get-Command claude -ErrorAction SilentlyContinue).Source
if (-not $claude) { $claude = Join-Path $env:APPDATA 'npm\claude.cmd' }

[Console]::OutputEncoding = [Text.Encoding]::UTF8
Remove-Item $message -ErrorAction SilentlyContinue
Set-Location $env:USERPROFILE
"Run started $(Get-Date -Format 'yyyy-MM-dd HH:mm')" | Out-File -Encoding utf8 $log
& $claude -p '/standup scheduled' --settings (Join-Path $PSScriptRoot 'settings.json') 2>&1 | Out-File -Encoding utf8 -Append $log

if (-not (Test-Path $message)) {
    "No message was written, nothing posted" | Out-File -Encoding utf8 -Append $log
    exit 1
}

$webhook = [Environment]::GetEnvironmentVariable('SLACK_STANDUP_WEBHOOK_URL', 'User')
$kind = if ((Get-Date).Hour -ge 15) { 'end-of-day' } else { 'morning' }
try {
    $reply = Invoke-RestMethod -Uri $webhook -Method Post -ContentType 'application/json; charset=utf-8' -Body ([IO.File]::ReadAllBytes($message))
    "$(Get-Date -Format 'yyyy-MM-dd HH:mm') $kind" | Out-File -Encoding utf8 $record
    "Posted to Slack: $reply" | Out-File -Encoding utf8 -Append $log
}
catch {
    "Posting failed: $($_.Exception.Message)" | Out-File -Encoding utf8 -Append $log
    exit 1
}
