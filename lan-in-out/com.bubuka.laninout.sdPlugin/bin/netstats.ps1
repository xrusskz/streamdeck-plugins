param(
  [int]$IntervalMs = 500,
  [int]$ParentPid = 0
)

# Streams network adapter byte counters as one JSON object per line (UTF-8).
# Used by the LanInOut Stream Deck plugin. Compatible with Windows PowerShell 5.1.

[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
$OutputEncoding = [Console]::OutputEncoding
$ErrorActionPreference = 'SilentlyContinue'

$clock = [System.Diagnostics.Stopwatch]::StartNew()
$nextAt = 0
$iteration = 0

while ($true) {
  # Exit automatically if the parent plugin process is gone (checked every ~5 s).
  if ($ParentPid -gt 0 -and ($iteration % 10) -eq 0) {
    $parent = Get-Process -Id $ParentPid -ErrorAction SilentlyContinue
    if (-not $parent) { break }
  }

  $meta = @{}
  foreach ($a in @(Get-NetAdapter)) {
    $meta[$a.Name] = $a
  }

  $adapters = @()
  foreach ($st in @(Get-NetAdapterStatistics)) {
    $m = $meta[$st.Name]
    $adapters += @{
      name = [string]$st.Name
      description = $(if ($m) { [string]$m.InterfaceDescription } else { '' })
      status = $(if ($m) { [string]$m.Status } else { '' })
      mediaType = $(if ($m) { [string]$m.MediaType } else { '' })
      physicalMediaType = $(if ($m) { [string]$m.PhysicalMediaType } else { '' })
      rx = [double]$st.ReceivedBytes
      tx = [double]$st.SentBytes
    }
  }

  $payload = @{
    t = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
    adapters = @($adapters)
  }
  [Console]::Out.WriteLine(($payload | ConvertTo-Json -Depth 4 -Compress))

  $iteration++
  $nextAt += $IntervalMs
  $wait = $nextAt - $clock.ElapsedMilliseconds
  if ($wait -lt 20) { $wait = 20 }
  Start-Sleep -Milliseconds ([int]$wait)
}
