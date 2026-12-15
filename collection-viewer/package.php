<?php
// Run offline after build. Never point the input at a directory of original artwork.
if (PHP_SAPI !== 'cli' || $argc !== 3) exit(1);
$base = rtrim($argv[2], '/');
if (!preg_match('~^https://[a-zA-Z0-9.-]+(/[a-zA-Z0-9_-]+)+$~D', $base)) exit(1);
$out = __DIR__ . '/../dist-collection/scrapbujo-pliega';
$template = file_get_contents("$out/frame.html");
$version = substr(hash_file('sha256', "$out/viewer.js"), 0, 12);
if (!mkdir("$out/studio35")) exit(1);
file_put_contents("$out/studio35/index.html", '');
copy("$out/viewer.js","$out/studio35/viewer.js");
foreach (glob($argv[1] . '/*.webp') as $file) {
    $id = basename($file, '.webp');
    $size = getimagesize($file);
    if (!preg_match('/^[1-9][0-9]*$/D', $id) || !$size || $size[2] !== IMAGETYPE_WEBP ||
        $size[1] < 144 || $size[1] > 768 || $size[0] % $size[1] ||
        $size[0] > $size[1] * 18 || filesize($file) > 2000000) {
        throw new RuntimeException("Invalid sheet $id");
    }
    $html = strtr($template, [
        'SCRIPT_URL' => "$base/studio35/viewer.js",
        'BUILD_ID' => $version,
        'SHEET_DATA' => base64_encode(file_get_contents($file)),
    ]);
    if (file_put_contents("$out/studio35/$id.html", $html) !== strlen($html)) exit(1);
}
