/**
 * SmartCat — 动态小猫咪系统
 * 使用透明背景的 cat.png + CSS动画 让猫咪活起来
 * 支持多种状态：idle / thinking / happy / wave / sleeping
 */

const CAT_IMG_SRC = 'cat.png';

// ── 创建动态猫咪容器（带多层动画包装） ──
function catSVG(w, h, variant, cls) {
  cls = cls || '';
  var id = 'cat_' + Math.random().toString(36).substr(2, 6);

  // mini 头像模式 — 简洁圆形 + 微动画
  if (variant === 'mini') {
    return '<div class="cat-avatar-mini ' + cls + '" style="width:' + w + 'px;height:' + h + 'px;">' +
      '<img src="' + CAT_IMG_SRC + '" class="cat-mini-img" alt="SmartCat" draggable="false">' +
    '</div>';
  }

  // full / head 全身或大头模式 — 多层动画
  return '<div class="cat-dynamic ' + cls + '" style="width:' + w + 'px;height:' + h + 'px;" id="' + id + '">' +
    // 光晕底层
    '<div class="cat-glow"></div>' +
    // 阴影层
    '<div class="cat-shadow"></div>' +
    // 主体图片（带弹跳动画）
    '<div class="cat-body-layer">' +
      '<img src="' + CAT_IMG_SRC + '" class="cat-main-img" alt="SmartCat" draggable="false">' +
      // 表情叠加层（眨眼效果用伪元素在CSS中实现）
      '<div class="cat-expression"></div>' +
    '</div>' +
    // 腮红呼吸层
    '<div class="cat-blush cat-blush-l"></div>' +
    '<div class="cat-blush cat-blush-r"></div>' +
    // 星星闪烁装饰
    '<div class="cat-sparkle cat-sparkle-1">✨</div>' +
    '<div class="cat-sparkle cat-sparkle-2">⭐</div>' +
    '<div class="cat-sparkle cat-sparkle-3">💫</div>' +
  '</div>';
}

// ── 注入所有容器 ──
function injectAllCats() {
  var put = function(id, w, h, variant, cls) {
    var el = document.getElementById(id);
    if (el) el.innerHTML = catSVG(w, h, variant, cls);
  };

  // Splash：大头像
  put('splashCatContainer', 170, 170, 'head', 'cat-splash-anim');
  // 首页 Header：使用原有猫咪形象（全身，趴在 Banner 底部探出）
  put('homeMiniCat', 110, 130, 'full', 'cat-home-anim');
  // 对话舞台：全身
  put('stageCatContainer', 130, 160, 'full', 'cat-stage-anim');
  // 初始消息头像
  put('initMsgAvatar', 40, 40, 'mini', '');

  // 聊天 header 头像
  var chatH = document.getElementById('chatHdrAvatar');
  if (chatH) {
    var dot = chatH.querySelector('.online-dot');
    chatH.innerHTML = catSVG(46, 46, 'mini', '');
    if (dot) chatH.appendChild(dot);
  }

  // AI对话页猫咪伴侣
  put('aiCatContainer', 100, 120, 'full', 'cat-stage-anim');
  // AI对话页Header头像
  var aiH = document.getElementById('aiChatHdrAvatar');
  if (aiH) {
    aiH.innerHTML = catSVG(36, 36, 'mini', '');
  }

  // 个人页
  var prof = document.getElementById('profileCatContainer');
  if (prof) {
    prof.innerHTML = '<div style="position:relative;display:inline-block">' +
      catSVG(110, 110, 'head', 'cat-profile-anim') +
      '<span style="position:absolute;top:-10px;right:-5px;font-size:26px;animation:floatUp 2s ease-in-out infinite">👑</span>' +
    '</div>';
  }

  // 启动随机微动画
  startIdleAnimations();
}

// ── 随机空闲微动画 ──
function startIdleAnimations() {
  // 定期给猫咪添加随机小动作
  setInterval(function() {
    var sparkles = document.querySelectorAll('.cat-sparkle');
    sparkles.forEach(function(s) {
      if (Math.random() > 0.6) {
        s.style.opacity = '1';
        s.style.transform = 'scale(1) translateY(-' + (Math.random() * 10 + 5) + 'px)';
        setTimeout(function() {
          s.style.opacity = '0';
          s.style.transform = 'scale(0.3) translateY(0)';
        }, 800);
      }
    });
  }, 3000);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', injectAllCats);
} else {
  injectAllCats();
}
