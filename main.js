// Three.js场景设置
let scene, camera, renderer;
let particleSystem;
let hands;
let cameraUtils;
let videoElement;
let currentModel = 'heart';
let particleColor = 0xff6b9d;
let particleCount = 2000;
let sensitivity = 1.0;
let lastHandDistance = 0;
let currentScale = 1.0;
let targetScale = 1.0;
let isInitialized = false;

// 初始化Three.js场景
function initThreeJS() {
    const container = document.getElementById('canvas-container');
    
    // 创建场景
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a0a);
    
    // 创建相机
    camera = new THREE.PerspectiveCamera(
        75,
        window.innerWidth / window.innerHeight,
        0.1,
        1000
    );
    camera.position.z = 5;
    
    // 创建渲染器
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    container.appendChild(renderer.domElement);
    
    // 添加环境光
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);
    
    // 添加点光源
    const pointLight = new THREE.PointLight(0xffffff, 1);
    pointLight.position.set(5, 5, 5);
    scene.add(pointLight);
    
    // 创建粒子系统
    createParticleSystem();
    
    // 重置缩放值
    currentScale = 1.0;
    targetScale = 1.0;
    
    // 窗口大小调整
    window.addEventListener('resize', onWindowResize);
}

// 创建粒子系统
function createParticleSystem() {
    if (particleSystem) {
        scene.remove(particleSystem);
        particleSystem.geometry.dispose();
        particleSystem.material.dispose();
    }
    
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);
    
    // 根据模型类型生成粒子位置
    const positionsArray = generateModelPositions(currentModel, particleCount);
    
    for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3;
        positions[i3] = positionsArray[i].x;
        positions[i3 + 1] = positionsArray[i].y;
        positions[i3 + 2] = positionsArray[i].z;
        
        // 颜色
        const color = new THREE.Color(particleColor);
        colors[i3] = color.r;
        colors[i3 + 1] = color.g;
        colors[i3 + 2] = color.b;
        
        // 大小
        sizes[i] = Math.random() * 0.05 + 0.02;
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    
    // 创建材质
    const material = new THREE.ShaderMaterial({
        uniforms: {
            time: { value: 0 },
            scale: { value: 1.0 }
        },
        vertexShader: `
            attribute float size;
            attribute vec3 color;
            varying vec3 vColor;
            uniform float time;
            uniform float scale;
            
            void main() {
                vColor = color;
                vec3 pos = position * scale;
                pos.y += sin(time * 2.0 + position.x * 2.0) * 0.1;
                vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
                gl_PointSize = size * (300.0 / -mvPosition.z);
                gl_Position = projectionMatrix * mvPosition;
            }
        `,
        fragmentShader: `
            varying vec3 vColor;
            
            void main() {
                float distanceToCenter = distance(gl_PointCoord, vec2(0.5));
                float alpha = 1.0 - smoothstep(0.0, 0.5, distanceToCenter);
                gl_FragColor = vec4(vColor, alpha);
            }
        `,
        transparent: true,
        vertexColors: true,
        blending: THREE.AdditiveBlending
    });
    
    particleSystem = new THREE.Points(geometry, material);
    scene.add(particleSystem);
}

