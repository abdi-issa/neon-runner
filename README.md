# Neon Runner 2025: Retro Modern Edition

A high-octane, synthwave-infused 2.5D endless runner that blends modern graphics with retro gaming nostalgia. Inspired by classics like *Mega Man* and *Sonic the Hedgehog*, this game features high-speed action, boss battles, and a vibrant cyberpunk aesthetic.

![Neon Runner Gameplay](https://via.placeholder.com/800x450?text=Neon+Runner+2025)

## 🕹️ Gameplay & Features

### **Retro Modern 2025 Upgrade**
Experience the ultimate throwback with cutting-edge web technology:

*   **🏃 High-Speed Action**: Run through a procedurally generated neon city with parallax scrolling backgrounds.
*   **🌀 Sonic-Style Movement**:
    *   **Double Jump & Spin**: Press Jump twice to perform a spin attack.
    *   **Speed Lines**: Feel the rush with dynamic speed effects.
    *   **Rings**: Collect spinning golden rings for points.
*   **🔫 Mega Man-Style Combat**:
    *   **Blaster**: Press `F` to shoot energy pellets at obstacles and enemies.
    *   **Super Charge**: Hold `F` to charge up a massive shot that deals 5x damage!
    *   **Boss Battles**: Face off against the **Mini Boss** (at 1500 score) and the massive **Big Boss** (at 3000 score).
*   **❤️ Health & Lives System**:
    *   **HP Meter**: Watch your health bar! Taking damage reduces HP.
    *   **Lives**: You start with 3 lives. If HP hits 0, you lose a life but keep running.
    *   **Invulnerability**: Flash briefly after taking a hit to recover.
*   **🤖 Enemy System**:
    *   **Robots**: Dodge or destroy approaching enemy drones.
    *   **Bosses**: Bullet-sponge bosses that require strategy and charged shots to defeat.
*   **📺 Holographic UI**:
    *   A futuristic HUD displaying Health, Weapon Charge, Score, High Score, and Combo count.
    *   Digital glitch effects when taking damage.

### **Core Mechanics**
*   **Endless World**: The game gets faster and harder as you survive longer.
*   **Power-ups**:
    *   **Shield**: Protects you from one hit.
    *   **Magnet**: Automatically attracts nearby rings.
*   **Progression**:
    *   **Shop**: Spend collected rings to upgrade your power-up duration and range.
    *   **Leaderboard**: Track your top 5 high scores locally.
*   **Settings**: Customize Music and SFX volume, or toggle Bloom effects.

## 🎮 Controls

| Action | Keyboard | Mobile |
| :--- | :--- | :--- |
| **Move Left/Right** | `Arrow Left` / `Arrow Right` | - |
| **Jump** | `Space` or `Arrow Up` | Swipe Up / Tap |
| **Double Jump** | Press Jump while in air | Tap again in air |
| **Slide** | `Arrow Down` | Swipe Down |
| **Shoot** | `F` (Tap) | - |
| **Charge Shot** | `F` (Hold & Release) | - |
| **Pause** | `P` | - |

## 🚀 Getting Started

### Prerequisites
*   Node.js installed on your machine.

### Installation
1.  Clone the repository:
    ```bash
    git clone <repository-url>
    cd neon-runner
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Start the development server:
    ```bash
    npm run dev
    ```
4.  Open your browser and navigate to `http://localhost:5173`.

## �️ Technologies Used

*   **Three.js**: For 3D rendering, lighting, and scene management.
*   **Vite**: For lightning-fast development and bundling.
*   **Vanilla JavaScript**: Core game logic and state management.
*   **CSS3**: Holographic UI styling and animations.
*   **Post-Processing**: UnrealBloomPass and GlitchPass for visual flair.

## 🚢 Deployment

The project is pre-configured for easy deployment on **Vercel** or **Netlify**.

### Manual Build
To create a production build:
```bash
npm run build
```
The output will be in the `dist` folder.

## 📝 License

This project is open-source and available under the MIT License.
