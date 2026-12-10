# GitHub kopyasından yalnızca EKSİK dosyaları geri koyar; mevcut hiçbir dosyanın üzerine yazmaz.
$src = 'C:\deepseek-harness\default-workspace\kapi'
$cl = 'C:\deepseek-harness\default-workspace\kapi-github-kurtarma'
$n = 0
Get-ChildItem -Recurse -File -Force $cl | Where-Object { $_.FullName -notmatch '\\\.git\\' } | ForEach-Object {
  $rel = $_.FullName.Substring($cl.Length + 1)
  $dst = Join-Path $src $rel
  if (-not (Test-Path $dst)) {
    $dir = Split-Path $dst -Parent
    if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
    Copy-Item $_.FullName $dst
    $n++
  }
}
"geri konan dosya: $n"
# Bozuk .git klasörü silinmez, yedek adla saklanır; sağlam .git GitHub kopyasından gelir.
if (Test-Path "$src\.git") { Rename-Item "$src\.git" '.git-bozuk-2026-12-10' }
Copy-Item "$cl\.git" "$src\.git" -Recurse
"git hazır"
