Add-Type -AssemblyName System.Drawing

$src = "C:\Users\Sammi\WorkBuddy\2026-12-06-23-23-38\baocangla\assets\src_icon_raw.png"
$dst = "C:\Users\Sammi\WorkBuddy\2026-12-06-23-23-38\baocangla\assets\icon.png"

$loaded = [System.Drawing.Bitmap]::FromFile($src)

$out = [System.Drawing.Bitmap]::new($loaded.Width, $loaded.Height)
$g = [System.Drawing.Graphics]::FromImage($out)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

# 整图拷贝
$g.DrawImage($loaded, 0, 0, $loaded.Width, $loaded.Height)

# 水印在右下角约 (895..1024, 945..1024)，用其正上方一条背景做垂直拉伸覆盖
$srcRect = [System.Drawing.RectangleF]::new([single]890, [single]848, [single]134, [single]92)
$dstRect = [System.Drawing.RectangleF]::new([single]890, [single]940, [single]134, [single]84)
$g.DrawImage($loaded, $dstRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)

$g.Dispose()
$out.Save($dst, [System.Drawing.Imaging.ImageFormat]::Png)
$out.Dispose()
$loaded.Dispose()
"ok"
