/**
 * 飞书图片水印工具 - 前端逻辑（带拖拽功能）
 */

// 配置
const CONFIG = {
  API_BASE_URL: '/api',
  MAX_FILE_SIZE: 10 * 1024 * 1024
};

// 状态
let state = {
  originalImage: null,
  processedImage: null,
  logoImage: null,
  isProcessing: false,
  isDragging: false,
  dragStartX: 0,
  dragStartY: 0
};

// DOM 元素
const elements = {
  imageInput: document.getElementById('imageInput'),
  previewImage: document.getElementById('previewImage'),
  uploadArea: document.getElementById('uploadArea'),
  canvas: document.getElementById('canvas'),
  canvasHint: document.getElementById('canvasHint'),
  watermarkText: document.getElementById('watermarkText'),
  watermarkType: document.getElementById('watermarkType'),
  layoutMode: document.getElementById('layoutMode'),
  fontFamily: document.getElementById('fontFamily'),
  fontSize: document.getElementById('fontSize'),
  fontSizeValue: document.getElementById('fontSizeValue'),
  color: document.getElementById('color'),
  opacity: document.getElementById('opacity'),
  opacityValue: document.getElementById('opacityValue'),
  rotation: document.getElementById('rotation'),
  rotationValue: document.getElementById('rotationValue'),
  logoInput: document.getElementById('logoInput'),
  logoGroup: document.getElementById('logoGroup'),
  logoSizeGroup: document.getElementById('logoSizeGroup'),
  logoSize: document.getElementById('logoSize'),
  logoSizeValue: document.getElementById('logoSizeValue'),
  freePositionGroup: document.getElementById('freePositionGroup'),
  generateBtn: document.getElementById('generateBtn'),
  downloadBtn: document.getElementById('downloadBtn'),
  statusMessage: document.getElementById('statusMessage')
};

// 初始化
function init() {
  bindEvents();
  renderCanvas();
}

// 绑定事件
function bindEvents() {
  // 图片上传
  elements.imageInput.addEventListener('change', handleImageUpload);
  
  // Logo 上传
  elements.logoInput.addEventListener('change', handleLogoUpload);
  
  // 水印类型变化
  elements.watermarkType.addEventListener('change', handleWatermarkTypeChange);
  
  // 布局模式变化
  elements.layoutMode.addEventListener('change', handleLayoutModeChange);
  
  // 滑块值显示
  elements.fontSize.addEventListener('input', (e) => {
    elements.fontSizeValue.textContent = e.target.value;
    renderCanvas();
  });
  
  elements.opacity.addEventListener('input', (e) => {
    elements.opacityValue.textContent = Math.round(e.target.value * 100);
    renderCanvas();
  });
  
  elements.rotation.addEventListener('input', (e) => {
    elements.rotationValue.textContent = e.target.value;
    renderCanvas();
  });
  
  elements.logoSize.addEventListener('input', (e) => {
    elements.logoSizeValue.textContent = e.target.value;
    renderCanvas();
  });
  
  // 其他输入
  elements.watermarkText.addEventListener('input', renderCanvas);
  elements.fontFamily.addEventListener('change', renderCanvas);
  elements.color.addEventListener('input', renderCanvas);
  
  // 按钮
  elements.generateBtn.addEventListener('click', generateWatermark);
  elements.downloadBtn.addEventListener('click', downloadImage);
  
  // 拖拽上传
  elements.uploadArea.addEventListener('dragover', handleDragOver);
  elements.uploadArea.addEventListener('drop', handleDrop);
  
  // Canvas 拖拽事件
  const canvas = elements.canvas;
  canvas.addEventListener('mousedown', handleCanvasMouseDown);
  canvas.addEventListener('mousemove', handleCanvasMouseMove);
  canvas.addEventListener('mouseup', handleCanvasMouseUp);
  canvas.addEventListener('mouseleave', handleCanvasMouseUp);
  
  // 触摸事件（移动端）
  canvas.addEventListener('touchstart', handleCanvasTouchStart, { passive: false });
  canvas.addEventListener('touchmove', handleCanvasTouchMove, { passive: false });
  canvas.addEventListener('touchend', handleCanvasMouseUp);
}

