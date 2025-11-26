import * as THREE from 'three'

export class CollectibleManager {
    constructor(scene, player) {
        this.scene = scene
        this.player = player
        this.collectibles = []
        this.spawnTimer = 0
        this.spawnInterval = 1.5 // Seconds
        this.collectedCount = 0
    }

    update(delta, speed) {
        this.spawnTimer += delta

        if (this.spawnTimer > this.spawnInterval) {
            this.spawnCollectible()
            this.spawnTimer = 0
        }

        // Move and rotate collectibles
        const moveDistance = speed * delta
        for (let i = this.collectibles.length - 1; i >= 0; i--) {
            const item = this.collectibles[i]
            item.position.z += moveDistance  // Move toward camera

            // Rotate animation
            item.rotation.y += 3 * delta

            // Remove if passed camera
            if (item.position.z > 10) {
                this.scene.remove(item)
                this.collectibles.splice(i, 1)
            }
        }
    }

    spawnCollectible() {
        // Create a Ring (Torus) - Sonic Style
        const geometry = new THREE.TorusGeometry(0.3, 0.05, 8, 16)
        const material = new THREE.MeshStandardMaterial({
            color: 0xFFD700, // Gold
            metalness: 1.0,
            roughness: 0.1,
            emissive: 0xFFD700,
            emissiveIntensity: 0.5
        })

        const coin = new THREE.Mesh(geometry, material)

        // Rotate to face camera initially
        coin.rotation.y = Math.PI / 2

        // Random height (Ground or Jump height)
        const isHigh = Math.random() > 0.5
        const yPos = isHigh ? 2.5 : 1.0

        const lanes = [-3, 0, 3]
        const xPos = lanes[Math.floor(Math.random() * lanes.length)]
        coin.position.set(xPos, yPos, -50)
        coin.castShadow = true

        this.scene.add(coin)
        this.collectibles.push(coin)
    }

    checkCollection(player) {
        const playerBox = new THREE.Box3().setFromObject(player.mesh)
        let collectedAmount = 0

        for (let i = this.collectibles.length - 1; i >= 0; i--) {
            const item = this.collectibles[i]
            const itemBox = new THREE.Box3().setFromObject(item)

            if (playerBox.intersectsBox(itemBox)) {
                // Collected!
                this.scene.remove(item)
                this.collectibles.splice(i, 1)
                this.collectedCount++
                collectedAmount += 10 // Each coin worth 10 points
            }
        }
        return collectedAmount
    }

    reset() {
        this.collectibles.forEach(item => {
            this.scene.remove(item)
        })
        this.collectibles = []
        this.spawnTimer = 0
        this.collectedCount = 0
    }
}
