# Login 3D Particles Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Substituir o fundo estático do painel esquerdo do login por uma cena 3D interativa com partículas orgânicas (grãos/sementes flutuando) usando Three.js via CDN.

**Architecture:** Um `<canvas>` substitui a `div.login-bg-image`. O script `js/login-3d-scene.js` inicializa a cena Three.js com ~800 partículas esféricas coloridas, animação sinusoidal por frame e parallax de câmera no mousemove. O overlay e conteúdo de texto existentes permanecem inalterados.

**Tech Stack:** Three.js r160 via CDN (jsDelivr), HTML5 Canvas, CSS3, vanilla JS

---

### Task 1: Atualizar CSS — trocar `.login-bg-image` pelo canvas

**Files:**
- Modify: `css/login.css:19-29` (remover bloco `.login-bg-image`)
- Modify: `css/login.css:37-42` (atualizar `.glass-overlay`)

**Step 1: Remover o bloco `.login-bg-image`**

Em `css/login.css`, remova completamente as linhas 19–29:
```css
/* Estilização da imagem de fundo */
.login-bg-image {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-image: url('../assets/milho.jpg');
    background-size: cover;
    background-position: center;
    z-index: 1;
}
```

**Step 2: Adicionar estilo do canvas no lugar**

Logo após o bloco `.login-left-panel` (linha 16), adicione:
```css
/* Canvas 3D — substitui a imagem de fundo */
#login-3d-canvas {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: 1;
    background: #0a1a0f;
    display: block;
}
```

**Step 3: Atualizar `.glass-overlay` para combinar com fundo verde-escuro**

Substitua o `background` dentro de `.glass-overlay` (linha 38):
```css
/* antes */
background: linear-gradient(135deg, rgba(15, 23, 42, 0.4) 0%, rgba(15, 23, 42, 0.1) 100%);
/* depois */
background: linear-gradient(135deg, rgba(10, 26, 15, 0.5) 0%, rgba(10, 26, 15, 0.15) 100%);
```

**Step 4: Verificar no browser**

Abra `index.html` no browser. O painel esquerdo deve estar **todo verde-escuro sólido** (sem imagem, sem Three.js ainda). O texto "SafraLogic." deve estar visível e branco. O formulário à direita deve estar intacto.

**Step 5: Commit**

```bash
git add css/login.css
git commit -m "style: replace login bg image with 3D canvas styles"
```

---

### Task 2: Atualizar HTML — substituir div por canvas e adicionar CDN

**Files:**
- Modify: `index.html:33` (trocar a div)
- Modify: `index.html:9-18` (adicionar script Three.js no head)

**Step 1: Trocar `.login-bg-image` pelo canvas**

Em `index.html`, substitua a linha 33:
```html
<!-- antes -->
<div class="login-bg-image"></div>

<!-- depois -->
<canvas id="login-3d-canvas"></canvas>
```

**Step 2: Adicionar Three.js CDN no `<head>`**

Após a linha 18 (`<link href="css/login.css" rel="stylesheet">`), adicione:
```html
<!-- Three.js CDN -->
<script src="https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js"></script>
```

**Step 3: Adicionar o script da cena antes do fechamento do `<body>`**

Após a linha 133 (`<script src="js/scripts.js"></script>`), adicione:
```html
<!-- Cena 3D do Login -->
<script src="js/login-3d-scene.js"></script>
```

**Step 4: Verificar no browser**

Abra `index.html`. Abra o DevTools (F12) → Console. Não deve haver erros. O canvas deve estar verde-escuro. O Three.js deve ter carregado (verifique em DevTools → Network que `three.min.js` retornou 200).

**Step 5: Commit**

```bash
git add index.html
git commit -m "feat: add Three.js canvas to login left panel"
```

---

### Task 3: Criar a cena Three.js

**Files:**
- Create: `js/login-3d-scene.js`

**Step 1: Criar o arquivo com a estrutura básica da cena**

Crie `js/login-3d-scene.js` com o seguinte conteúdo completo:

