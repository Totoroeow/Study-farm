# serve.ps1 — runs the game on http://localhost:5173 using only Windows PowerShell (no installs).
# Start:  powershell -ExecutionPolicy Bypass -File serve.ps1      Stop: Ctrl+C
param([int]$Port = 5173)

$root = [IO.Path]::GetFullPath($PSScriptRoot)
$types = @{
  '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.css' = 'text/css; charset=utf-8'
  '.json' = 'application/json'; '.svg' = 'image/svg+xml'; '.png' = 'image/png'; '.txt' = 'text/plain; charset=utf-8'
  '.xml' = 'application/xml'; '.ico' = 'image/x-icon'; '.webmanifest' = 'application/manifest+json'
}
# The same security rules as vercel.json, so what works here also works online.
$csp = (Get-Content (Join-Path $root 'vercel.json') -Raw | ConvertFrom-Json).headers[0].headers |
  Where-Object { $_.key -eq 'Content-Security-Policy' } | ForEach-Object { $_.value }
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Host "Study Farm is running at http://localhost:$Port/  (press Ctrl+C to stop)"
try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $res = $ctx.Response
    try {
      $rel = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/'))
      if ($rel -eq '' -or $rel.EndsWith('/')) { $rel = $rel + 'index.html' }
      $file = [IO.Path]::GetFullPath([IO.Path]::Combine($root, $rel))
      if ($file.StartsWith($root) -and [IO.File]::Exists($file)) {
        $bytes = [IO.File]::ReadAllBytes($file)
        $ext = [IO.Path]::GetExtension($file).ToLower()
        $res.ContentType = if ($types.ContainsKey($ext)) { $types[$ext] } else { 'application/octet-stream' }
        $res.Headers.Add('Cache-Control', 'no-store')
        if ($csp) { $res.Headers.Add('Content-Security-Policy', $csp) }
        $res.Headers.Add('X-Content-Type-Options', 'nosniff')
        $res.OutputStream.Write($bytes, 0, $bytes.Length)
      } else {
        $res.StatusCode = 404
      }
    } catch { $res.StatusCode = 500 }
    finally { $res.Close() }
  }
} finally { $listener.Stop() }
