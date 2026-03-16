/**
 * 飞书图片水印工具 - 前端逻辑
 */

const CONFIG = { MAX_FILE_SIZE: 10 * 1024 * 1024 };

let state = {
  originalImage: null,
  processedImage: null,
  logoImage: null,
  isDragging: false,
  freeX: 50,
  freeY: 50
};

const elements = {};

function init() {
  setupElements();
  bindEvents();
}

function setupElements() {
  elements.imageInput = document.getElementById('imageInput');
  elements.previewImage = document.getElementById('previewImage');
  elements.uploadArea = document.getElementById('uploadArea');
  elements.canvas = document.getElementById('canvas');
  elements.canvasHint = document.getElementById('canvasHint');
  elements.watermarkText = document.getElementById('watermarkText');
  elements.watermarkType = document.getElementById('watermarkType');
  elements.layoutMode = document.getElementById('layoutMode');
  elements.fontFamily = document.getElementById('fontFamily');
  elements.fontSize = document.getElementById('fontSize');
  elements.fontSizeValue = document.getElementById('fontSizeValue');
  elements.color = document.getElementById('color');
  elements.opacity = document.getElementById('opacity');
  elements.opacityValue = document.getElementById('opacityValue');
  elements.rotation = document.getElementById('rotation');
  elements.rotationValue = document.getElementById('rotationValue');
  elements.logoInput = document.getElementById('logoInput');
  elements.logoGroup = document.getElementById('logoGroup');
  elements.logoSizeGroup = document.getElementById('logoSizeGroup');
  elements.logoSize = document.getElementById('logoSize');
  elements.logoSizeValue = document.getElementById('logoSizeValue');
  elements.freePositionGroup = document.getElementById('freePositionGroup');
  elements.downloadFormat = document.getElementById('downloadFormat');
  elements.generateBtn = document.getElementById('generateBtn');
  elements.downloadBtn = document.getElementById('downloadBtn');
  elements.statusMessage = document.getElementById('statusMessage');
}

function bindEvents() {
  elements.imageInput.addEventListener('change', handleImageUpload);
  elements.logoInput.addEventListener('change', handleLogoUpload);
  elements.watermarkType.addEventListener('change', () => {
    const showLogo = elements.watermarkType.value === 'logo' || elements.watermarkType.value === 'mixed';
    elements.logoGroup.style.display = showLogo ? 'block' : 'none';
    elements.logoSizeGroup.style.display = showLogo ? 'block' : 'none';
    renderCanvas();
  });
  elements.layoutMode.addEventListener('change', () => {
    elements.freePositionGroup.style.display = elements.layoutMode.value === 'free' ? 'block' : 'none';
    renderCanvas();
  });
  elements.fontSize.addEventListener('input', (e) => { elements.fontSizeValue.textContent = e.target.value; renderCanvas(); });
  elements.opacity.addEventListener('input', (e) => { elements.opacityValue.textContent = Math.round(e.target.value * 100); renderCanvas(); });
  elements.rotation.addEventListener('input', (e) => { elements.rotationValue.textContent = e.target.value; renderCanvas(); });
  elements.logoSize.addEventListener('input', (e) => { elements.logoSizeValue.textContent = e.target.value; renderCanvas(); });
  elements.watermarkText.addEventListener('input', renderCanvas);
  elements.fontFamily.addEventListener('change', renderCanvas);
  elements.color.addEventListener('input', renderCanvas);
  elements.downloadFormat.addEventListener('change', () => { if (state.processedImage) downloadImage(); });
  elements.downloadBtn.addEventListener('click', downloadImage);
  elements.uploadArea.addEventListener('dragover', (e) => { e.preventDefault(); });
  elements.uploadArea.addEventListener('drop', handleDrop);
  
  // Canvas 拖拽
  elements.canvas.addEventListener('mousedown', onMouseDown);
  elements.canvas.addEventListener('mousemove', onMouseMove);
  elements.canvas.addEventListener('mouseup', onMouseUp);
  elements.canvas.addEventListener('mouseleave', onMouseUp);
  elements.canvas.addEventListener('touchstart', onTouchStart, { passive: false });
  elements.canvas.addEventListener('touchmove', onTouchMove, { passive: false });
  elements.canvas.addEventListener('touchend', onMouseUp);
}

