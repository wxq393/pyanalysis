// 全局变量
let uploadedImages = [];
const MAX_IMAGES = 20; // 最大上传图片数
const MIN_IMAGES = 5;  // 最小上传图片数
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

// DOM元素
const pages = {
    home: document.getElementById('homePage'),
    upload: document.getElementById('uploadPage'),
    analyze: document.getElementById('analyzePage'),
    result: document.getElementById('resultPage')
};

const buttons = {
    start: document.getElementById('startBtn'),
    backToHome: document.getElementById('backToHome'),
    backToUpload: document.getElementById('backToUpload'),
    backToAnalyze: document.getElementById('backToAnalyze'),
    analyze: document.getElementById('analyzeBtn'),
    share: document.getElementById('shareBtn'),
    save: document.getElementById('saveBtn')
};

const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const previewArea = document.getElementById('previewArea');
const uploadCount = document.getElementById('uploadCount');
const resultContent = document.getElementById('resultContent');

// 页面切换函数
function showPage(pageName) {
    // 隐藏所有页面
    Object.values(pages).forEach(page => {
        page.classList.remove('active');
    });
    // 显示目标页面
    pages[pageName].classList.add('active');
}

// 初始化事件监听器
function initEventListeners() {
    // 首页按钮
    buttons.start.addEventListener('click', () => {
        showPage('upload');
    });

    // 返回按钮
    buttons.backToHome.addEventListener('click', () => {
        showPage('home');
        resetUpload();
    });

    buttons.backToUpload.addEventListener('click', () => {
        showPage('upload');
    });

    buttons.backToAnalyze.addEventListener('click', () => {
        showPage('analyze');
    });

    // 上传区域点击事件
    uploadArea.addEventListener('click', () => {
        fileInput.click();
    });

    // 文件选择事件
    fileInput.addEventListener('change', handleFileSelect);

    // 拖拽事件
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('dragover');
    });

    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('dragover');
    });

    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('dragover');
        const files = Array.from(e.dataTransfer.files);
        handleFiles(files);
    });

    // 分析按钮
    buttons.analyze.addEventListener('click', startAnalysis);

    // 分享和保存按钮
    buttons.share.addEventListener('click', shareReport);
    buttons.save.addEventListener('click', saveReport);
}

// 处理文件选择
function handleFileSelect(e) {
    const files = Array.from(e.target.files);
    handleFiles(files);
    // 清空文件输入，以便再次选择相同文件
    e.target.value = '';
}

// 处理文件上传
function handleFiles(files) {
    // 过滤有效的图片文件
    const validFiles = files.filter(file => {
        // 检查文件类型
        const isValidType = file.type === 'image/jpeg' || file.type === 'image/png' || file.type === 'image/webp';
        // 检查文件大小
        const isValidSize = file.size <= MAX_FILE_SIZE;
        // 检查是否超过最大上传数
        const isUnderLimit = uploadedImages.length < MAX_IMAGES;
        
        if (!isValidType) {
            showMessage('错误：请上传JPG、PNG或WEBP格式的图片', 'error');
        } else if (!isValidSize) {
            showMessage('错误：单张图片大小不能超过10MB', 'error');
        } else if (!isUnderLimit) {
            showMessage(`错误：最多只能上传${MAX_IMAGES}张图片`, 'error');
        }
        
        return isValidType && isValidSize && isUnderLimit;
    });

    // 处理有效文件
    validFiles.forEach(file => {
        if (uploadedImages.length < MAX_IMAGES) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const imageData = {
                    id: Date.now() + Math.random(),
                    file: file,
                    dataUrl: e.target.result
                };
                uploadedImages.push(imageData);
                renderPreview();
                updateUploadStats();
            };
            reader.readAsDataURL(file);
        }
    });
}

// 渲染图片预览
function renderPreview() {
    previewArea.innerHTML = '';
    
    uploadedImages.forEach((image, index) => {
        const previewItem = document.createElement('div');
        previewItem.className = 'preview-item';
        previewItem.dataset.id = image.id;
        
        const img = document.createElement('img');
        img.src = image.dataUrl;
        img.alt = `预览图 ${index + 1}`;
        
        const removeBtn = document.createElement('button');
        removeBtn.className = 'remove-btn';
        removeBtn.textContent = '×';
        removeBtn.addEventListener('click', () => removeImage(image.id));
        
        previewItem.appendChild(img);
        previewItem.appendChild(removeBtn);
        previewArea.appendChild(previewItem);
    });
}

// 删除图片
function removeImage(id) {
    uploadedImages = uploadedImages.filter(image => image.id !== id);
    renderPreview();
    updateUploadStats();
}

// 更新上传统计
function updateUploadStats() {
    uploadCount.textContent = uploadedImages.length;
    buttons.analyze.disabled = uploadedImages.length < MIN_IMAGES;
}

// 重置上传状态
function resetUpload() {
    uploadedImages = [];
    renderPreview();
    updateUploadStats();
    // 移除任何消息
    const existingMessage = document.querySelector('.error-message, .success-message');
    if (existingMessage) {
        existingMessage.remove();
    }
}

