import * as THREE from 'three'
import { World } from './World.js'
import { Player } from './Player.js'
import { ObstacleManager } from './ObstacleManager.js'
import { CollectibleManager } from './CollectibleManager.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { GlitchPass } from 'three/addons/postprocessing/GlitchPass.js'
import { ProjectileManager } from './ProjectileManager.js'
import { EnemyManager } from './EnemyManager.js'
import { ParticleSystem } from './ParticleSystem.js'
import { AudioManager } from './AudioManager.js'
import { PowerUpManager } from './PowerUpManager.js'

export class GameManager {
    constructor(container) {
        this.container = container
        this.scene = new THREE.Scene()
        this.scene.background = new THREE.Color(0x050510) // Dark Night
        this.scene.fog = new THREE.Fog(0x050510, 20, 60) // Dark Fog

        this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000)
        // Side view: Position X to the side, looking at Z axis
        this.camera.position.set(15, 5, 5) // Slightly higher and angled
        this.camera.lookAt(0, 2, 0)

        this.renderer = new THREE.WebGLRenderer({ antialias: true })
        this.renderer.setSize(window.innerWidth, window.innerHeight)
        this.renderer.shadowMap.enabled = true
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap // Softer shadows
        this.container.appendChild(this.renderer.domElement)

        // Post-processing
        this.composer = new EffectComposer(this.renderer)
        const renderPass = new RenderPass(this.scene, this.camera)
        this.composer.addPass(renderPass)

