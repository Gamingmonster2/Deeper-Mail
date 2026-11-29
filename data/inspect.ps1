$p = Get-Content 'C:\maplivepro\Deeper-Mail\data\pages.json' -Raw | ConvertFrom-Json
$p | Select-Object id,slug,link,status,template,parent,menu_order | Format-Table -AutoSize | Out-String -Width 400 | Write-Output
"---POSTS---"
$posts = Get-Content 'C:\maplivepro\Deeper-Mail\data\posts.json' -Raw | ConvertFrom-Json
Write-Output ("posts=" + $posts.Count)
$posts | Select-Object -First 5 slug,link,author,featured_media,@{n='cats';e={$_.categories -join ','}} | Format-Table -AutoSize | Out-String -Width 400 | Write-Output
"---CATS---"
$c = Get-Content 'C:\maplivepro\Deeper-Mail\data\categories.json' -Raw | ConvertFrom-Json
$c | Select-Object id,slug,name,count,link | Format-Table -AutoSize | Out-String -Width 400 | Write-Output
"---USERS---"
$u = Get-Content 'C:\maplivepro\Deeper-Mail\data\users.json' -Raw | ConvertFrom-Json
$u | Select-Object id,slug,name,link | Format-Table -AutoSize | Out-String -Width 400 | Write-Output
"---MEDIA---"
$m = Get-Content 'C:\maplivepro\Deeper-Mail\data\media.json' -Raw | ConvertFrom-Json
Write-Output ("media=" + $m.Count)
$m | Select-Object -First 5 slug,source_url,mime_type | Format-Table -AutoSize | Out-String -Width 400 | Write-Output
