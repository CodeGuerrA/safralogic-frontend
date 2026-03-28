# Design: Cena 3D de Partículas na Página de Login

**Data:** 2026-03-28
**Escopo:** Página de login (`index.html` + `css/login.css`)
**Stack:** HTML, CSS, JS, Bootstrap 5, Three.js via CDN

---

## Objetivo

Substituir a imagem de fundo estática do painel esquerdo da página de login por uma cena 3D interativa com partículas orgânicas (grãos/sementes flutuando), tornando a interface mais premium e moderna sem alterar a stack existente.

---

## Estrutura HTML

O `.login-bg-image` (div com background-image) é substituído por `<canvas id="login-3d-canvas">`. O overlay e o conteúdo de texto permanecem inalterados.

```
login-left-panel
├── <canvas id="login-3d-canvas">   ← novo, z-index: 1
├── .glass-overlay                  ← mantido, z-index: 2
└── .glass-content                  ← mantido, z-index: 3
```

Three.js é carregado via CDN antes do script da cena no `<head>`.

---

## Cena Three.js

**Câmera:** Perspectiva (`fov: 75`, posição `z: 5`), estática em posição.

**Partículas:**
- ~800 esferas (`SphereGeometry(0.03, 6, 6)`)
- Distribuídas aleatoriamente: `x: [-4, 4]`, `y: [-4, 4]`, `z: [-3, 1]`
- Cada partícula tem velocidade e fase de onda independentes
- Cores: dourado (`#F5A623`), verde-campo (`#4A7C59`), verde-claro (`#7DC97D`)

**Animação (por frame via requestAnimationFrame):**
- Flutuação sinusoidal no eixo Y
- Drift lento no eixo X (vento)
- Rotação suave da cena em Y (~0.0003 rad/frame)

**Interatividade:**
- Parallax de câmera no mousemove: deslocamento de `±0.3` unidades em X e Y conforme posição do cursor no painel esquerdo

**Performance:**
- `renderer.setPixelRatio(Math.min(devicePixelRatio, 2))`
- Listener de `resize` para reajustar aspect ratio da câmera e tamanho do renderer

---

## CSS

**Removido:** estilo de `.login-bg-image`

**Adicionado:** `#login-3d-canvas`
```css
position: absolute;
top: 0; left: 0;
width: 100%; height: 100%;
z-index: 1;
background: #0a1a0f;
```

**Ajustado:** `.glass-overlay` — gradiente adaptado ao fundo verde-escuro:
```css
background: linear-gradient(135deg, rgba(10, 26, 15, 0.5) 0%, rgba(10, 26, 15, 0.15) 100%);
```

---

## O que NÃO muda

- Painel direito (formulário de login)
- `.glass-content` e tipografia
- Qualquer outra página do sistema
- Demais arquivos CSS

---

## Arquivos afetados

| Arquivo | Mudança |
|---|---|
| `index.html` | Troca `.login-bg-image` por `<canvas>`, adiciona CDN Three.js e script da cena |
| `css/login.css` | Remove estilo `.login-bg-image`, adiciona `#login-3d-canvas`, ajusta `.glass-overlay` |
