# test-repo

## OpenSSL path with spaces (PowerShell)

If OpenSSL is installed under `C:\Program Files\OpenSSL-Win64`, wrap the path
in quotes (or use the ProgramFiles env var) so PowerShell does not split on the
space between `Program` and `Files`:

```powershell
& "C:\Program Files\OpenSSL-Win64\bin\openssl.exe" version
# or
& "$env:ProgramFiles\OpenSSL-Win64\bin\openssl.exe" version
```

If you want to add it to PATH for the current session:

```powershell
$env:Path = "$env:ProgramFiles\OpenSSL-Win64\bin;$env:Path"
```