// 处理图片上传
function handleImageUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  
  if (file.size > CONFIG.MAX_FILE_SIZE) {
    showStatus('图片大小不能超过 10MB', 'error');
    return;
  }
  
  const reader = new FileReader();
  reader.onload = (event) => {
    const img = new Image();
    img.onload = () => {
      state.originalImage = img;
      elements.previewImage.src = event.target.result;
      elements.previewImage.style.display = 'block';
      elements.uploadArea.querySelector('.upload-placeholder').style.display = 'none';
      renderCanvas();
      showStatus('图片加载成功', 'success');
    };
    img.src = event.target.result;
  };
  reader.readAsDataURL(file);
}

// 处理 Logo 上传
function handleLogoUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  
  const reader = new FileReader();
  reader.onload = (event) => {
    const img = new Image();
    img.onload = () => {
      state.logoImage = img;
      showStatus('Logo 加载成功', 'success');
      renderCanvas();
    };
    img.src = event.target.result;
  };
  reader.readAsDataURL(file);
}

// 水印类型变化
function handleWatermarkTypeChange(e) {
  const type = e.target.value;
  const showLogo = type === 'logo' || type === 'mixed';
  
  elements.logoGroup.style.display = showLogo ? 'block' : 'none';
  elements.logoSizeGroup.style.display = showLogo ? 'block' : 'none';
  
  renderCanvas();
}

// 布局模式变化
function handleLayoutModeChange(e) {
  const layout = e.target.value;
  const showFreePosition = layout === 'free';
  
  elements.freePositionGroup.style.display = showFreePosition ? 'block' : 'none';
  
  renderCanvas();
}

// 拖拽事件
function handleDragOver(e) {
  e.preventDefault();
  e.stopPropagation();
  elements.uploadArea.style.borderColor = '#667eea';
  elements.uploadArea.style.background = 'rgba(102, 126, 234, 0.1)';
}

function handleDrop(e) {
  e.preventDefault();
  e.stopPropagation();
  elements.uploadArea.style.borderColor = '#ddd';
  elements.uploadArea.style.background = 'transparent';
  
  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith('image/')) {
    elements.imageInput.files = e.dataTransfer.files;
    handleImageUpload({ target: elements.imageInput });
  }
}

// Canvas 拖拽处理
function handleCanvasMouseDown(e) {
  if (elements.layoutMode.value !== 'free' || !state.originalImage) return;
  
  state.isDragging = true;
  state.dragStartX = e.clientX;
  state.dragStartY = e.clientY;
  elements.canvas.style.cursor = 'grabbing';
}

function handleCanvasMouseMove(e) {
  if (!state.isDragging || elements.layoutMode.value !== 'free') return;
  
  const dx = e.clientX - state.dragStartX;
  const dy = e.clientY - state.dragStartY;
  
  const canvas = elements.canvas;
  const rect = canvas.getBoundingClientRect();
  const canvasWidth = canvas.width;
  const canvasHeight = canvas.height;
  
  // 计算新的百分比位置
  let newFreeX = state.freeX + (dx / rect.width) * 100;
  let newFreeY = state.freeY + (dy / rect.height) * 100;
  
  // 限制范围
  newFreeX = Math.max(0, Math.min(100, newFreeX));
  newFreeY = Math.max(0, Math.min(100, newFreeY));
  
  state.freeX = newFreeX;
  state.freeY = newFreeY;
  
  state.dragStartX = e.clientX;
  state.dragStartY = e.clientY;
  
  renderCanvas();
}

function handleCanvasMouseUp(e) {
  if (state.isDragging) {
    state.isDragging = false;
    elements.canvas.style.cursor = 'default';
  }
}

// 触摸事件
function handleCanvasTouchStart(e) {
  e.preventDefault();
  handleCanvasMouseDown(e.touches[0]);
}

