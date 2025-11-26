import * as THREE from 'three'

export class PowerUpManager {
    constructor(scene, player) {
        this.scene = scene
        this.player = player
        this.powerUps = []
        this.spawnTimer = 0
        this.spawnInterval = 10 // Seconds (rare)

        this.activePowerUps = {
            shield: false,
            magnet: false
        }

        this.timers = {
            magnet: 0
        }
    }

    update(delta, speed, collectibles) {
        this.spawnTimer += delta

        if (this.spawnTimer > this.spawnInterval) {
            this.spawnPowerUp()
            this.spawnTimer = 0
        }

        // Move power-ups
        const moveDistance = speed * delta
        for (let i = this.powerUps.length - 1; i >= 0; i--) {
            const item = this.powerUps[i]
            item.position.z += moveDistance  // Move toward camera

            // Rotate
            item.rotation.y += 2 * delta
            item.rotation.x += 1 * delta

            // Remove if passed camera
            if (item.position.z > 10) {
                this.scene.remove(item)
                this.powerUps.splice(i, 1)
            }
        }

        // Handle Active Power-ups
        if (this.activePowerUps.magnet) {
            this.timers.magnet -= delta
            if (this.timers.magnet <= 0) {
                this.activePowerUps.magnet = false
            } else {
                // Magnet Logic: Pull collectibles
                collectibles.forEach(coin => {
                    const dist = this.player.mesh.position.distanceTo(coin.position)
                    if (dist < 10) {
                        const dir = new THREE.Vector3().subVectors(this.player.mesh.position, coin.position).normalize()
                        coin.position.addScaledVector(dir, 15 * delta) // Move fast towards player
                    }
                })
            }
        }
    }

    spawnPowerUp() {
        const type = Math.random() > 0.5 ? 'shield' : 'magnet'
        let geometry, material, color

        if (type === 'shield') {
            geometry = new THREE.IcosahedronGeometry(0.3)
            color = 0x00ffff // Cyan
        } else {
            geometry = new THREE.TorusGeometry(0.2, 0.1, 8, 16)
            color = 0xff00ff // Magenta
        }

        material = new THREE.MeshStandardMaterial({
            color: color,
            emissive: color,
            emissiveIntensity: 0.5
        })

        const powerUp = new THREE.Mesh(geometry, material)
        powerUp.userData.type = type

        // Spawn at random height
        const yPos = Math.random() > 0.5 ? 2.5 : 1.0
        const lanes = [-3, 0, 3]
        const xPos = lanes[Math.floor(Math.random() * lanes.length)]
        powerUp.position.set(xPos, yPos, -50)
        powerUp.castShadow = true

        this.scene.add(powerUp)
        this.powerUps.push(powerUp)
    }

    checkCollision(player) {
        const playerBox = new THREE.Box3().setFromObject(player.mesh)

        for (let i = this.powerUps.length - 1; i >= 0; i--) {
            const item = this.powerUps[i]
            const itemBox = new THREE.Box3().setFromObject(item)

            if (playerBox.intersectsBox(itemBox)) {
                this.activatePowerUp(item.userData.type)
                this.scene.remove(item)
                this.powerUps.splice(i, 1)
                return item.userData.type
            }
        }
        return null
    }

    activatePowerUp(type) {
        if (type === 'shield') {
            this.activePowerUps.shield = true
            // Visual indicator could be added here (e.g. sphere around player)
        } else if (type === 'magnet') {
            this.activePowerUps.magnet = true
            this.timers.magnet = 10 // 10 seconds
        }
    }

    useShield() {
        if (this.activePowerUps.shield) {
            this.activePowerUps.shield = false
            return true // Shield used
        }
        return false // No shield
    }

    reset() {
        this.powerUps.forEach(item => {
            this.scene.remove(item)
        })
        this.powerUps = []
        this.activePowerUps = { shield: false, magnet: false }
        this.spawnTimer = 0
    }
}
