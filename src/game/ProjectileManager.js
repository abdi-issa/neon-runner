import * as THREE from 'three'

export class ProjectileManager {
    constructor(scene) {
        this.scene = scene
        this.projectiles = []
        this.speed = 40
    }

    shoot(startPosition, chargeLevel = 0) {
        // Create a blaster shot (Lemon/Pellet shape)
        let size = 0.2
        let color = 0xffff00 // Yellow
        let damage = 1

        if (chargeLevel === 2) {
            size = 0.8 // Huge
            color = 0xff00ff // Purple
            damage = 5
        } else if (chargeLevel === 1) {
            size = 0.4
            color = 0x00ffff // Blue
            damage = 2
        }

        const geometry = new THREE.SphereGeometry(size, 8, 8)
        geometry.scale(1.5, 1, 1) // Elongate it
        const material = new THREE.MeshBasicMaterial({ color: color }) // Yellow lemon shot
        const projectile = new THREE.Mesh(geometry, material)

        projectile.position.copy(startPosition)
        projectile.position.y += 0.5 // Adjust height to arm level
        projectile.position.z -= 0.5 // Start slightly ahead

        projectile.userData = { damage: damage }

        this.scene.add(projectile)
        this.projectiles.push(projectile)
    }

    update(delta) {
        const moveDistance = this.speed * delta

        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const projectile = this.projectiles[i]
            projectile.position.z -= moveDistance // Move forward (negative Z)

            // Remove if too far
            if (projectile.position.z < -100) {
                this.scene.remove(projectile)
                this.projectiles.splice(i, 1)
            }
        }
    }

    checkCollision(obstacles) {
        // Returns the index of the obstacle hit, or -1
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const projectile = this.projectiles[i]
            const projBox = new THREE.Box3().setFromObject(projectile)

            for (let j = 0; j < obstacles.length; j++) {
                const obstacle = obstacles[j]
                const obsBox = new THREE.Box3().setFromObject(obstacle)

                if (projBox.intersectsBox(obsBox)) {
                    // Hit!
                    this.scene.remove(projectile)
                    this.projectiles.splice(i, 1)
                    return j // Return index of obstacle to destroy
                }
            }
        }
        return -1
    }

    reset() {
        this.projectiles.forEach(p => this.scene.remove(p))
        this.projectiles = []
    }
}