function handleImageUpload(e) {
  const file = e.target.files[0];
  if (!file || file.size > CONFIG.MAX_FILE_SIZE) return;
  
  const reader = new FileReader();
  reader.onload = (event) => {
    const img = new Image();
    img.onload = () => {
      state.originalImage = img;
      state.freeX = 50;
      state.freeY = 50;
      elements.previewImage.src = event.target.result;
      elements.previewImage.style.display = 'block';
      elements.uploadArea.querySelector('.upload-placeholder').style.display = 'none';
      renderCanvas();
    };
    img.src = event.target.result;
  };
  reader.readAsDataURL(file);
}

function handleLogoUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (event) => {
    const img = new Image();
    img.onload = () => {
      state.logoImage = img;
      renderCanvas();
    };
    img.src = event.target.result;
  };
  reader.readAsDataURL(file);
}

function handleDrop(e) {
  e.preventDefault();
  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith('image/')) {
    elements.imageInput.files = e.dataTransfer.files;
    handleImageUpload({ target: elements.imageInput });
  }
}

function onMouseDown(e) {
  if (elements.layoutMode.value !== 'free' || !state.originalImage) return;
  state.isDragging = true;
  updateFreePosition(e);
}

function onMouseMove(e) {
  if (!state.isDragging || elements.layoutMode.value !== 'free') return;
  updateFreePosition(e);
}

function onMouseUp() {
  state.isDragging = false;
}

function onTouchStart(e) {
  e.preventDefault();
  if (elements.layoutMode.value !== 'free' || !state.originalImage) return;
  state.isDragging = true;
  updateFreePosition(e.touches[0]);
}

function onTouchMove(e) {
  e.preventDefault();
  if (!state.isDragging || elements.layoutMode.value !== 'free') return;
  updateFreePosition(e.touches[0]);
}

function updateFreePosition(e) {
  const canvas = elements.canvas;
  const rect = canvas.getBoundingClientRect();
  state.freeX = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
  state.freeY = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
  renderCanvas();
}

function renderCanvas() {
  const canvas = elements.canvas;
  const ctx = canvas.getContext('2d');
  
  if (!state.originalImage) {
    canvas.style.display = 'none';
    elements.canvasHint.style.display = 'block';
    return;
  }
  
  elements.canvasHint.style.display = 'none';
  canvas.style.display = 'block';
  
  const maxWidth = 800;
  const scale = Math.min(1, maxWidth / state.originalImage.width);
  canvas.width = state.originalImage.width * scale;
  canvas.height = state.originalImage.height * scale;
  
  ctx.drawImage(state.originalImage, 0, 0, canvas.width, canvas.height);
  
  const params = {
    text: elements.watermarkText.value || '仅供内部使用',
    layout: elements.layoutMode.value,
    fontFamily: elements.fontFamily.value,
    fontSize: parseInt(elements.fontSize.value),
    color: elements.color.value,
    opacity: parseFloat(elements.opacity.value),
    rotation: parseInt(elements.rotation.value),
    logoScale: parseInt(elements.logoSize.value),
    hasLogo: state.logoImage !== null,
    freeX: state.freeX,
    freeY: state.freeY
  };
  
  drawWatermark(ctx, canvas.width, canvas.height, params);
  state.processedImage = canvas.toDataURL('image/png');
  elements.downloadBtn.disabled = false;
}

function drawWatermark(ctx, width, height, p) {
  const lines = p.text.split('\n').filter(l => l.trim());
  const lineHeight = p.fontSize * 1.3;
  
  ctx.save();
  ctx.globalAlpha = p.opacity;
  ctx.fillStyle = p.color;
  ctx.font = `${p.fontSize}px ${p.fontFamily}`;
  ctx.textAlign = 'center';
  
  switch (p.layout) {
    case 'tile':
      drawTile(ctx, width, height, lines, p);
      break;
    case 'diagonal':
      drawDiagonal(ctx, width, height, lines, p);
      break;
    case 'corners':
      drawCorners(ctx, width, height, lines, p);
      break;
    case 'header-box':
      drawBox(ctx, width, height, lines, p, 'header');
      break;
    case 'footer-box':
      drawBox(ctx, width, height, lines, p, 'footer');
      break;
    case 'free':
      drawFree(ctx, width, height, lines, p);
      break;
  }
  ctx.restore();
}

