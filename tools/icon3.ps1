Add-Type -AssemblyName System.Drawing

$src = "C:\Users\Sammi\WorkBuddy\2026-12-06-23-23-38\baocangla\assets\Mobile_game_app_icon__square___2026-12-08T13-59-24.png"
$dst = "C:\Users\Sammi\WorkBuddy\2026-12-06-23-23-38\baocangla\assets\icon.png"

$loaded = [System.Drawing.Bitmap]::FromFile($src)

# 水印位于右下角 (900..1020, 965..1010)，裁掉右侧与底部各 124px 后重采样回 1024
$side = 900
$out = [System.Drawing.Bitmap]::new(1024, 1024)
$g = [System.Drawing.Graphics]::FromImage($out)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

$srcRect = [System.Drawing.RectangleF]::new([single]0, [single]0, [single]$side, [single]$side)
$dstRect = [System.Drawing.RectangleF]::new([single]0, [single]0, [single]1024, [single]1024)
$g.DrawImage($loaded, $dstRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)

$g.Dispose()
$loaded.Dispose()

$out.Save($dst, [System.Drawing.Imaging.ImageFormat]::Png)
$out.Dispose()
"ok"
