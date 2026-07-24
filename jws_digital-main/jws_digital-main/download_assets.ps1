
# Download helper script - dijalankan sekali saat install pertama
# Script ini mendownload Lucide Icons jika belum ada

param([string]$AppDir = $PSScriptRoot)

[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$jsDir = Join-Path $AppDir "assets\js"
if (-not (Test-Path $jsDir)) { New-Item -ItemType Directory -Path $jsDir -Force | Out-Null }

$lucideDest = Join-Path $jsDir "lucide.min.js"
if (-not (Test-Path $lucideDest)) {
    try {
        $wc = New-Object System.Net.WebClient
        $wc.Headers.Add("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64)")
        $wc.DownloadFile("https://unpkg.com/lucide@0.263.1/dist/umd/lucide.min.js", $lucideDest)
    } catch {
        # Silent fail - app will fall back to CDN in index.html if needed
    }
}
