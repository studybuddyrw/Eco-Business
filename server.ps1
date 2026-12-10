$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:3000/")
$listener.Start()
while($true){
  try { $ctx = $listener.GetContext() } catch { break }
  $path = $ctx.Request.Url.AbsolutePath
  if($path -eq '/' -or $path -eq ''){ $path='/index.html' }
  $file = 'C:\Users\Malick\Documents\Simplexcy V2' + $path
  if(Test-Path $file){
    $data = [System.IO.File]::ReadAllBytes($file)
    $ct='text/html'
    if($file -like '*.css'){$ct='text/css'}
    if($file -like '*.js'){$ct='application/javascript'}
    $ctx.Response.ContentType=$ct
    $ctx.Response.OutputStream.Write($data,0,$data.Length)
  } else {
    $ctx.Response.StatusCode=404
    $ctx.Response.StatusDescription='Not Found'
  }
  $ctx.Response.OutputStream.Close()
}
