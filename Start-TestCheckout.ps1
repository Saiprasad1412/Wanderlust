# Start the local preview with genuine Razorpay TEST credentials, without saving them.
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$key=Read-Host 'Razorpay TEST Key ID (must begin rzp_test_)'
if($key -notmatch '^rzp_test_[A-Za-z0-9]+$'){throw 'Use only a Razorpay Test Mode key.'}
$secure=Read-Host 'Razorpay TEST Key Secret (hidden)' -AsSecureString
$secret=[System.Net.NetworkCredential]::new('', $secure).Password
if([string]::IsNullOrWhiteSpace($secret)){throw 'The test secret is required.'}
$env:RAZORPAY_KEY_ID=$key
$env:RAZORPAY_KEY_SECRET=$secret
$env:RAZORPAY_LIVE='false'
# Local-only callback verification. A public test webhook must be configured separately.
$env:RAZORPAY_WEBHOOK_SECRET=[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
$env:PORT='4180'
$env:ATLAS_URL='mongodb://127.0.0.1:27219/wanderlust_local_preview'
$env:SECRET='isolated-wanderlust-preview-2026'
$env:CLIENT_ID='preview-only'
$env:CLIENT_SECRET='preview-only'
$env:GOOGLE_CALLBACK_URL='http://127.0.0.1:4180/auth/google/callback'
$env:LOCAL_PREVIEW='1'
$env:NODE_ENV='development'
$env:EMAIL_USER=''
$env:EMAIL_PASS=''
# Read-only provider check; no order, payment or customer data is created.
node -e "const R=require('razorpay'); new R({key_id:process.env.RAZORPAY_KEY_ID,key_secret:process.env.RAZORPAY_KEY_SECRET}).orders.all({count:1}).then(()=>console.log('Test API credentials verified.')).catch(()=>{console.error('Test API authentication failed. Check the keys and connection.');process.exitCode=1})"
if($LASTEXITCODE -ne 0){throw 'No existing preview was stopped.'}
$listener=Get-NetTCPConnection -LocalPort 4180 -State Listen -ErrorAction SilentlyContinue
if($listener){
  $proc=Get-CimInstance Win32_Process -Filter "ProcessId=$($listener.OwningProcess)"
  if($proc.Name -ne 'node.exe' -or $proc.CommandLine -notmatch 'app\.js'){throw 'Port 4180 belongs to another application. No process was stopped.'}
  Stop-Process -Id $listener.OwningProcess
}
try{
  Start-Process -FilePath (Get-Command node.exe).Source -ArgumentList 'app.js' -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -RedirectStandardOutput '.tmp\test-checkout.log' -RedirectStandardError '.tmp\test-checkout-error.log'
  $ready=$false
  for($i=0;$i -lt 15;$i++){try{if((Invoke-RestMethod 'http://127.0.0.1:4180/healthz' -TimeoutSec 2).status -eq 'ready'){$ready=$true;break}}catch{};Start-Sleep -Seconds 1}
  if(!$ready){throw 'Preview did not become ready; check the local preview logs.'}
  Write-Host 'WanderLust Test Mode ready: http://127.0.0.1:4180/'
  Write-Host 'No real charges. Public webhook verification is a separate deployment check.'
}finally{
  Remove-Item Env:RAZORPAY_KEY_ID,Env:RAZORPAY_KEY_SECRET,Env:RAZORPAY_WEBHOOK_SECRET -ErrorAction SilentlyContinue
  $secret=$null
}