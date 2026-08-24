$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$publicFiles = Get-ChildItem -Path $root -Recurse -File -Include *.html,*.js
$contents = ($publicFiles | ForEach-Object { Get-Content -Raw $_.FullName }) -join "`n"

$legacyValues = @(
  'support@lensvault.com',
  'legal@lensvault.com',
  'privacy@lensvault.com',
  'lensvault.com',
  '+1 (720) 555-0142'
)

foreach ($value in $legacyValues) {
  if ($contents -match [regex]::Escape($value)) {
    throw "Legacy public contact value remains: $value"
  }
}

foreach ($value in @('support@dannyarvex.com', '+1 (646) 206-7768', 'dannyarvex.com')) {
  if ($contents -notmatch [regex]::Escape($value)) {
    throw "Required public contact value is missing: $value"
  }
}

$contactPage = Get-Content -Raw (Join-Path $root 'contact.html')
if ($contactPage -match "showToast\('Message sent") {
  throw 'Contact form falsely claims a message was sent.'
}

if ($contactPage -notmatch 'id="contact-form"' -or $contactPage -notmatch 'mailto:support@dannyarvex\.com') {
  throw 'Contact form does not provide a real support email path.'
}

Write-Output 'Public contact verification passed.'
