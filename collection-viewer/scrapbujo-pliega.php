<?php
/**
 * Plugin Name: ScrapBujo Paper Preview
 * Description: Show curated paper swatches in an isolated 3D viewer.
 * Version: 1.6.0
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
    $path = "studio35/$id.html";
    if (!is_file(__DIR__ . '/' . $path)) return $content;
    $src = plugins_url($path, __FILE__) . '?v=' . filemtime(__DIR__ . '/' . $path);
    $html = '<section class="sb-fold" id="paper-preview" aria-label="Paper preview in 3D">'
        . '<style>.sb-fold{scroll-margin-top:155px;border:1px solid #e6d3c4;background:#fffaf5;border-radius:20px;overflow:hidden;padding:clamp(12px,2vw,24px);margin:24px auto;text-align:left}.sb-fold h2{margin:0 0 6px;font-size:clamp(22px,3vw,30px)}.sb-fold p{margin:0 0 12px;font-size:15px;line-height:1.55}.sb-fold iframe{display:block;width:100%;height:600px;max-width:none;border:0;margin:0}.sb-fold small{display:block;font-size:13px;line-height:1.5;margin:8px 0 0}.sb-fold{container-type:inline-size}@container(max-width:620px){.sb-fold iframe{height:810px}}#paper-preview a.support-scrapbujo{display:inline-flex;align-items:center;justify-content:center;gap:8px;max-width:100%;box-sizing:border-box;min-height:44px;margin:12px 0 0;padding:10px 16px;border-radius:24px;background:#88503d;color:#fff;text-decoration:none;font-size:14px;line-height:1.4;font-weight:700}#paper-preview a.support-scrapbujo:hover{background:#613524;color:white}#paper-preview a.support-scrapbujo:focus-visible{outline:3px solid #88503d;outline-offset:3px}#paper-preview{position:relative;overflow:visible;background:linear-gradient(115deg,#fff6e9,#fdf0ed 150px,#fffaf5 340px);box-shadow:0 6px 16px #63322d0a}#paper-preview:before{content:"";position:absolute;top:-9px;right:8%;width:78px;height:20px;transform:rotate(5deg);background:repeating-linear-gradient(90deg,#c8687929 0 6px,transparent 6px 12px),repeating-linear-gradient(#c8687929 0 6px,transparent 6px 12px),#ffe4dcee}#paper-preview h2{color:#79384b;letter-spacing:-.03em}#paper-preview h2:before{content:"✿";margin-right:9px;color:#b24a5d;font-size:.85em}#paper-preview iframe{border-block:1px dashed #dbbcac;padding:14px 0;box-sizing:content-box}#paper-preview a.support-scrapbujo{background:#953c56;outline:1px dashed #ffd3c493;outline-offset:-5px;box-shadow:0 3px 0 #712841;padding:12px 20px}#paper-preview a.support-scrapbujo:hover{background:#72263d}#paper-preview a.support-scrapbujo:focus-visible{outline:3px solid #6c3445;outline-offset:4px}</style>'
        . '<h2>Paper Craft Studio</h2><p>Choose a template, mix papers on individual panels, or try a surprise combination. Drag to rotate and unfold to see both sides.</p>'
        . '<iframe title="Interactive 3D paper preview" sandbox="allow-scripts" referrerpolicy="no-referrer" loading="lazy" src="' . esc_url($src) . '"></iframe>'
        . '<small>Preview images only. Original files stay private. Pattern scale is approximate. Your choices stay in this tab.<br>Paper designs by ScrapBujo · 3D preview by <a rel="noopener noreferrer" href="https://templatemaker.dovaldev.com/">Pliega (DovalDev)</a>. Paper designs retain their original license.</small>'
        . '<a class="support-scrapbujo" href="https://ko-fi.com/scrapbujo/tip" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer"><svg aria-hidden="true" width="26" height="23" viewBox="0 0 32 26"><path d="M22 6h4a5 5 0 0 1 0 10h-5" fill="none" stroke="#fff4e1" stroke-width="3"/><path fill="#fff4e1" d="M1 4h23v10q0 8-8 8H9q-8 0-8-8Z"/><path d="M12 18C-2 7 11 5 12 10C15 4 25 9 12 18" fill="#b0455c"/><path d="M2 25h23" stroke="#fff4e1" stroke-width="2"/></svg> Support ScrapBujo on Ko-fi</a></section>';
    return $html . $content;
}, 99);
