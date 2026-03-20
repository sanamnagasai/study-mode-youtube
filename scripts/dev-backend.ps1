param(
  [switch]$Install
)

Set-Location -Path "$PSScriptRoot\..\backend"

if ($Install) {
  python -m venv .venv
  .\.venv\Scripts\activate
  pip install -r requirements.txt
} else {
  if (Test-Path ".venv\Scripts\activate.ps1") {
    .\.venv\Scripts\activate
  }
}

uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

