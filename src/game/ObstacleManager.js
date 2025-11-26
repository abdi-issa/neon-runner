import * as THREE from 'three'

export class ObstacleManager {
    constructor(scene, player) {
        this.scene = scene
        this.player = player
        this.obstacles = []
        this.spawnTimer = 0
        this.spawnInterval = 2 // Seconds
    }

    update(delta, speed) {
        this.spawnTimer += delta

        // Adjust spawn interval based on speed to keep difficulty consistent or harder
        const currentInterval = Math.max(0.5, 2 - (speed - 10) * 0.05)

        if (this.spawnTimer > currentInterval) {
            this.spawnObstacle()
            this.spawnTimer = 0
        }

        // Move obstacles
        const moveDistance = speed * delta
        for (let i = this.obstacles.length - 1; i >= 0; i--) {
            const obstacle = this.obstacles[i]
            obstacle.position.z += moveDistance  // Move toward camera (from -50 toward 0 and beyond)

            // Remove if passed camera (moved past player)
            if (obstacle.position.z > 10) {
                this.scene.remove(obstacle)
                this.obstacles.splice(i, 1)
            }
        }
    }

    spawnObstacle() {
        const type = Math.random()
        if (type > 0.7) {
            this.spawnFlyingObstacle()
        } else {
            this.spawnGroundObstacle()
        }
    }

    spawnGroundObstacle() {
        const geometry = new THREE.BoxGeometry(1, 1, 1)
        const material = new THREE.MeshStandardMaterial({ color: 0xff0000, emissive: 0xff0000, emissiveIntensity: 0.5 })
        const obstacle = new THREE.Mesh(geometry, material)

        const lanes = [-3, 0, 3]
        const xPos = lanes[Math.floor(Math.random() * lanes.length)]
        obstacle.position.set(xPos, 0.5, -50)
        obstacle.castShadow = true

        this.scene.add(obstacle)
        this.obstacles.push(obstacle)
    }

    spawnFlyingObstacle() {
        // Drone/Mine
        const geometry = new THREE.SphereGeometry(0.4, 8, 8)
        const material = new THREE.MeshStandardMaterial({ color: 0xffaa00, emissive: 0xffaa00, emissiveIntensity: 0.8 })
        const obstacle = new THREE.Mesh(geometry, material)

        // Add spikes
        const spikeGeo = new THREE.ConeGeometry(0.1, 0.4, 4)
        const spikeMat = new THREE.MeshStandardMaterial({ color: 0x888888 })

        const positions = [
            { x: 0, y: 0.4, z: 0, rx: 0, rz: 0 },
            { x: 0, y: -0.4, z: 0, rx: Math.PI, rz: 0 },
            { x: 0.4, y: 0, z: 0, rx: 0, rz: -Math.PI / 2 },
            { x: -0.4, y: 0, z: 0, rx: 0, rz: Math.PI / 2 },
            { x: 0, y: 0, z: 0.4, rx: Math.PI / 2, rz: 0 },
            { x: 0, y: 0, z: -0.4, rx: -Math.PI / 2, rz: 0 }
        ]

        positions.forEach(pos => {
            const spike = new THREE.Mesh(spikeGeo, spikeMat)
            spike.position.set(pos.x, pos.y, pos.z)
            spike.rotation.x = pos.rx
            spike.rotation.z = pos.rz
            obstacle.add(spike)
        })

        // Head height (Player is ~1.5 tall jumping, head is at 1.0 standing)
        // If player jumps, they hit Y=1.5-2.0. 
        // If standing, head is at 1.0.
        // Flying obstacle should be avoidable by NOT jumping (so high enough to jump into, but maybe low enough to hit head if jumping?)
        // Actually, "Flying" usually means you can run under it.
        // Player height is ~1.0 (Body 0.6 + Head 0.4).
        // If obstacle is at Y=1.5, player runs under (Head top is ~1.2).
        // If player jumps, they go up to Y=3.0+.
        // So Y=1.5 is perfect for "Don't Jump".

        const lanes = [-3, 0, 3]
        const xPos = lanes[Math.floor(Math.random() * lanes.length)]
        obstacle.position.set(xPos, 1.5, -50)
        obstacle.castShadow = true

        this.scene.add(obstacle)
        this.obstacles.push(obstacle)
    }

    checkCollision(player) {
        const playerBox = new THREE.Box3().setFromObject(player.mesh)
        // Shrink player box slightly for more forgiving collision
        playerBox.min.x += 0.2
        playerBox.min.y += 0.2
        playerBox.min.z += 0.2
        playerBox.max.x -= 0.2
        playerBox.max.y -= 0.2
        playerBox.max.z -= 0.2

        for (const obstacle of this.obstacles) {
            const obstacleBox = new THREE.Box3().setFromObject(obstacle)
            // Shrink obstacle box slightly too
            obstacleBox.min.x += 0.1
            obstacleBox.min.y += 0.1
            obstacleBox.min.z += 0.1
            obstacleBox.max.x -= 0.1
            obstacleBox.max.y -= 0.1
            obstacleBox.max.z -= 0.1

            if (playerBox.intersectsBox(obstacleBox)) {
                return true
            }
        }
        return false
    }

    removeObstacle(index) {
        const obstacle = this.obstacles[index]
        this.scene.remove(obstacle)
        this.obstacles.splice(index, 1)
    }

    reset() {
        this.obstacles.forEach(obstacle => {
            this.scene.remove(obstacle)
        })
        this.obstacles = []
        this.spawnTimer = 0
    }
}