// 生成不同模型的粒子位置
function generateModelPositions(modelType, count) {
    const positions = [];
    
    switch (modelType) {
        case 'heart':
            // 爱心形状
            for (let i = 0; i < count; i++) {
                const t = (i / count) * Math.PI * 2;
                const x = 16 * Math.pow(Math.sin(t), 3);
                const y = -(13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t));
                const z = (Math.random() - 0.5) * 0.5;
                positions.push(new THREE.Vector3(x * 0.1, y * 0.1, z));
            }
            break;
            
        case 'flower':
            // 花朵形状
            for (let i = 0; i < count; i++) {
                const t = (i / count) * Math.PI * 2 * 5;
                const r = 1 + 0.5 * Math.cos(5 * t);
                const x = r * Math.cos(t);
                const y = r * Math.sin(t);
                const z = (Math.random() - 0.5) * 0.3;
                positions.push(new THREE.Vector3(x, y, z));
            }
            break;
            
        case 'saturn':
            // 土星形状（带光环）
            const ringCount = Math.floor(count * 0.3);
            const planetCount = count - ringCount;
            
            // 行星主体
            for (let i = 0; i < planetCount; i++) {
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(2 * Math.random() - 1);
                const r = 0.5 + Math.random() * 0.3;
                const x = r * Math.sin(phi) * Math.cos(theta);
                const y = r * Math.sin(phi) * Math.sin(theta);
                const z = r * Math.cos(phi);
                positions.push(new THREE.Vector3(x, y, z));
            }
            
            // 光环
            for (let i = 0; i < ringCount; i++) {
                const angle = (i / ringCount) * Math.PI * 2;
                const radius = 0.8 + (Math.random() - 0.5) * 0.2;
                const x = radius * Math.cos(angle);
                const y = 0;
                const z = radius * Math.sin(angle);
                positions.push(new THREE.Vector3(x, y, z));
            }
            break;
            
        case 'buddha':
            // 佛像形状（简化版）
            for (let i = 0; i < count; i++) {
                const layer = Math.floor(i / (count / 10));
                const layerProgress = (i % (count / 10)) / (count / 10);
                const angle = layerProgress * Math.PI * 2;
                const radius = 0.3 + layer * 0.05;
                const y = (layer / 10 - 0.5) * 1.5;
                const x = radius * Math.cos(angle);
                const z = radius * Math.sin(angle);
                positions.push(new THREE.Vector3(x, y, z));
            }
            break;
            
        case 'firework':
            // 烟花形状
            for (let i = 0; i < count; i++) {
                const angle = (i / count) * Math.PI * 2 * 8;
                const radius = Math.random() * 1.5;
                const x = radius * Math.cos(angle);
                const y = radius * Math.sin(angle);
                const z = (Math.random() - 0.5) * 0.5;
                positions.push(new THREE.Vector3(x, y, z));
            }
            break;
            
        default:
            // 默认球形
            for (let i = 0; i < count; i++) {
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(2 * Math.random() - 1);
                const r = 1;
                const x = r * Math.sin(phi) * Math.cos(theta);
                const y = r * Math.sin(phi) * Math.sin(theta);
                const z = r * Math.cos(phi);
                positions.push(new THREE.Vector3(x, y, z));
            }
    }
    
    return positions;
}

// 初始化MediaPipe手势检测
function initHandTracking() {
    videoElement = document.getElementById('video');
    
    // 等待MediaPipe加载完成
    if (typeof Hands === 'undefined' || typeof Camera === 'undefined') {
        setTimeout(initHandTracking, 100);
        return;
    }
    
    try {
        hands = new Hands({
            locateFile: (file) => {
                return `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469404/${file}`;
            }
        });
        
        hands.setOptions({
            maxNumHands: 2,
            modelComplexity: 1,
            minDetectionConfidence: 0.5,
            minTrackingConfidence: 0.5
        });
        
        hands.onResults(onHandResults);
        
        const camera = new Camera(videoElement, {
            onFrame: async () => {
                await hands.send({ image: videoElement });
            },
            width: 640,
            height: 480
        });
        
        camera.start().then(() => {
            updateStatus('摄像头已启动，请将双手放在摄像头前', true);
            setTimeout(() => {
                document.getElementById('status').classList.add('hidden');
                isInitialized = true;
            }, 2000);
        }).catch((error) => {
            updateStatus('无法访问摄像头，请检查权限设置', false);
            console.error('Camera error:', error);
        });
    } catch (error) {
        console.error('Failed to initialize MediaPipe:', error);
        updateStatus('无法初始化手势检测，请刷新页面重试', false);
    }
}