// 显示消息
function showMessage(text, type = 'error') {
    // 移除现有的消息
    const existingMessage = document.querySelector('.error-message, .success-message');
    if (existingMessage) {
        existingMessage.remove();
    }
    
    const messageDiv = document.createElement('div');
    messageDiv.className = type === 'error' ? 'error-message' : 'success-message';
    messageDiv.textContent = text;
    
    // 添加到上传页面的顶部
    pages.upload.querySelector('.container').insertBefore(messageDiv, uploadArea);
    
    // 3秒后自动移除
    setTimeout(() => {
        if (messageDiv.parentNode) {
            messageDiv.remove();
        }
    }, 3000);
}

// 开始分析
async function startAnalysis() {
    if (uploadedImages.length < MIN_IMAGES) {
        showMessage(`请至少上传${MIN_IMAGES}张图片`, 'error');
        return;
    }
    
    showPage('analyze');
    
    try {
        const result = await callDoubaoAPI();
        displayResult(result);
        showPage('result');
    } catch (error) {
        console.error('分析失败:', error);
        showMessage('分析失败，请稍后重试', 'error');
        showPage('upload');
    }
}

// 调用豆包大模型API
async function callDoubaoAPI() {
    // 注意：这里是模拟实现，实际使用时需要替换为真实的API调用
    // 真实API调用需要配置API Key和正确的endpoint
    
    // 模拟API延迟
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // 模拟分析结果
    return {
        personality: ['开朗活泼', '热爱生活', '有责任心', '喜欢分享', '注重细节'],
        interests: ['旅行', '美食', '摄影', '阅读', '健身'],
        lifestyle: '喜欢探索新事物，注重生活品质，善于发现生活中的美好瞬间',
        values: '重视人际关系，追求个人成长，享受当下生活',
        suggestions: [
            '从TA的兴趣爱好入手，比如聊旅行经历或美食推荐',
            '赞美TA的生活态度和分享的内容',
            '邀请TA一起参与户外活动，比如徒步或摄影',
            '展现你的细心和体贴，关注TA分享的细节',
            '保持积极乐观的态度，与TA的开朗性格相匹配'
        ],
        topics: [
            { title: '旅行经历', desc: '聊聊最近的旅行目的地和有趣的见闻' },
            { title: '美食探索', desc: '分享各自喜欢的美食和探店经历' },
            { title: '摄影技巧', desc: '交流摄影心得和喜欢的拍摄风格' },
            { title: '阅读推荐', desc: '分享最近读过的好书和感悟' },
            { title: '健身生活', desc: '聊聊健身习惯和保持健康的小技巧' },
            { title: '生活仪式感', desc: '讨论如何在平凡生活中创造小确幸' }
        ]
    };
    
    // 真实API调用示例（需要替换为实际实现）
    /*
    const apiKey = 'your-ark-api-key'; // 实际使用时从环境变量或配置中获取
    const endpoint = 'https://ark.cn-beijing.volces.com/api/v3/responses';
    
    // 准备请求数据
    const requestData = {
        model: 'doubao-seed-1.6-thinking',
        input: {
            // 实际实现时需要将图片转换为合适的格式
            // 可能需要先上传图片到服务器，获取URL后传递给API
        },
        thinking: {
            type: 'enabled'
        }
    };
    
    const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestData)
    });
    
    if (!response.ok) {
        throw new Error(`API调用失败: ${response.status}`);
    }
    
    return await response.json();
    */
}

// 显示分析结果
function displayResult(result) {
    resultContent.innerHTML = `
        <div class="result-section">
            <h3 class="section-title">👤 性格分析</h3>
            <div class="personality-tags">
                ${result.personality.map(tag => `<span class="tag">${tag}</span>`).join('')}
            </div>
        </div>
        
        <div class="result-section">
            <h3 class="section-title">🎯 兴趣爱好</h3>
            <ul class="interests-list">
                ${result.interests.map(interest => `<li>${interest}</li>`).join('')}
            </ul>
        </div>
        
        <div class="result-section">
            <h3 class="section-title">🏠 生活方式</h3>
            <p class="section-content">${result.lifestyle}</p>
        </div>
        
        <div class="result-section">
            <h3 class="section-title">💡 价值观倾向</h3>
            <p class="section-content">${result.values}</p>
        </div>
        
        <div class="result-section">
            <h3 class="section-title">💌 交友建议</h3>
            <ol class="suggestions-list">
                ${result.suggestions.map(suggestion => `<li>${suggestion}</li>`).join('')}
            </ol>
        </div>
        
        <div class="result-section">
            <h3 class="section-title">💬 推荐聊天话题</h3>
            <div class="topics-grid">
                ${result.topics.map(topic => `
                    <div class="topic-card">
                        <h4>${topic.title}</h4>
                        <p>${topic.desc}</p>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

// 分享报告
function shareReport() {
    // 实际实现时需要调用社交媒体分享API
    showMessage('分享功能开发中，敬请期待', 'error');
}

// 保存报告
function saveReport() {
    // 实际实现时需要将报告转换为可保存的格式（如PDF或图片）
    showMessage('保存功能开发中，敬请期待', 'error');
}

// 初始化应用
function initApp() {
    initEventListeners();
    showPage('home');
    updateUploadStats();
}

// 页面加载完成后初始化
window.addEventListener('DOMContentLoaded', initApp);