```javascript
(function () {
  'use strict';

  var canvas = document.getElementById('login-3d-canvas');
  if (!canvas) return;

  // --- Renderer ---
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(canvas.offsetWidth, canvas.offsetHeight);

  // --- Scene & Camera ---
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(75, canvas.offsetWidth / canvas.offsetHeight, 0.1, 100);
  camera.position.z = 5;

  // --- Partículas ---
  var PARTICLE_COUNT = 800;
  var geometry = new THREE.SphereGeometry(0.03, 6, 6);
  var colors = [0xF5A623, 0x4A7C59, 0x7DC97D];
  var particles = [];

  for (var i = 0; i < PARTICLE_COUNT; i++) {
    var material = new THREE.MeshBasicMaterial({
      color: colors[i % colors.length]
    });
    var mesh = new THREE.Mesh(geometry, material);

    // Posição inicial aleatória
    mesh.position.x = (Math.random() - 0.5) * 8;
    mesh.position.y = (Math.random() - 0.5) * 8;
    mesh.position.z = (Math.random() - 0.5) * 4 - 1;

    // Dados de animação individuais
    mesh.userData.speed  = 0.0003 + Math.random() * 0.0005;
    mesh.userData.phase  = Math.random() * Math.PI * 2;
    mesh.userData.drift  = (Math.random() - 0.5) * 0.0002;
    mesh.userData.initX  = mesh.position.x;
    mesh.userData.initY  = mesh.position.y;

    scene.add(mesh);
    particles.push(mesh);
  }

  // --- Parallax no mouse ---
  var mouseX = 0;
  var mouseY = 0;
  var panel = canvas.parentElement;

  panel.addEventListener('mousemove', function (e) {
    var rect = panel.getBoundingClientRect();
    mouseX = ((e.clientX - rect.left) / rect.width  - 0.5) * 0.6;
    mouseY = ((e.clientY - rect.top)  / rect.height - 0.5) * 0.6;
  });

  panel.addEventListener('mouseleave', function () {
    mouseX = 0;
    mouseY = 0;
  });

  // --- Resize ---
  function onResize() {
    var w = canvas.offsetWidth;
    var h = canvas.offsetHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener('resize', onResize);

  // --- Loop de animação ---
  var clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);

    var elapsed = clock.getElapsedTime();

    // Animação de cada partícula
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      p.position.y = p.userData.initY + Math.sin(elapsed * p.userData.speed * 1000 + p.userData.phase) * 0.3;
      p.position.x = p.userData.initX + Math.cos(elapsed * p.userData.drift * 1000 + p.userData.phase) * 0.15;
    }

    // Rotação suave da cena
    scene.rotation.y += 0.0003;

    // Parallax da câmera
    camera.position.x += (mouseX - camera.position.x) * 0.05;
    camera.position.y += (-mouseY - camera.position.y) * 0.05;
    camera.lookAt(scene.position);

    renderer.render(scene, camera);
  }

  animate();
})();
```

**Step 2: Verificar no browser**

Abra `index.html`. O painel esquerdo deve mostrar a cena 3D com partículas coloridas flutuando. Mova o mouse pelo painel — a câmera deve se deslocar levemente. Redimensione a janela — o canvas deve se ajustar. DevTools → Console não deve ter erros.

**Step 3: Checklist de qualidade visual**
- [ ] Partículas visíveis (douradas, verdes-escuras e verdes-claras)
- [ ] Movimento suave e orgânico (sem saltos ou teleports)
- [ ] Parallax perceptível mas sutil ao mover o mouse
- [ ] Texto "SafraLogic." branco e legível sobre a cena
- [ ] Formulário de login à direita intacto
- [ ] Nenhum erro no console

**Step 4: Commit**

```bash
git add js/login-3d-scene.js
git commit -m "feat: implement Three.js organic particle scene on login page"
```

---

### Task 4: Limpeza e ajustes finais

**Files:**
- Modify: `css/login.css` (apenas se necessário após verificação visual)

**Step 1: Verificar opacidade do overlay**

Se o texto do painel esquerdo estiver difícil de ler, aumente a opacidade do `.glass-overlay`. Ajuste o primeiro valor `rgba(10, 26, 15, X)` entre `0.4` e `0.7` conforme necessário.

**Step 2: Verificar performance em dispositivos lentos**

Se perceber queda de FPS, reduza `PARTICLE_COUNT` de `800` para `500` em `js/login-3d-scene.js`.

**Step 3: Commit final (somente se houve ajustes)**

```bash
git add css/login.css js/login-3d-scene.js
git commit -m "style: fine-tune login 3D scene opacity and particle count"
```
