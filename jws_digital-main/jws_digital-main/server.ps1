$port = 8000
$folder = Split-Path -Parent $MyInvocation.MyCommand.Path
if ([string]::IsNullOrEmpty($folder)) { $folder = Get-Location }

# ---- First-run: Download missing assets ----
function Download-IfMissing($url, $dest) {
    if (-not (Test-Path $dest)) {
        try {
            [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
            $wc = New-Object System.Net.WebClient
            $wc.Headers.Add("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64)")
            $wc.DownloadFile($url, $dest)
            Write-Host "[OK] Downloaded: $dest"
        } catch {
            Write-Host "[WARN] Could not download: $url ($_)"
        }
    }
}

$jsDir    = "$folder\assets\js"
$fontsDir = "$folder\assets\fonts"
if (-not (Test-Path $jsDir))    { New-Item -ItemType Directory -Path $jsDir    -Force | Out-Null }
if (-not (Test-Path $fontsDir)) { New-Item -ItemType Directory -Path $fontsDir -Force | Out-Null }

# Download Lucide Icons
Download-IfMissing "https://unpkg.com/lucide@0.263.1/dist/umd/lucide.min.js" "$jsDir\lucide.min.js"

# Download Google Fonts CSS + files
$fontCssPath = "$fontsDir\fonts.css"
if (-not (Test-Path $fontCssPath) -or (Get-Item $fontCssPath).Length -lt 1000) {
    try {
        [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
        $wc = New-Object System.Net.WebClient
        $wc.Headers.Add("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36")
        $fontApiUrl = "https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400;1,700&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=Orbitron:wght@400;700;900&display=swap"
        $css = $wc.DownloadString($fontApiUrl)

        # Download each woff2 font file
        $fontUrls = [regex]::Matches($css, 'url\((https://fonts\.gstatic\.com/[^)]+)\)') | ForEach-Object { $_.Groups[1].Value }
        $i = 0
        foreach ($url in $fontUrls) {
            $ext = [System.IO.Path]::GetExtension($url.Split("?")[0])
            if ([string]::IsNullOrEmpty($ext)) { $ext = ".woff2" }
            $localFile = "$fontsDir\font_$i$ext"
            if (-not (Test-Path $localFile)) {
                try { $wc.DownloadFile($url, $localFile) } catch {}
            }
            $css = $css.Replace("url($url)", "url(font_$i$ext)")
            $i++
        }
        [System.IO.File]::WriteAllText($fontCssPath, $css, [System.Text.Encoding]::UTF8)
        Write-Host "[OK] Google Fonts downloaded ($i files)"
    } catch {
        Write-Host "[WARN] Could not download fonts: $_"
    }
}

# ---- Start HTTP Server ----
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")
$listener.Prefixes.Add("http://127.0.0.1:$port/")

try {
    $listener.Start()
} catch {
    Write-Host "ERROR: Port $port sudah digunakan atau tidak bisa dibuka. Coba matikan aplikasi yang berjalan di port tersebut." -ForegroundColor Red
    Start-Sleep 3
    Exit
}

$url = "http://localhost:$port/"
Write-Host "==================================================" -ForegroundColor Green
Write-Host " KIOSK JADWAL SHALAT" -ForegroundColor Green
Write-Host "==================================================" -ForegroundColor Green
Write-Host " Server berjalan di: $url" -ForegroundColor Yellow
Write-Host " Tekan Ctrl+C untuk menghentikan server." -ForegroundColor Yellow
Write-Host "==================================================" -ForegroundColor Green

Start-Process $url

$mimeTypes = @{
    ".html" = "text/html; charset=utf-8"
    ".js"   = "application/javascript; charset=utf-8"
    ".css"  = "text/css; charset=utf-8"
    ".png"  = "image/png"
    ".jpg"  = "image/jpeg"
    ".jpeg" = "image/jpeg"
    ".webp" = "image/webp"
    ".svg"  = "image/svg+xml"
    ".ico"  = "image/x-icon"
    ".mp3"  = "audio/mpeg"
    ".woff" = "font/woff"
    ".woff2"= "font/woff2"
    ".ttf"  = "font/ttf"
}

while ($listener.IsListening) {
    try {
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response

        $response.Headers.Add("Access-Control-Allow-Origin", "*")
        $response.Headers.Add("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")

        $urlPath = $request.Url.LocalPath
        if ($urlPath -eq "/") { $urlPath = "/index.html" }

        # Strip query params
        $localPath = [System.IO.Path]::Combine($folder, $urlPath.TrimStart('/').Replace('/', [System.IO.Path]::DirectorySeparatorChar))
        if ($localPath.Contains("?")) { $localPath = $localPath.Split("?")[0] }

        if (Test-Path $localPath -PathType Leaf) {
            $content = [System.IO.File]::ReadAllBytes($localPath)
            $ext = [System.IO.Path]::GetExtension($localPath).ToLower()
            $mime = $mimeTypes[$ext]
            if (-not $mime) { $mime = "application/octet-stream" }

            $response.ContentType = $mime
            $response.ContentLength64 = $content.Length
            $response.OutputStream.Write($content, 0, $content.Length)
        } else {
            $response.StatusCode = 404
            $msg = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found: $urlPath")
            $response.OutputStream.Write($msg, 0, $msg.Length)
        }
        $response.Close()
    } catch { }
}
