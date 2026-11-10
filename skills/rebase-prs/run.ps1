$dir = Join-Path $env:USERPROFILE '.cache\rebase-prs'
New-Item -ItemType Directory -Force $dir | Out-Null
$log = Join-Path $dir 'last-run.log'
$slack = Join-Path $dir 'slack.txt'
Remove-Item $slack -ErrorAction SilentlyContinue

$env:GIT_EDITOR = 'true'
$env:GIT_TERMINAL_PROMPT = '0'
$env:GCM_INTERACTIVE = 'never'

$claude = (Get-Command claude -ErrorAction SilentlyContinue).Source
if (-not $claude) { $claude = Join-Path $env:APPDATA 'npm\claude.cmd' }

$dry = $args -contains 'dry'
$prompt = ('/rebase-prs scheduled ' + ($args -join ' ')).Trim()

Set-Location $env:USERPROFILE
"Run started $(Get-Date -Format 'yyyy-MM-dd HH:mm') - $prompt" | Out-File -Encoding utf8 $log
& $claude -p $prompt --settings (Join-Path $PSScriptRoot 'settings.json') 2>&1 | Out-File -Encoding utf8 -Append $log

$line = if (Test-Path $slack) { ([string](Get-Content -Raw -Encoding UTF8 $slack)).Trim() } else { '' }
if ($dry -or -not $line) { return }

$webhook = [Environment]::GetEnvironmentVariable('SLACK_REBASE_WEBHOOK_URL', 'User')
if (-not $webhook) {
  "Slack not sent: SLACK_REBASE_WEBHOOK_URL is not set" | Out-File -Encoding utf8 -Append $log
  return
}

$body = [Text.Encoding]::UTF8.GetBytes((@{ text = $line } | ConvertTo-Json -Compress))
try {
  $answer = Invoke-RestMethod -Method Post -Uri $webhook -ContentType 'application/json; charset=utf-8' -Body $body
  "Slack: $answer" | Out-File -Encoding utf8 -Append $log
} catch {
  "Slack failed: $($_.Exception.Message)" | Out-File -Encoding utf8 -Append $log
}
