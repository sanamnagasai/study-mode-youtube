param(
  [switch]$Install
)

Set-Location -Path "$PSScriptRoot\..\desktop"

if ($Install) {
  npm install
}

npm run dev

