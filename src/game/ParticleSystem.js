import * as THREE from 'three'

export class ParticleSystem {
    constructor(scene) {
        this.scene = scene
        this.particles = []
    }

    emit(position, count = 10, color = 0xffd700) {
        const geometry = new THREE.BoxGeometry(0.1, 0.1, 0.1)
        const material = new THREE.MeshBasicMaterial({ color: color })

        for (let i = 0; i < count; i++) {
            const particle = new THREE.Mesh(geometry, material)
            particle.position.copy(position)

            // Random velocity
            particle.userData.velocity = new THREE.Vector3(
                (Math.random() - 0.5) * 5,
                (Math.random() - 0.5) * 5 + 2, // Upward bias
                (Math.random() - 0.5) * 5
            )

            particle.userData.life = 1.0 // Seconds

            this.scene.add(particle)
            this.particles.push(particle)
        }
    }

    emitSpeedLines(playerPos) {
        // Create horizontal lines passing by
        const geometry = new THREE.BoxGeometry(2, 0.05, 0.05)
        const material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 })
        const line = new THREE.Mesh(geometry, material)

        // Spawn around player
        line.position.set(
            playerPos.x + (Math.random() - 0.5) * 10,
            playerPos.y + (Math.random() - 0.5) * 5,
            playerPos.z - 20 // Start ahead
        )

        line.userData = { isSpeedLine: true, velocity: new THREE.Vector3(0, 0, 50) } // Move fast toward camera

        this.scene.add(line)
        this.particles.push(line)
    }

    update(delta) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i]

            if (particle.userData.isSpeedLine) {
                particle.position.addScaledVector(particle.userData.velocity, delta)
                if (particle.position.z > 10) {
                    this.scene.remove(particle)
                    this.particles.splice(i, 1)
                }
            } else {
                // Normal particles
                particle.userData.life -= delta
                particle.userData.velocity.y -= 20 * delta // Gravity
                particle.position.addScaledVector(particle.userData.velocity, delta)

                // Rotate
                particle.rotation.x += delta * 5
                particle.rotation.y += delta * 5

                if (particle.userData.life <= 0) {
                    this.scene.remove(particle)
                    this.particles.splice(i, 1)
                } else {
                    // Fade out (requires transparent material, but basic scaling works too)
                    particle.scale.setScalar(particle.userData.life)
                }
            }
        }
    }
}
