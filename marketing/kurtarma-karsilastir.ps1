$src = 'C:\deepseek-harness\default-workspace\kapi'
$cl = 'C:\deepseek-harness\default-workspace\kapi-github-kurtarma'
$local = Get-ChildItem -Recurse -File -Force $src | Where-Object { $_.FullName -notmatch '\\\.git\\' -and $_.FullName -notmatch '\\\.secrets\\' }
$onlyLocal = @(); $diff = @(); $same = 0
foreach ($f in $local) {
  $rel = $f.FullName.Substring($src.Length + 1)
  $c = Join-Path $cl $rel
  if (-not (Test-Path $c)) { $onlyLocal += $rel; continue }
  if ((Get-FileHash $f.FullName).Hash -eq (Get-FileHash $c).Hash) { $same++ } else { $diff += ($rel + ' | yerel ' + $f.LastWriteTime.ToString('dd.MM HH:mm') + ' ' + $f.Length + 'B / github ' + (Get-Item $c).Length + 'B') }
}
$cloneFiles = Get-ChildItem -Recurse -File -Force $cl | Where-Object { $_.FullName -notmatch '\\\.git\\' }
$missing = ($cloneFiles | Where-Object { -not (Test-Path (Join-Path $src $_.FullName.Substring($cl.Length + 1))) }).Count
"yerelde dosya: $($local.Count) | aynı: $same | farklı: $($diff.Count) | sadece yerelde: $($onlyLocal.Count) | yerelde eksik (github'da var): $missing"
'--- FARKLI'; $diff
'--- SADECE YEREL'; $onlyLocal | Select-Object -First 40
'--- .secrets dosya sayısı: ' + (Get-ChildItem -Recurse -File -Force "$src\.secrets" | Measure-Object).Count
