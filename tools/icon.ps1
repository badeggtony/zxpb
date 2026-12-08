Add-Type -AssemblyName System.Drawing

$W = 1024
$bmp = New-Object System.Drawing.Bitmap($W, $W)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias

$bg = [System.Drawing.ColorTranslator]::FromHtml("#18222E")
$g.Clear($bg)

function Hex($h) { return [System.Drawing.ColorTranslator]::FromHtml($h) }

function DrawBox {
    param($gr, [single]$cx, [single]$cy, [single]$w, [single]$h, [single]$angle, $fillHex, $edgeHex, $tapeHex)

    $state = $gr.Save()
    $gr.TranslateTransform($cx, $cy)
    $gr.RotateTransform($angle)

    $rect = [System.Drawing.RectangleF]::new([single](-$w / 2), [single](-$h / 2), $w, $h)

    $brush = [System.Drawing.SolidBrush]::new((Hex $fillHex))
    $gr.FillRectangle($brush, $rect)

    $tw = $w * 0.15
    $tapeRect = [System.Drawing.RectangleF]::new([single](-$tw / 2), [single](-$h / 2), [single]$tw, $h)
    $tapeBrush = [System.Drawing.SolidBrush]::new((Hex $tapeHex))
    $gr.FillRectangle($tapeBrush, $tapeRect)

    $hw = $h * 0.1
    $hRect = [System.Drawing.RectangleF]::new([single](-$w / 2), [single](-$h / 2 + $h * 0.22), $w, $hw)
    $gr.FillRectangle($tapeBrush, $hRect)

    $pen = [System.Drawing.Pen]::new((Hex $edgeHex), [single]($w * 0.028))
    $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
    $path = [System.Drawing.Drawing2D.GraphicsPath]::new()
    $path.AddRectangle($rect)
    $gr.DrawPath($pen, $path)
    $path.Dispose()

    $gr.Restore($state)
    $brush.Dispose()
    $tapeBrush.Dispose()
    $pen.Dispose()
}

# 瀑布：分 5 层，上小下大，横向铺满，层间重叠
$boxes = @(
    @(452, 190, 170, 145, -14),
    @(582, 198, 170, 145, 11),
    @(404, 296, 200, 170, 8),
    @(612, 306, 200, 170, -9),
    @(372, 430, 232, 197, -7),
    @(638, 444, 232, 197, 12),
    @(300, 588, 280, 238, 6),
    @(660, 604, 280, 238, -10)
)

foreach ($b in $boxes) {
    DrawBox $g $b[0] $b[1] $b[2] $b[3] $b[4] "#C9A578" "#7D5E36" "#E8D9BE"
}

# 黄色焦点箱，压在最上面
DrawBox $g 512 780 340 289 3 "#FFC107" "#B8860B" "#FFF3C4"

$out = "C:\Users\Sammi\WorkBuddy\2026-12-06-23-23-38\baocangla\assets\icon.png"
$bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose()
$bmp.Dispose()
"done"
