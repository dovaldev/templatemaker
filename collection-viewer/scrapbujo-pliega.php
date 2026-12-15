<?php
/**
 * Plugin Name: ScrapBujo Paper Preview
 * Description: Show curated paper swatches in an isolated 3D viewer.
 * Version: 1.1.0
 * License: MIT
 */
defined('ABSPATH') || exit;

add_filter('the_content', static function ($content) {
    if (is_admin() || is_feed() || is_embed() || !is_singular('collection') ||
        !in_the_loop() || !is_main_query() || get_the_ID() !== get_queried_object_id() ||
        get_post_status() !== 'publish' || post_password_required() ||
        (defined('REST_REQUEST') && REST_REQUEST)) {
        return $content;
    }
    $id = (int) get_the_ID();
    $path = "previews/$id.html";
    if (!is_file(__DIR__ . '/' . $path)) return $content;
    $src = plugins_url($path, __FILE__) . '?v=' . filemtime(__DIR__ . '/' . $path);
    $html = '<section class="sb-fold" id="paper-preview" aria-label="Paper preview in 3D">'
        . '<style>.sb-fold{scroll-margin-top:155px;border:1px solid #e6d3c4;background:#fffaf5;border-radius:20px;overflow:hidden;padding:clamp(12px,2vw,24px);margin:24px auto;text-align:left}.sb-fold h2{margin:0 0 6px;font-size:clamp(22px,3vw,30px)}.sb-fold p{margin:0 0 12px;font-size:15px;line-height:1.55}.sb-fold iframe{display:block;width:100%;height:520px;max-width:none;border:0;margin:0}.sb-fold small{display:block;font-size:13px;line-height:1.5;margin:8px 0 0}.sb-fold{container-type:inline-size}@container(max-width:620px){.sb-fold iframe{height:648px}}</style>'
        . '<h2>Try these papers in 3D</h2><p>Choose a swatch and a template. Drag to turn it, or unfold it to see where the design lands.</p>'
        . '<iframe title="Interactive 3D paper preview" sandbox="allow-scripts" referrerpolicy="no-referrer" loading="lazy" src="' . esc_url($src) . '"></iframe>'
        . '<small>Preview images only. Original files stay private. Pattern scale is approximate. Your choices stay in this tab.<br>Paper designs by ScrapBujo · 3D preview by <a rel="noopener noreferrer" href="https://templatemaker.dovaldev.com/">Pliega (DovalDev)</a>. Paper designs retain their original license.</small></section>';
    return $html . $content;
}, 99);