// 处理手势检测结果
function onHandResults(results) {
    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
        // 没有检测到手势时，重置距离以便下次检测时重新初始化
        lastHandDistance = 0;
        return;
    }
    
    // 检测双手
    if (results.multiHandLandmarks.length >= 2) {
        const hand1 = results.multiHandLandmarks[0];
        const hand2 = results.multiHandLandmarks[1];
        
        // 计算双手拇指和食指之间的距离
        const thumb1 = hand1[4];
        const index1 = hand1[8];
        const thumb2 = hand2[4];
        const index2 = hand2[8];
        
        // 计算双手之间的距离
        const hand1Center = {
            x: hand1.reduce((sum, p) => sum + p.x, 0) / hand1.length,
            y: hand1.reduce((sum, p) => sum + p.y, 0) / hand1.length,
            z: hand1.reduce((sum, p) => sum + p.z, 0) / hand1.length
        };
        
        const hand2Center = {
            x: hand2.reduce((sum, p) => sum + p.x, 0) / hand2.length,
            y: hand2.reduce((sum, p) => sum + p.y, 0) / hand2.length,
            z: hand2.reduce((sum, p) => sum + p.z, 0) / hand2.length
        };
        
        const distance = Math.sqrt(
            Math.pow(hand1Center.x - hand2Center.x, 2) +
            Math.pow(hand1Center.y - hand2Center.y, 2) +
            Math.pow(hand1Center.z - hand2Center.z, 2)
        );
        
        // 计算缩放比例（双手张合）
        if (lastHandDistance > 0) {
            const distanceChange = distance - lastHandDistance;
            const scaleChange = distanceChange * sensitivity * 2;
            
            targetScale = Math.max(0.3, Math.min(2.0, targetScale + scaleChange));
        } else {
            // 初始化目标缩放值
            targetScale = 1.0;
        }
        
        lastHandDistance = distance;
    } else if (results.multiHandLandmarks.length === 1) {
        // 单手检测 - 使用拇指和食指的距离
        const hand = results.multiHandLandmarks[0];
        const thumb = hand[4];
        const index = hand[8];
        
        const distance = Math.sqrt(
            Math.pow(thumb.x - index.x, 2) +
            Math.pow(thumb.y - index.y, 2) +
            Math.pow(thumb.z - index.z, 2)
        );
        
        if (lastHandDistance > 0) {
            const distanceChange = distance - lastHandDistance;
            const scaleChange = distanceChange * sensitivity * 3;
            
            targetScale = Math.max(0.3, Math.min(2.0, targetScale + scaleChange));
        } else {
            // 初始化目标缩放值
            targetScale = 1.0;
        }
        
        lastHandDistance = distance;
    }
}

// 更新状态消息
function updateStatus(message, showLoader = true) {
    const statusEl = document.getElementById('status');
    const contentEl = statusEl.querySelector('.status-content');
    contentEl.innerHTML = `
        <p>${message}</p>
        ${showLoader ? '<div class="loading-spinner"></div>' : ''}
    `;
    statusEl.classList.remove('hidden');
}

// 窗口大小调整
function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// 动画循环
function animate() {
    requestAnimationFrame(animate);
    
    if (particleSystem && particleSystem.material) {
        particleSystem.material.uniforms.time.value += 0.01;
        particleSystem.rotation.y += 0.002;
        
        // 平滑插值缩放值
        currentScale += (targetScale - currentScale) * 0.1;
        particleSystem.material.uniforms.scale.value = currentScale;
    }
    
    renderer.render(scene, camera);
}

// UI事件监听
function setupUI() {
    // 模型选择
    document.querySelectorAll('.model-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.model-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentModel = btn.dataset.model;
            createParticleSystem();
        });
    });
    
    // 颜色选择器
    document.getElementById('color-picker').addEventListener('input', (e) => {
        particleColor = parseInt(e.target.value.replace('#', ''), 16);
        createParticleSystem();
    });
    
    // 粒子数量滑块
    const particleSlider = document.getElementById('particle-slider');
    particleSlider.addEventListener('input', (e) => {
        particleCount = parseInt(e.target.value);
        document.getElementById('particle-count').textContent = particleCount;
        createParticleSystem();
    });
    
    // 灵敏度滑块
    const sensitivitySlider = document.getElementById('sensitivity-slider');
    sensitivitySlider.addEventListener('input', (e) => {
        sensitivity = parseFloat(e.target.value);
        document.getElementById('sensitivity-value').textContent = sensitivity.toFixed(1);
    });
    
    // 面板折叠
    document.getElementById('toggle-panel').addEventListener('click', () => {
        document.querySelector('.control-panel').classList.toggle('collapsed');
        const btn = document.getElementById('toggle-panel');
        btn.textContent = btn.textContent === '−' ? '+' : '−';
    });
    
    // 全屏按钮
    document.getElementById('fullscreen-btn').addEventListener('click', () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(err => {
                console.error('无法进入全屏:', err);
            });
        } else {
            document.exitFullscreen();
        }
    });
    
    // 全屏状态变化
    document.addEventListener('fullscreenchange', () => {
        const btn = document.getElementById('fullscreen-btn');
        if (document.fullscreenElement) {
            btn.textContent = '退出全屏';
        } else {
            btn.textContent = '全屏显示';
        }
    });
}

// 初始化
function init() {
    initThreeJS();
    setupUI();
    initHandTracking();
    animate();
}

// 页面加载完成后初始化
window.addEventListener('load', init);