function handleCanvasTouchMove(e) {
  e.preventDefault();
  handleCanvasMouseMove(e.touches[0]);
}

// 渲染 Canvas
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
  
  // 设置 Canvas 尺寸
  const maxWidth = 800;
  const scale = Math.min(1, maxWidth / state.originalImage.width);
  canvas.width = state.originalImage.width * scale;
  canvas.height = state.originalImage.height * scale;
  
  // 绘制原图
  ctx.drawImage(state.originalImage, 0, 0, canvas.width, canvas.height);
  
  // 获取水印参数
  const params = getWatermarkParams();
  
  // 绘制水印
  drawWatermark(ctx, canvas.width, canvas.height, params);
  
  // 保存处理后的图片
  state.processedImage = canvas.toDataURL('image/png');
  elements.downloadBtn.disabled = false;
}

// 获取水印参数
function getWatermarkParams() {
  return {
    text: elements.watermarkText.value || '仅供内部使用',
    type: elements.watermarkType.value,
    layout: elements.layoutMode.value,
    fontFamily: elements.fontFamily.value,
    fontSize: parseInt(elements.fontSize.value),
    color: elements.color.value,
    opacity: parseFloat(elements.opacity.value),
    rotation: parseInt(elements.rotation.value),
    logoScale: parseInt(elements.logoSize.value),
    hasLogo: state.logoImage !== null,
    freeX: state.freeX || 50,
    freeY: state.freeY || 50
  };
}