        const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.5, 0.4, 0.85)
        bloomPass.threshold = 0.5 // Only very bright things glow
        bloomPass.strength = 0.8 // Reduced from 2.0
        bloomPass.radius = 0.5
        bloomPass.radius = 0.5
        this.composer.addPass(bloomPass)

        this.glitchPass = new GlitchPass()
        this.glitchPass.enabled = false // Only enable on hit
        this.composer.addPass(this.glitchPass)

        // Lights
        const ambientLight = new THREE.HemisphereLight(0xffffff, 0x000000, 0.4) // Dimmer ambient
        this.scene.add(ambientLight)

        const dirLight = new THREE.DirectionalLight(0xffffff, 0.5) // Reduced directional intensity
        dirLight.position.set(20, 20, 10)
        dirLight.castShadow = true
        dirLight.shadow.mapSize.width = 2048
        dirLight.shadow.mapSize.height = 2048
        dirLight.shadow.camera.near = 0.1
        dirLight.shadow.camera.far = 50
        dirLight.shadow.camera.left = -20
        dirLight.shadow.camera.right = 20
        dirLight.shadow.camera.top = 20
        dirLight.shadow.camera.bottom = -20
        this.scene.add(dirLight)

        // Game Components
        this.world = new World(this.scene)
        this.player = new Player(this.scene)
        this.obstacleManager = new ObstacleManager(this.scene, this.player)
        this.collectibleManager = new CollectibleManager(this.scene, this.player)
        this.powerUpManager = new PowerUpManager(this.scene)
        this.projectileManager = new ProjectileManager(this.scene)
        this.enemyManager = new EnemyManager(this.scene, this.player)
        this.particleSystem = new ParticleSystem(this.scene)
        this.audioManager = new AudioManager()
        this.powerUpManager = new PowerUpManager(this.scene, this.player)

        // State
        this.isRunning = false
        this.isPaused = false
        this.score = 0
        this.highScore = localStorage.getItem('highScore') || 0
        this.speed = 10
        this.cameraShake = 0
        this.comboCount = 0
        this.lastCoinTime = 0
        this.clock = new THREE.Clock()

        // UI Elements
        this.scoreDisplay = document.getElementById('score-display')
        this.healthBar = document.getElementById('health-bar')
        this.weaponBar = document.getElementById('weapon-bar')
        this.livesDisplay = document.getElementById('lives-count')

        this.startScreen = document.getElementById('start-screen')
        this.gameOverScreen = document.getElementById('game-over-screen')
        this.pauseMenu = document.getElementById('pause-menu')
        this.settingsMenu = document.getElementById('settings-menu')
        this.shopMenu = document.getElementById('shop-menu')
        this.leaderboardMenu = document.getElementById('leaderboard-menu')
        this.finalScoreDisplay = document.getElementById('final-score')
        this.tutorialOverlay = document.getElementById('tutorial-overlay')

        // Settings State
        this.settings = {
            musicVolume: parseFloat(localStorage.getItem('musicVolume')) || 0.5,
            sfxVolume: parseFloat(localStorage.getItem('sfxVolume')) || 0.5,
            bloomEnabled: localStorage.getItem('bloomEnabled') !== 'false'
        }

        // Progression State
        this.totalCoins = parseInt(localStorage.getItem('totalCoins')) || 0
        this.upgrades = JSON.parse(localStorage.getItem('upgrades')) || {
            shieldDuration: 0, // Level 0
            magnetRange: 0     // Level 0
        }
        this.leaderboard = JSON.parse(localStorage.getItem('leaderboard')) || []

        // Apply initial settings
        this.bloomPass = this.composer.passes.find(pass => pass instanceof UnrealBloomPass)
        if (this.bloomPass) this.bloomPass.enabled = this.settings.bloomEnabled

        // Initialize Audio Volume (Need to wait for audio context, but can set properties)
        // AudioManager needs update to handle volume setting

        this.initSettingsUI()
        this.initShopUI()
        this.initLeaderboardUI()

        // Add High Score Display
        this.highScoreDisplay = document.getElementById('high-score-display')
        this.highScoreDisplay.textContent = `High Score: ${Math.floor(this.highScore)}`

        // Power-up UI
        this.powerUpDisplay = document.getElementById('power-up-display')

        // Combo UI
        this.comboDisplay = document.getElementById('combo-display')
        this.comboDisplay.textContent = '' // Clear initial text

        this.bindEvents()
        this.animate()
    }

    initSettingsUI() {
        const musicSlider = document.getElementById('music-volume')
        const sfxSlider = document.getElementById('sfx-volume')
        const bloomToggle = document.getElementById('bloom-toggle')

        musicSlider.value = this.settings.musicVolume
        sfxSlider.value = this.settings.sfxVolume
        bloomToggle.checked = this.settings.bloomEnabled

        musicSlider.addEventListener('input', (e) => {
            this.settings.musicVolume = parseFloat(e.target.value)
            this.audioManager.setMusicVolume(this.settings.musicVolume)
            localStorage.setItem('musicVolume', this.settings.musicVolume)
        })

        sfxSlider.addEventListener('input', (e) => {
            this.settings.sfxVolume = parseFloat(e.target.value)
            this.audioManager.setSFXVolume(this.settings.sfxVolume)
            localStorage.setItem('sfxVolume', this.settings.sfxVolume)
        })

        bloomToggle.addEventListener('change', (e) => {
            this.settings.bloomEnabled = e.target.checked
            if (this.bloomPass) this.bloomPass.enabled = this.settings.bloomEnabled
            localStorage.setItem('bloomEnabled', this.settings.bloomEnabled)
        })

        document.getElementById('settings-btn').addEventListener('click', () => {
            this.pauseMenu.classList.add('hidden')
            this.settingsMenu.classList.remove('hidden')
        })

        document.getElementById('close-settings-btn').addEventListener('click', () => {
            this.settingsMenu.classList.add('hidden')
            this.pauseMenu.classList.remove('hidden')
        })
    }

    initShopUI() {
        const updateShopUI = () => {
            document.getElementById('coin-balance').textContent = `Coins: ${this.totalCoins}`
            // Update button states/prices if needed
        }

        document.getElementById('shop-btn').addEventListener('click', () => {
            this.startScreen.classList.add('hidden')
            this.shopMenu.classList.remove('hidden')
            updateShopUI()
        })

        document.getElementById('close-shop-btn').addEventListener('click', () => {
            this.shopMenu.classList.add('hidden')
            this.startScreen.classList.remove('hidden')
        })

        document.getElementById('buy-shield-upgrade').addEventListener('click', () => {
            if (this.totalCoins >= 50) {
                this.totalCoins -= 50
                this.upgrades.shieldDuration++
                this.saveProgression()
                updateShopUI()
                this.audioManager.playCollect() // Feedback
            }
        })

        document.getElementById('buy-magnet-upgrade').addEventListener('click', () => {
            if (this.totalCoins >= 50) {
                this.totalCoins -= 50
                this.upgrades.magnetRange++
                this.saveProgression()
                updateShopUI()
                this.audioManager.playCollect() // Feedback
            }
        })
    }

    initLeaderboardUI() {
        const updateLeaderboardUI = () => {
            const list = document.getElementById('leaderboard-list')
            list.innerHTML = ''
            this.leaderboard.slice(0, 5).forEach((entry, index) => {
                const li = document.createElement('li')
                li.innerHTML = `<span>${index + 1}. ${entry.date}</span> <span>${Math.floor(entry.score)}</span>`
                list.appendChild(li)
            })
        }

        document.getElementById('leaderboard-btn').addEventListener('click', () => {
            this.startScreen.classList.add('hidden')
            this.leaderboardMenu.classList.remove('hidden')
            updateLeaderboardUI()
        })

        document.getElementById('close-leaderboard-btn').addEventListener('click', () => {
            this.leaderboardMenu.classList.add('hidden')
            this.startScreen.classList.remove('hidden')
        })
    }

    saveProgression() {
        localStorage.setItem('totalCoins', this.totalCoins)
        localStorage.setItem('upgrades', JSON.stringify(this.upgrades))
        localStorage.setItem('leaderboard', JSON.stringify(this.leaderboard))
    }

    bindEvents() {
        document.getElementById('start-btn').addEventListener('click', () => this.startGame())
        document.getElementById('restart-btn').addEventListener('click', () => this.resetGame())
        document.getElementById('resume-btn').addEventListener('click', () => this.togglePause())

        window.addEventListener('keydown', (e) => {
            if (e.code === 'Space' || e.code === 'ArrowUp') {
                if (this.isRunning) {
                    this.player.jump()
                    this.audioManager.playJump()
                } else if (!this.startScreen.classList.contains('hidden') && !this.gameOverScreen.classList.contains('visible')) {
                    this.startGame()
                }
            } else if (e.code === 'ArrowDown') {
                if (this.isRunning && !this.isPaused) {
                    this.player.slide()
                }
            } else if (e.code === 'ArrowLeft') {
                if (this.isRunning && !this.isPaused) {
                    this.player.moveLeft()
                }
            } else if (e.code === 'ArrowRight') {
                if (this.isRunning && !this.isPaused) {
                    this.player.moveRight()
                }
            } else if (e.code === 'KeyP') {
                if (this.isRunning || this.isPaused) {
                    this.togglePause()
                }
            } else if (e.code === 'KeyF') {
                if (this.isRunning && !this.isPaused) {
                    this.player.startCharge()
                }
            }
        })

        window.addEventListener('keyup', (e) => {
            if (e.code === 'KeyF') {
                if (this.isRunning && !this.isPaused) {
                    const chargeLevel = this.player.releaseCharge()
                    this.player.shoot()
                    this.projectileManager.shoot(this.player.mesh.position, chargeLevel)

                    if (chargeLevel === 2) {
                        this.audioManager.playJump() // Needs a bigger sound
                    } else {
                        this.audioManager.playJump()
                    }
                }
            }
        })

        // Touch Controls (Swipe)
        this.touchStartY = 0
        this.touchEndY = 0

        window.addEventListener('touchstart', (e) => {
            this.touchStartY = e.changedTouches[0].screenY

            // Also handle tap to start game if on start screen
            if (!this.startScreen.classList.contains('hidden') && !this.gameOverScreen.classList.contains('visible') && this.shopMenu.classList.contains('hidden') && this.leaderboardMenu.classList.contains('hidden')) {
                this.startGame()
            }
        })

        window.addEventListener('touchend', (e) => {
            this.touchEndY = e.changedTouches[0].screenY
            this.handleSwipe()
        })
    }

    handleSwipe() {
        if (!this.isRunning || this.isPaused) return

        const swipeDistance = this.touchStartY - this.touchEndY
        const threshold = 50

        if (swipeDistance > threshold) {
            // Swipe Up
            this.player.jump()
            this.audioManager.playJump()
        } else if (swipeDistance < -threshold) {
            // Swipe Down
            this.player.slide()
        } else {
            // Tap (Treat as Jump)
            this.player.jump()
            this.audioManager.playJump()
        }
    }

    startGame() {
        this.isRunning = true
        this.isPaused = false
        this.startScreen.classList.add('hidden')
        this.pauseMenu.classList.add('hidden')
        this.settingsMenu.classList.add('hidden')
        this.tutorialOverlay.style.opacity = '0' // Hide tutorial after start
        this.score = 0
        this.speed = 10
        this.clock.start()
        this.audioManager.resumeContext()
        // Start music if not already playing (simple check)
        if (!this.musicStarted) {
            this.audioManager.startMusic()
            this.audioManager.setMusicVolume(this.settings.musicVolume) // Apply volume
            this.musicStarted = true
        }
        this.audioManager.setSFXVolume(this.settings.sfxVolume) // Apply SFX volume

        this.comboCount = 0
        this.lastCoinTime = 0
        this.comboDisplay.style.opacity = '0'
        this.comboDisplay.style.transform = 'scale(0.8)'
    }

    resetGame() {
        this.gameOverScreen.classList.remove('visible')
        this.startScreen.classList.remove('hidden')
        this.player.reset()
        this.obstacleManager.reset()
        this.collectibleManager.reset()
        this.powerUpManager.reset()
        this.world.reset()
        this.score = 0
        this.scoreDisplay.textContent = 'Score: 0'
        this.powerUpDisplay.textContent = ''
        this.comboCount = 0
        this.lastCoinTime = 0
        this.comboDisplay.style.opacity = '0'
        this.comboDisplay.style.transform = 'scale(0.8)'
        this.comboDisplay.style.opacity = '0'
        this.comboDisplay.style.transform = 'scale(0.8)'
        this.isRunning = false
        this.isPaused = false
        this.pauseMenu.classList.add('hidden')
        this.settingsMenu.classList.add('hidden')
        this.tutorialOverlay.style.opacity = '0.8' // Show tutorial again
    }

    togglePause() {
        if (!this.isRunning && !this.isPaused) return // Can't pause if not running

        // If in settings, close settings first
        if (!this.settingsMenu.classList.contains('hidden')) {
            this.settingsMenu.classList.add('hidden')
            this.pauseMenu.classList.remove('hidden')
            return
        }

        this.isPaused = !this.isPaused

        if (this.isPaused) {
            this.pauseMenu.classList.remove('hidden')
            this.clock.stop()
            this.audioManager.context.suspend()
        } else {
            this.pauseMenu.classList.add('hidden')
            this.clock.start()
            this.audioManager.context.resume()
        }
    }

    gameOver() {
        this.isRunning = false
        this.audioManager.playCrash()
        this.gameOverScreen.classList.add('visible')
        this.finalScoreDisplay.textContent = `Score: ${Math.floor(this.score)}`

        // Update High Score
        if (this.score > this.highScore) {
            this.highScore = this.score
            localStorage.setItem('highScore', this.highScore)
            this.highScoreDisplay.textContent = `High Score: ${Math.floor(this.highScore)}`
        }

        // Update Leaderboard
        this.leaderboard.push({
            score: this.score,
            date: new Date().toLocaleDateString()
        })
        this.leaderboard.sort((a, b) => b.score - a.score)
        this.saveProgression()
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight
        this.camera.updateProjectionMatrix()
        this.renderer.setSize(window.innerWidth, window.innerHeight)
        this.composer.setSize(window.innerWidth, window.innerHeight)
    }

    handlePlayerDeath() {
        this.player.lives--
        this.updateHUD()

        if (this.player.lives > 0) {
            // Respawn / Continue
            this.player.health = this.player.maxHealth
            this.player.triggerInvulnerability()
            this.shakeCamera(1.0)
            // Maybe slow down game briefly?
        } else {
            // Game Over
            this.gameOver()
        }
    }

    updateHUD() {
        // Health
        const hpPercent = (this.player.health / this.player.maxHealth) * 100
        this.healthBar.style.height = `${hpPercent}%`

        // Weapon Charge
        let chargePercent = 0
        if (this.player.isCharging) {
            chargePercent = Math.min(100, (this.player.chargeTime / 1.5) * 100)
        }
        this.weaponBar.style.height = `${chargePercent}%`

        // Lives
        this.livesDisplay.textContent = this.player.lives
    }

    shakeCamera(intensity) {
        this.cameraShake = intensity
    }

    triggerGlitch() {
        this.glitchPass.enabled = true
        setTimeout(() => {
            this.glitchPass.enabled = false
        }, 500)
    }

    showCombo(count) {
        this.comboDisplay.textContent = `COMBO x${count}!`
        this.comboDisplay.style.opacity = '1'
        this.comboDisplay.style.transform = 'scale(1.2)'
        clearTimeout(this.comboTimeout)
        this.comboTimeout = setTimeout(() => {
            this.comboDisplay.style.opacity = '0'
            this.comboDisplay.style.transform = 'scale(0.8)'
        }, 1000)
    }

    updateUI() {
        this.scoreDisplay.textContent = `Score: ${Math.floor(this.score)}`

        let statusText = ''
        if (this.powerUpManager.activePowerUps.shield) {
            statusText += 'SHIELD ACTIVE '
            this.player.setShield(true)
        } else {
            this.player.setShield(false)
        }
        if (this.powerUpManager.activePowerUps.magnet) statusText += `MAGNET (${Math.ceil(this.powerUpManager.timers.magnet)}s)`
        this.powerUpDisplay.textContent = statusText
    }

    animate() {
        requestAnimationFrame(() => this.animate())

        const delta = this.clock.getDelta()

        this.projectileManager.update(delta)

        if (this.isRunning && !this.isPaused) {
            this.score += this.speed * delta
            // Increase speed over time
            this.speed += delta * 0.1

            this.world.update(delta, this.speed)
            this.world.updateBiome(this.score, delta)

            this.player.update(delta)
            this.obstacleManager.update(delta, this.speed)
            this.collectibleManager.update(delta, this.speed)
            this.particleSystem.update(delta)
            this.powerUpManager.update(delta, this.speed, this.collectibleManager.collectibles)
            this.projectileManager.update(delta)
            this.enemyManager.update(delta, this.speed)

            // Boss Triggers
            if (this.score > 1500 && this.score < 1600 && !this.enemyManager.boss) {
                this.enemyManager.spawnBoss('mini')
            } else if (this.score > 3000 && this.score < 3100 && !this.enemyManager.boss) {
                this.enemyManager.spawnBoss('big')
            }

            // Speed Lines Effect (Sonic Style)
            if (this.speed > 15 && Math.random() > 0.8) {
                this.particleSystem.emitSpeedLines(this.player.mesh.position)
            }

            // 3. Player vs Obstacles
            const playerBox = new THREE.Box3().setFromObject(this.player.mesh)
            // Shrink player box slightly
            playerBox.expandByScalar(-0.2)

            for (let i = 0; i < this.obstacleManager.obstacles.length; i++) {
                const obstacle = this.obstacleManager.obstacles[i]
                const obstacleBox = new THREE.Box3().setFromObject(obstacle)

                if (playerBox.intersectsBox(obstacleBox)) {
                    if (this.player.takeDamage(2)) { // Obstacles deal 2 damage
                        this.shakeCamera(0.5)
                        this.triggerGlitch()
                        this.audioManager.playCrash()

                        if (this.player.health <= 0) {
                            this.handlePlayerDeath()
                        }
                    }
                }
            }

            // 4. Player vs Enemies (Body check)
            for (let i = 0; i < this.enemyManager.enemies.length; i++) {
                const enemy = this.enemyManager.enemies[i]
                const enemyBox = new THREE.Box3().setFromObject(enemy)

                if (playerBox.intersectsBox(enemyBox)) {
                    if (this.player.takeDamage(1)) { // Enemies deal 1 damage on contact
                        this.shakeCamera(0.3)
                        this.triggerGlitch()
                        this.audioManager.playCrash()

                        if (this.player.health <= 0) {
                            this.handlePlayerDeath()
                        }
                    }
                }
            }

            // Update UI
            this.updateHUD()

            // Slide Particles
            if (this.player.isSliding) {
                // Emit dust at feet
                this.particleSystem.emit(
                    new THREE.Vector3(0, 0.1, 0),
                    2,
                    0xaaaaaa
                )
            }

            // Apply camera shake
            if (this.cameraShake > 0) {
                this.camera.position.x = 15 + Math.random() * this.cameraShake * 2 - this.cameraShake
                this.camera.position.y = 5 + Math.random() * this.cameraShake * 2 - this.cameraShake
                this.camera.lookAt(0, 2, 0)
                this.cameraShake -= delta * 2; // Decay shake
                if (this.cameraShake < 0) this.cameraShake = 0;
            } else {
                this.camera.position.set(15, 5, 5) // Reset to original position if no shake
                this.camera.lookAt(0, 2, 0)
            }

            // Check collectibles
            const collectedAmount = this.collectibleManager.checkCollection(this.player)
            if (collectedAmount > 0) {
                this.score += collectedAmount
                this.totalCoins += collectedAmount // Add to wallet
                this.saveProgression() // Save coins immediately
                this.particleSystem.emit(this.player.mesh.position, 20, 0xffd700)
                this.audioManager.playCollect()

                // Combo Logic
                const now = Date.now()
                if (now - this.lastCoinTime < 1000) { // Collected within 1 second
                    this.comboCount++
                    if (this.comboCount > 1) {
                        this.showCombo(this.comboCount)
                    }
                } else {
                    this.comboCount = 1
                }
                this.lastCoinTime = now
            }

            // Check power-ups
            const powerUpType = this.powerUpManager.checkCollision(this.player)
            if (powerUpType) {
                this.audioManager.playCollect() // Reuse collect sound for now
                this.particleSystem.emit(this.player.mesh.position, 30, powerUpType === 'shield' ? 0x00ffff : 0xff00ff)
            }

            this.updateUI()
        }

        this.composer.render()
    }
}
