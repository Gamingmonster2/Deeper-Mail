$base = 'https://deepermail.com/wp-json/wp/v2'
function Fetch-All($endpoint, $fields) {
  $all = @()
  $page = 1
  while ($true) {
    try {
      $url = "$base/${endpoint}?per_page=100&page=$page&_fields=$fields"
      $r = Invoke-RestMethod -Uri $url -Method Get
      $items = @($r)
      if ($items.Count -eq 0) { break }
      $all += $items
      Write-Host "$endpoint page $page : $($items.Count) (total $($all.Count))"
      if ($items.Count -lt 100) { break }
      $page++
    } catch {
      Write-Host "ERR $endpoint page $page : $($_.Exception.Message)"
      break
    }
  }
  return ,$all
}

$pFields = 'id,date,slug,link,title,content,excerpt,categories,tags,author,featured_media,status,type'
$pgFields = 'id,date,slug,link,title,content,excerpt,status,type,template,menu_order,parent'
$mFields = 'id,date,slug,link,source_url,alt_text,media_type,mime_type,title'

$posts = Fetch-All 'posts' $pFields
$pages = Fetch-All 'pages' $pgFields
$media = Fetch-All 'media' $mFields

$posts | ConvertTo-Json -Depth 10 | Set-Content -Encoding UTF8 'C:\maplivepro\Deeper-Mail\data\posts.json'
$pages | ConvertTo-Json -Depth 10 | Set-Content -Encoding UTF8 'C:\maplivepro\Deeper-Mail\data\pages.json'
$media | ConvertTo-Json -Depth 10 | Set-Content -Encoding UTF8 'C:\maplivepro\Deeper-Mail\data\media.json'

Write-Host "DONE posts=$($posts.Count) pages=$($pages.Count) media=$($media.Count)"