// 绘制水印
function drawWatermark(ctx, width, height, params) {
  const { type, layout, text, fontSize, color, opacity, rotation, fontFamily, hasLogo, freeX = 50, freeY = 50 } = params;
  
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.fillStyle = color;
  ctx.font = `${fontSize}px ${fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  
  const lines = text.split('\n').filter(l => l.trim());
  const lineHeight = fontSize * 1.3;
  
  switch (layout) {
    case 'tile':
      drawTileWatermark(ctx, width, height, lines, rotation, fontSize, lineHeight, 36);
      break;
    case 'diagonal':
      drawDiagonalWatermark(ctx, width, height, lines, rotation, fontSize, lineHeight);
      break;
    case 'corners':
      drawCornersWatermark(ctx, width, height, lines, rotation, fontSize, lineHeight, 40);
      break;
    case 'header-box':
      drawHeaderFooterBox(ctx, width, height, lines, 'header', fontSize, lineHeight, '#0f172a', 0.45);
      break;
    case 'footer-box':
      drawHeaderFooterBox(ctx, width, height, lines, 'footer', fontSize, lineHeight, '#0f172a', 0.45);
      break;
    case 'free':
      drawFreeWatermark(ctx, width, height, lines, rotation, fontSize, lineHeight, freeX, freeY);
      break;
  }
  
  ctx.restore();
}

// 绘制平铺水印
function drawTileWatermark(ctx, width, height, lines, rotation, fontSize, lineHeight, spacing) {
  const textHeight = lines.length * lineHeight;
  const textWidth = ctx.measureText(lines.join('')).width;
  
  const rad = Math.abs((rotation * Math.PI) / 180);
  const rotatedWidth = textWidth * Math.abs(Math.cos(rad)) + textHeight * Math.abs(Math.sin(rad));
  const rotatedHeight = textWidth * Math.abs(Math.sin(rad)) + textHeight * Math.abs(Math.cos(rad));
  
  const xStep = rotatedWidth + spacing * 2;
  const yStep = rotatedHeight + spacing * 2;
  
  for (let y = -rotatedHeight; y <= height + rotatedHeight; y += yStep) {
    for (let x = -rotatedWidth; x <= width + rotatedWidth; x += xStep) {
      drawRotatedText(ctx, lines, x, y, rotation, fontSize, lineHeight);
    }
  }
}

// 绘制对角线水印
function drawDiagonalWatermark(ctx, width, height, lines, rotation, fontSize, lineHeight) {
  const count = Math.max(3, Math.min(6, Math.ceil(Math.min(width, height) / (fontSize * 5))));
  
  for (let i = 0; i < count; i++) {
    const t = (i + 1) / (count + 1);
    const x = width * (0.12 + t * 0.76);
    const y = height * (0.12 + t * 0.76);
    drawRotatedText(ctx, lines, x, y, rotation, fontSize, lineHeight);
  }
}

// 绘制四角水印
function drawCornersWatermark(ctx, width, height, lines, rotation, fontSize, lineHeight, spacing) {
  const textHeight = lines.length * lineHeight;
  const textWidth = ctx.measureText(lines.join('')).width;
  
  const marginX = textWidth / 2 + spacing;
  const marginY = textHeight / 2 + spacing;
  
  const positions = [
    { x: marginX, y: marginY },
    { x: width - marginX, y: marginY },
    { x: marginX, y: height - marginY },
    { x: width - marginX, y: height - marginY }
  ];
  
  positions.forEach(pos => drawRotatedText(ctx, lines, pos.x, pos.y, rotation, fontSize, lineHeight));
}

// 绘制页眉/页脚框
function drawHeaderFooterBox(ctx, width, height, lines, position, fontSize, lineHeight, bgColor, bgAlpha) {
  const textHeight = lines.length * lineHeight;
  const paddingY = 20;
  const barHeight = textHeight + paddingY * 2;
  const barY = position === 'header' ? 0 : height - barHeight;
  
  // 绘制背景
  ctx.save();
  ctx.globalAlpha = bgAlpha;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, barY, width, barHeight);
  ctx.restore();
  
  // 绘制文字
  const centerY = barY + barHeight / 2;
  const topY = centerY - textHeight / 2;
  
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  
  lines.forEach((line, index) => {
    ctx.fillText(line, width / 2, topY + index * lineHeight);
  });
}

// 绘制自由定位水印
function drawFreeWatermark(ctx, width, height, lines, rotation, fontSize, lineHeight, freeX, freeY) {
  const x = width * freeX / 100;
  const y = height * freeY / 100;
  
  drawRotatedText(ctx, lines, x, y, rotation, fontSize, lineHeight);
  
  // 如果是拖拽模式，显示定位点
  if (elements.layoutMode.value === 'free') {
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255, 0, 0, 0.5)';
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

// 绘制旋转文字
function drawRotatedText(ctx, lines, x, y, rotation, fontSize, lineHeight) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((rotation * Math.PI) / 180);
  
  const textHeight = lines.length * lineHeight;
  const startY = -textHeight / 2;
  
  lines.forEach((line, index) => {
    ctx.fillText(line, 0, startY + index * lineHeight);
  });
  
  ctx.restore();
}

// 生成水印
async function generateWatermark() {
  if (!state.originalImage) {
    showStatus('请先上传图片', 'error');
    return;
  }
  
  state.isProcessing = true;
  elements.generateBtn.disabled = true;
  elements.generateBtn.innerHTML = '<span class="btn-icon">⏳</span> 处理中...';
  
  try {
    showStatus('正在生成水印...', 'info');
    
    // 模拟处理延迟
    await new Promise(resolve => setTimeout(resolve, 500));
    
    showStatus('水印生成成功！', 'success');
  } catch (error) {
    showStatus(`生成失败：${error.message}`, 'error');
  } finally {
    state.isProcessing = false;
    elements.generateBtn.disabled = false;
    elements.generateBtn.innerHTML = '<span class="btn-icon">✨</span> 生成水印';
  }
}

// 下载图片
function downloadImage() {
  if (!state.processedImage) {
    showStatus('没有可下载的图片', 'error');
    return;
  }
  
  const link = document.createElement('a');
  link.download = `watermarked-${Date.now()}.png`;
  link.href = state.processedImage;
  link.click();
  
  showStatus('图片已开始下载', 'success');
}

// 显示状态消息
function showStatus(message, type = 'info') {
  const el = elements.statusMessage;
  el.textContent = message;
  el.className = `status-message ${type}`;
  
  setTimeout(() => {
    el.className = 'status-message';
  }, 5000);
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', init);
