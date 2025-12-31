<template>
  <div ref="earthContainer" class="earth-container"></div>
</template>

<script>
import * as THREE from 'three';

export default {
  name: 'Earth3D',
  data() {
    return {
      scene: null,
      camera: null,
      renderer: null,
      earth: null,
      atmosphere: null,
      stars: null,
      globalParticles: null, // 全局环绕粒子
      arcParticles: [],      // 轨迹粒子
      animationId: null,
      scaleAnimationId: null,
      currentScale: 0.1,
      targetScale: 1.2,
      cameraZ: 15,
      targetCameraZ: 3,
      spriteTexture: null,
      clock: null,
      // 环形轨道组
      orbitalRings: [],
      ringGroup: null,
      // 新增：居中控制相关
      cameraTarget: new THREE.Vector3(0, 0, 0),
      // 大气呼吸效果
      atmosphereIntensity: 1.0
    };
  },
  mounted() {
    this.initEarth();
    this.animateEarth();
    this.startScaleAnimation();
  },
  beforeDestroy() {
    cancelAnimationFrame(this.animationId);
    clearInterval(this.scaleAnimationId);
    if (this.renderer) {
      this.renderer.dispose();
    }
    window.removeEventListener('resize', this.handleResize);
  },
  methods: {
    initEarth() {
      // 场景与相机（优化居中逻辑）
      this.scene = new THREE.Scene();
      const container = this.$refs.earthContainer;
      const width = container.clientWidth || container.offsetWidth || window.innerWidth;
      const height = container.clientHeight || container.offsetHeight || window.innerHeight;
      
      // 相机参数优化（保证居中）
      this.camera = new THREE.PerspectiveCamera(
        45,
        width / height,
        0.1,
        1000
      );
      // 初始相机位置（保证地球始终朝向中心）
      this.camera.position.set(0, 1.5, this.cameraZ);
      this.camera.lookAt(this.cameraTarget); // 锁定目标点为原点

      // 渲染器（优化抗锯齿+透明背景，启用更真实的色彩映射）
      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance"
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.setSize(width, height);
      this.renderer.setClearColor(0x000000, 0);
      // 更真实的色彩与伽马/色调映射
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      if (THREE.ACESFilmicToneMapping) {
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.0;
      }
      this.$refs.earthContainer.appendChild(this.renderer.domElement);

      // 地球主体（优化纹理+居中锚点）
      const geometry = new THREE.SphereGeometry(1, 128, 128);
      // const loader = new THREE.TextureLoader();
      // 使用程序生成的纹理或颜色代替本地图片（避免加载失败）
      const earthTexture = this.createEarthTexture();
      const normalTexture = this.createNormalTexture();
      this.spriteTexture = new THREE.CanvasTexture(this.createSpriteCanvas());

      // 使用标准 PBR 材质，并把纹理同时作为 emissiveMap 来实现发光边缘效果（视频风格）
      const material = new THREE.MeshStandardMaterial({
        map: earthTexture,
        emissiveMap: earthTexture, // 利用同一张贴图中高亮部分作为发光来源
        emissive: new THREE.Color(0x00f0ee), // 青绿色发光
        emissiveIntensity: 1.1,
        normalMap: normalTexture,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughness: 0.6,
        metalness: 0.05
      });

      this.earth = new THREE.Mesh(geometry, material);
      this.earth.scale.set(this.currentScale, this.currentScale, this.currentScale);
      this.earth.rotation.z = 0.15;
      // 确保地球锚点在原点（绝对居中）
      this.earth.position.set(0, 0, 0);
      this.scene.add(this.earth);

      // 大气发光层（增加呼吸效果）
      const atmVertex = `
        varying vec3 vNormal;
        uniform float uIntensity;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `;
      const atmFragment = `
        varying vec3 vNormal;
        uniform float uIntensity;
        void main() {
          float intensity = pow(0.6 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.0) * uIntensity;
          // 更偏青绿色的发光，匹配视频视觉
          vec3 glow = vec3(0.0, 1.0, 0.85) * intensity;
          gl_FragColor = vec4(glow, intensity * 0.9);
        }
      `;
      const atmosphereMaterial = new THREE.ShaderMaterial({
        uniforms: {
          uIntensity: { value: this.atmosphereIntensity }
        },
        vertexShader: atmVertex,
        fragmentShader: atmFragment,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false
      });
      this.atmosphere = new THREE.Mesh(new THREE.SphereGeometry(1.05, 128, 128), atmosphereMaterial);
      this.earth.add(this.atmosphere);

      // 环绕光晕（优化透明度+范围）
      const haloMaterial = new THREE.MeshBasicMaterial({
        color: new THREE.Color(0x00f0ee),
        transparent: true,
        opacity: 0.12,
        blending: THREE.AdditiveBlending,
        side: THREE.FrontSide,
        depthWrite: false
      });
      const halo = new THREE.Mesh(new THREE.SphereGeometry(1.35, 64, 64), haloMaterial);
      this.earth.add(halo);

      // 创建环形轨道（仿图片中的多层发光环）
      this.createOrbitalRings();

      // 光源优化（更真实的光影）
      const ambientLight = new THREE.AmbientLight(0x222222, 0.6);
      this.scene.add(ambientLight);
      
      const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
      dirLight.position.set(5, 3, 5);
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.width = 2048;
      dirLight.shadow.mapSize.height = 2048;
      this.scene.add(dirLight);
      
      // 补光（避免地球背面过暗）
      const fillLight = new THREE.DirectionalLight(0x4488ff, 0.4);
      fillLight.position.set(-5, -2, -5);
      this.scene.add(fillLight);

      // 星空背景
      this.createStarfield();
      this.clock = new THREE.Clock();

      // 创建粒子系统（增强动态效果）
      this.createGlobalSurroundParticles();
      this.createGlobalArcParticles();

      window.addEventListener('resize', this.handleResize);
    },

    // 创建多层发光环绕（环为扭曲/椭圆形，带时间脉动）
    createOrbitalRings() {
      this.ringGroup = new THREE.Group();
      const baseRadius = 1.28;
      const ringCount = 5;
      for (let i = 0; i < ringCount; i++) {
        const radius = baseRadius + i * 0.04 + (Math.random() * 0.02 - 0.01);
        const tube = 0.01 + Math.random() * 0.01;
        const radialSegments = 200;
        const tubularSegments = 8;
        const geom = new THREE.TorusGeometry(radius, tube, tubularSegments, radialSegments);

        // 稍微拉伸一下得到椭圆效果
        const scaleX = 1.0 + (Math.random() * 0.08 - 0.04);
        const scaleY = 1.0 + (Math.random() * 0.12 - 0.06);
        geom.applyMatrix4(new THREE.Matrix4().makeScale(scaleX, scaleY, 1.0));

        const ringColor = new THREE.Color().setHSL(0.48 + Math.random() * 0.04, 0.9, 0.6);

        const mat = new THREE.ShaderMaterial({
          uniforms: {
            uTime: { value: 0 },
            uColor: { value: ringColor }
          },
          vertexShader: `
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: `
            uniform float uTime;
            uniform vec3 uColor;
            varying vec2 vUv;
            void main() {
              // 横向条纹与脉动
              float stripe = smoothstep(0.48, 0.5, abs(vUv.y - 0.5));
              float pulse = 0.45 + 0.55 * (0.5 + 0.5 * sin(uTime * 2.0 + vUv.x * 12.0));
              float alpha = (1.0 - stripe) * pulse;
              // 弱化边缘
              float edge = smoothstep(0.0, 0.12, length(vUv - vec2(0.5, 0.5)));
              alpha *= 1.0 - edge;
              gl_FragColor = vec4(uColor, alpha * 0.9);
            }
          `,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide
        });

        const mesh = new THREE.Mesh(geom, mat);
        // 随机倾斜角度，制造多层错落感
        mesh.rotation.x = (Math.random() * 0.6 - 0.3);
        mesh.rotation.y = (Math.random() * 2.0 - 1.0);
        mesh.rotation.z = 0;
        mesh.renderOrder = 2;
        mesh.userData = { speed: 0.02 + Math.random() * 0.06, baseScale: 1.0 + Math.random() * 0.02 };

        this.ringGroup.add(mesh);
        this.orbitalRings.push(mesh);
      }

      // 将环组作为地球的子对象，以便跟随地球整体旋转
      this.earth.add(this.ringGroup);
    },

    // 创建地球纹理
    createEarthTexture() {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');

      // 创建地球的基础颜色渐变
      const gradient = ctx.createLinearGradient(0, 0, 0, 256);
      gradient.addColorStop(0, '#2E8B57'); // 海绿色
      gradient.addColorStop(0.3, '#228B22'); // 森林绿
      gradient.addColorStop(0.7, '#32CD32'); // 石灰绿
      gradient.addColorStop(1, '#006400'); // 深绿

      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 512, 256);

      // 添加一些随机的陆地斑块
      ctx.fillStyle = '#8FBC8F';
      for (let i = 0; i < 50; i++) {
        const x = Math.random() * 512;
        const y = Math.random() * 256;
        const size = Math.random() * 30 + 10;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
      }

      return new THREE.CanvasTexture(canvas);
    },

    // 创建法线纹理
    createNormalTexture() {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');

      // 创建简单的法线贴图（主要是平面）
      const imageData = ctx.createImageData(512, 256);
      for (let i = 0; i < imageData.data.length; i += 4) {
        imageData.data[i] = 128;     // R
        imageData.data[i + 1] = 128; // G
        imageData.data[i + 2] = 255; // B
        imageData.data[i + 3] = 255; // A
      }
      ctx.putImageData(imageData, 0, 0);

      return new THREE.CanvasTexture(canvas);
    },

    // 创建软边粒子纹理（增强发光效果）
    createSpriteCanvas() {
      const size = 128;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      gradient.addColorStop(0, 'rgba(255,255,255,1)');
      gradient.addColorStop(0.2, 'rgba(180,255,220,0.95)');
      gradient.addColorStop(0.4, 'rgba(100,230,180,0.8)');
      gradient.addColorStop(0.7, 'rgba(50,200,150,0.4)');
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, size, size);
      return canvas;
    },

    // 生成随机球面坐标（全地球分布）
    getRandomSpherePoint(radius = 1.02) {
      const lat = Math.random() * 180 - 90;
      const lon = Math.random() * 360 - 180;
      
      const phi = (90 - lat) * (Math.PI / 180);
      const theta = (lon + 180) * (Math.PI / 180);
      const x = -radius * Math.sin(phi) * Math.cos(theta);
      const z = radius * Math.sin(phi) * Math.sin(theta);
      const y = radius * Math.cos(phi);
      
      return new THREE.Vector3(x, y, z);
    },

    // 创建全地球环绕的静态粒子（增强密度+呼吸效果）
    createGlobalSurroundParticles() {
      const particleCount = 1200; // 增加粒子数量
      const positions = new Float32Array(particleCount * 3);
      const sizes = new Float32Array(particleCount);
      const colors = new Float32Array(particleCount * 3);

      for (let i = 0; i < particleCount; i++) {
        const point = this.getRandomSpherePoint(1.015);
        positions[i * 3] = point.x;
        positions[i * 3 + 1] = point.y;
        positions[i * 3 + 2] = point.z;

        // 粒子大小（增加波动范围）
        sizes[i] = 0.03 + Math.random() * 0.05;

        // 更丰富的颜色渐变（青绿色系）
        const hue = 0.45 + Math.random() * 0.1; // 固定青绿色调
        const saturation = 0.8 + Math.random() * 0.2;
        const lightness = 0.5 + Math.random() * 0.3;
        const color = new THREE.Color().setHSL(hue, saturation, lightness);
        colors[i * 3] = color.r;
        colors[i * 3 + 1] = color.g;
        colors[i * 3 + 2] = color.b;
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const material = new THREE.ShaderMaterial({
        uniforms: {
          spriteTexture: { value: this.spriteTexture },
          uTime: { value: 0 }
        },
        vertexShader: `
          attribute float size;
          attribute vec3 color;
          varying vec3 vColor;
          uniform float uTime;
          void main() {
            vColor = color;
            // 粒子轻微浮动
            vec3 offset = vec3(
              sin(position.x * 8.0 + uTime * 1.2) * 0.005,
              cos(position.y * 6.0 + uTime * 1.5) * 0.005,
              sin(position.z * 7.0 + uTime * 1.1) * 0.005
            );
            vec4 mvPosition = modelViewMatrix * vec4(position + offset, 1.0);
            gl_PointSize = size * (12.0 / -mvPosition.z); // 优化透视缩放
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: `
          uniform sampler2D spriteTexture;
          varying vec3 vColor;
          void main() {
            vec4 texColor = texture2D(spriteTexture, gl_PointCoord);
            gl_FragColor = vec4(vColor * texColor.rgb, texColor.a * 0.9);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });

      this.globalParticles = new THREE.Points(geometry, material);
      this.earth.add(this.globalParticles);
    },

    // 创建跨半球的轨迹粒子流（增强动态速度+亮度）
    createGlobalArcParticles() {
      // 增加轨迹数量
      for (let i = 0; i < 18; i++) {
        const from = this.getRandomSpherePoint(1.02);
        const to = this.getRandomSpherePoint(1.02);
        
        // 优化轨迹曲线（更自然的弧度）
        const mid = from.clone().add(to).multiplyScalar(0.5);
        mid.normalize().multiplyScalar(1.25 + Math.random() * 0.1);
        const curve = new THREE.CatmullRomCurve3([from, mid, to], false, 'catmullrom');

        // 增加粒子数量
        const particleCount = 40;
        const positions = new Float32Array(particleCount * 3);
        const ts = new Float32Array(particleCount);
        const speeds = new Float32Array(particleCount);
        
        for (let j = 0; j < particleCount; j++) {
          ts[j] = Math.random();
          // 随机速度（增加动态感）
          speeds[j] = 0.2 + Math.random() * 0.8;
          const p = curve.getPoint(ts[j] % 1);
          positions[j * 3] = p.x;
          positions[j * 3 + 1] = p.y;
          positions[j * 3 + 2] = p.z;
        }

        const particleGeo = new THREE.BufferGeometry();
        particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        particleGeo.setAttribute('aT', new THREE.BufferAttribute(ts, 1));
        particleGeo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

        // 粒子材质（更亮的颜色）
        const particleMat = new THREE.PointsMaterial({
          size: 0.05,
          map: this.spriteTexture,
          color: new THREE.Color(0x9bffd8),
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          sizeAttenuation: true,
          emissive: new THREE.Color(0x1af089),
          emissiveIntensity: 0.3
        });

        const particles = new THREE.Points(particleGeo, particleMat);
        this.earth.add(particles);

        // 优化轨迹虚线
        const linePoints = curve.getPoints(150);
        const lineGeo = new THREE.BufferGeometry().setFromPoints(linePoints);
        const lineMat = new THREE.LineDashedMaterial({
          color: new THREE.Color(0x3affa8),
          dashSize: 0.04,
          gapSize: 0.08,
          linewidth: 1,
          transparent: true,
          opacity: 0.8,
          blending: THREE.AdditiveBlending
        });
        const line = new THREE.Line(lineGeo, lineMat);
        line.computeLineDistances();
        this.earth.add(line);

        this.arcParticles.push({ curve, particles, ts, speeds, line, lineMat });
      }
    },

    // 创建星空背景（增强深度）
    createStarfield() {
      const starGeo = new THREE.BufferGeometry();
      const starCount = 1500;
      const positions = new Float32Array(starCount * 3);
      const sizes = new Float32Array(starCount);
      
      for (let i = 0; i < starCount; i++) {
        const r = 80 + Math.random() * 60;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos((Math.random() * 2) - 1);
        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
        positions[i * 3 + 2] = r * Math.cos(phi);
        // 随机星星大小
        sizes[i] = 0.3 + Math.random() * 0.8;
      }
      
      starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      starGeo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
      
      const starMat = new THREE.ShaderMaterial({
        uniforms: {
          spriteTexture: { value: this.spriteTexture },
          uTime: { value: 0 }
        },
        vertexShader: `
          attribute float size;
          uniform float uTime;
          void main() {
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = size * (15.0 / -mvPosition.z);
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: `
          uniform sampler2D spriteTexture;
          void main() {
            vec4 texColor = texture2D(spriteTexture, gl_PointCoord);
            gl_FragColor = vec4(1.0, 1.0, 1.0, texColor.a * 0.8);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      
      this.stars = new THREE.Points(starGeo, starMat);
      this.scene.add(this.stars);
    },

    // 缩放动画（修复居中问题）
    startScaleAnimation() {
      const duration = 5000;
      const frames = duration / 16;
      const scaleStep = (this.targetScale - this.currentScale) / frames;
      const cameraStartZ = this.cameraZ;
      const cameraStep = (this.targetCameraZ - cameraStartZ) / frames;
      let count = 0;

      this.scaleAnimationId = setInterval(() => {
        if (count++ >= frames) {
          clearInterval(this.scaleAnimationId);
          return;
        }
        // 更新缩放
        this.currentScale += scaleStep;
        this.earth.scale.set(this.currentScale, this.currentScale, this.currentScale);
        // 更新相机位置（始终朝向原点）
        this.camera.position.z = cameraStartZ + cameraStep * count;
        this.camera.lookAt(this.cameraTarget); // 强制看向中心
        this.camera.updateProjectionMatrix();
      }, 16);
    },

    // 核心动画（增强动态效果）
    animateEarth() {
      this.animationId = requestAnimationFrame(this.animateEarth);
      const time = Date.now() * 0.001;
      const delta = this.clock.getDelta();
      
      // 地球旋转（顺滑速度）
      this.earth.rotation.y += 0.0018; 
      this.earth.rotation.x += 0.0004;

      // 星空旋转
      if (this.stars) {
        this.stars.rotation.y += 0.0003;
        // 星空材质时间更新
        if (this.stars.material.uniforms) {
          this.stars.material.uniforms.uTime.value = time;
        }
      }

      // 大气呼吸效果
      this.atmosphereIntensity = 0.8 + Math.sin(time * 0.8) * 0.4;
      if (this.atmosphere.material.uniforms) {
        this.atmosphere.material.uniforms.uIntensity.value = this.atmosphereIntensity;
      }

      // 全局粒子呼吸+浮动
      if (this.globalParticles) {
        const sizes = this.globalParticles.geometry.attributes.size.array;
        for (let i = 0; i < sizes.length; i++) {
          sizes[i] = 0.03 + Math.random() * 0.05 + Math.sin(time * 1.5 + i) * 0.015;
        }
        this.globalParticles.geometry.attributes.size.needsUpdate = true;
        // 更新粒子时间uniform
        if (this.globalParticles.material.uniforms) {
          this.globalParticles.material.uniforms.uTime.value = time;
        }
      }

      // 轨迹粒子流移动（加快速度）
      this.arcParticles.forEach((arc) => {
        const positions = arc.particles.geometry.attributes.position.array;
        for (let i = 0; i < arc.ts.length; i++) {
          arc.ts[i] = (arc.ts[i] + arc.speeds[i] * delta * 0.4) % 1; // 加快粒子速度
          const p = arc.curve.getPoint(arc.ts[i]);
          positions[i * 3] = p.x;
          positions[i * 3 + 1] = p.y;
          positions[i * 3 + 2] = p.z;
        }
        arc.particles.geometry.attributes.position.needsUpdate = true;

        // 轨迹虚线流动（加快速度）
        if (arc.line && arc.line.material) {
          arc.line.material.dashOffset -= delta * 0.5;
        }
      });

      // 环形轨道动画（旋转与脉动）
      if (this.orbitalRings && this.orbitalRings.length) {
        this.orbitalRings.forEach((ring, idx) => {
          const speed = (ring.userData && ring.userData.speed) ? ring.userData.speed : 0.03;
          ring.rotation.z += speed * delta * (0.6 + idx * 0.08);
          if (ring.material && ring.material.uniforms) {
            ring.material.uniforms.uTime.value = time + idx * 0.25;
          }
        });
        if (this.ringGroup) {
          this.ringGroup.rotation.y += 0.0006;
        }
      }

      // 强制相机看向中心（关键：修复居中问题）
      this.camera.lookAt(this.cameraTarget);
      this.renderer.render(this.scene, this.camera);
    },

    // 窗口自适应（保证居中）
    handleResize() {
      const container = this.$refs.earthContainer;
      if (!container) return;

      const width = container.clientWidth || container.offsetWidth || window.innerWidth;
      const height = container.clientHeight || container.offsetHeight || window.innerHeight;

      if (width > 0 && height > 0) {
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
        // 自适应后强制看向中心
        this.camera.lookAt(this.cameraTarget);
      }
    }
  }
};
</script>

<style scoped>
.earth-container {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 5;
  overflow: hidden;
  /* 确保容器定位正确 */
  transform: translateZ(0);
  perspective: 1000px;
}

/* 修复可能的滚动条问题 */
body {
  margin: 0;
  padding: 0;
  overflow: hidden;
  /* 深色背景以匹配视频视觉风格 */
  background: #020814;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

/* 在容器上增加轻微模糊与暗角（视觉层） */
.earth-container::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(ellipse at center, rgba(0,0,0,0) 40%, rgba(0,0,0,0.45) 100%);
  mix-blend-mode: multiply;
}
</style>