function drawTile(ctx, w, h, lines, p) {
  const textH = lines.length * p.fontSize * 1.3;
  const textW = ctx.measureText(lines.join('')).width;
  const rad = Math.abs(p.rotation * Math.PI / 180);
  const rw = textW * Math.abs(Math.cos(rad)) + textH * Math.abs(Math.sin(rad));
  const rh = textW * Math.abs(Math.sin(rad)) + textH * Math.abs(Math.cos(rad));
  const stepX = rw + 72, stepY = rh + 72;
  
  for (let y = -rh; y <= h + rh; y += stepY) {
    for (let x = -rw; x <= w + rw; x += stepX) {
      drawRotated(ctx, lines, x, y, p);
    }
  }
}

function drawDiagonal(ctx, w, h, lines, p) {
  const count = Math.max(3, Math.min(6, Math.ceil(Math.min(w, h) / (p.fontSize * 5))));
  for (let i = 0; i < count; i++) {
    const t = (i + 1) / (count + 1);
    drawRotated(ctx, lines, w * (0.12 + t * 0.76), h * (0.12 + t * 0.76), p);
  }
}

function drawCorners(ctx, w, h, lines, p) {
  const textH = lines.length * p.fontSize * 1.3;
  const textW = ctx.measureText(lines.join('')).width;
  const m = 40;
  const positions = [
    {x: textW/2+m, y: textH/2+m}, {x: w-textW/2-m, y: textH/2+m},
    {x: textW/2+m, y: h-textH/2-m}, {x: w-textW/2-m, y: h-textH/2-m}
  ];
  positions.forEach(pos => drawRotated(ctx, lines, pos.x, pos.y, p));
}

function drawBox(ctx, w, h, lines, p, pos) {
  const textH = lines.length * p.fontSize * 1.3;
  const barH = textH + 40;
  const barY = pos === 'header' ? 0 : h - barH;
  
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, barY, w, barH);
  ctx.restore();
  
  ctx.globalAlpha = 1;
  ctx.textBaseline = 'top';
  const topY = barY + barH/2 - textH/2;
  lines.forEach((line, i) => ctx.fillText(line, w/2, topY + i * p.fontSize * 1.3));
}

function drawFree(ctx, w, h, lines, p) {
  drawRotated(ctx, lines, w * p.freeX / 100, h * p.freeY / 100, p);
}

function drawRotated(ctx, lines, x, y, p) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(p.rotation * Math.PI / 180);
  ctx.textBaseline = 'top';
  const startY = -lines.length * p.fontSize * 1.3 / 2;
  lines.forEach((line, i) => ctx.fillText(line, 0, startY + i * p.fontSize * 1.3));
  ctx.restore();
}

function generateWatermark() {
  // 保留此函数用于兼容
}

function downloadImage() {
  if (!state.processedImage) { showStatus('请先上传图片', 'error'); return; }
  
  const format = elements.downloadFormat.value || 'png';
  const mimeTypes = { png: 'image/png', jpeg: 'image/jpeg', webp: 'image/webp' };
  const mimeType = mimeTypes[format] || 'image/png';
  const ext = format === 'jpeg' ? 'jpg' : format;
  
  // 重新生成指定格式的图片
  const canvas = elements.canvas;
  const dataUrl = canvas.toDataURL(mimeType, 0.92);
  
  const link = document.createElement('a');
  link.download = `watermark-${Date.now()}.${ext}`;
  link.href = dataUrl;
  link.click();
  
  showStatus(`已下载 ${ext.toUpperCase()} 格式`, 'success');
}

function showStatus(msg, type) {
  const el = elements.statusMessage;
  el.textContent = msg;
  el.className = `status-message ${type}`;
  setTimeout(() => el.className = 'status-message', 3000);
}

document.addEventListener('DOMContentLoaded', init);
