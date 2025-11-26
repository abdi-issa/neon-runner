import * as THREE from 'three'

export class EnemyManager {
    constructor(scene, player) {
        this.scene = scene
        this.player = player
        this.enemies = []
        this.boss = null
        this.spawnTimer = 0
        this.spawnInterval = 2.0 // Spawn enemy every 2 seconds
        this.active = true // Can be disabled during boss fights
    }

    spawnEnemy() {
        if (!this.active || this.boss) return

        // Standard Enemy (Met / Motobug style)
        const geometry = new THREE.BoxGeometry(0.8, 0.8, 0.8)
        const material = new THREE.MeshStandardMaterial({ color: 0xff0000 }) // Red enemy
        const enemy = new THREE.Mesh(geometry, material)

        // Random Lane
        const lanes = [-3, 0, 3]
        const xPos = lanes[Math.floor(Math.random() * lanes.length)]

        enemy.position.set(xPos, 0.5, -60) // Spawn far ahead
        enemy.castShadow = true

        // Add "eyes" to look like a face
        const eyeGeo = new THREE.BoxGeometry(0.2, 0.2, 0.1)
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff })
        const leftEye = new THREE.Mesh(eyeGeo, eyeMat)
        leftEye.position.set(-0.2, 0.2, 0.4)
        const rightEye = new THREE.Mesh(eyeGeo, eyeMat)
        rightEye.position.set(0.2, 0.2, 0.4)
        enemy.add(leftEye)
        enemy.add(rightEye)

        enemy.userData = {
            type: 'standard',
            health: 1,
            velocity: new THREE.Vector3(0, 0, 15) // Moves towards player
        }

        this.scene.add(enemy)
        this.enemies.push(enemy)
    }

    spawnBoss(type) {
        if (this.boss) return

        this.active = false // Stop spawning normal enemies

        // Boss Geometry
        const size = type === 'mini' ? 2 : 4
        const color = type === 'mini' ? 0xff00ff : 0x800080 // Magenta vs Purple
        const geometry = new THREE.BoxGeometry(size, size, size)
        const material = new THREE.MeshStandardMaterial({
            color: color,
            roughness: 0.2,
            metalness: 0.8
        })

        this.boss = new THREE.Mesh(geometry, material)
        this.boss.position.set(0, size / 2, -40) // Hover in front
        this.boss.castShadow = true

        this.boss.userData = {
            type: type,
            health: type === 'mini' ? 10 : 30,
            maxHealth: type === 'mini' ? 10 : 30,
            direction: 1, // Moving right
            moveSpeed: type === 'mini' ? 5 : 3
        }

        this.scene.add(this.boss)
        console.log(`Spawned ${type} boss!`)
    }

    update(delta, gameSpeed) {
        // Spawn Logic
        if (this.active && !this.boss) {
            this.spawnTimer += delta
            if (this.spawnTimer > this.spawnInterval) {
                this.spawnEnemy()
                this.spawnTimer = 0
                // Decrease interval slightly as game speeds up
                this.spawnInterval = Math.max(0.5, 2.0 - (gameSpeed / 50))
            }
        }

        // Update Enemies
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i]

            // Move towards player (Z axis)
            // They move at gameSpeed + their own velocity
            enemy.position.z += (gameSpeed + enemy.userData.velocity.z) * delta

            // Remove if passed player
            if (enemy.position.z > 10) {
                this.scene.remove(enemy)
                this.enemies.splice(i, 1)
            }
        }

        // Update Boss
        if (this.boss) {
            // Boss hovers at a fixed Z distance relative to camera, 
            // but since world moves, we just keep it at z = -20 to -30
            // Actually, in this runner, objects move towards player.
            // So Boss needs to move WITH the world to stay in front?
            // No, if Boss is "chasing" or "leading", it should stay at fixed Z relative to player.
            this.boss.position.z = -30

            // Side to side movement
            this.boss.position.x += this.boss.userData.direction * this.boss.userData.moveSpeed * delta

            if (this.boss.position.x > 4) {
                this.boss.userData.direction = -1
            } else if (this.boss.position.x < -4) {
                this.boss.userData.direction = 1
            }
        }
    }

    checkCollision(projectiles) {
        // Returns array of projectiles to remove
        const projectilesToRemove = []

        // Check Enemies
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i]
            const enemyBox = new THREE.Box3().setFromObject(enemy)

            projectiles.forEach((proj, pIndex) => {
                if (projectilesToRemove.includes(pIndex)) return

                const projBox = new THREE.Box3().setFromObject(proj)
                if (enemyBox.intersectsBox(projBox)) {
                    // Hit Enemy
                    enemy.userData.health -= proj.userData.damage || 1
                    projectilesToRemove.push(pIndex)

                    if (enemy.userData.health <= 0) {
                        this.destroyEnemy(i)
                    } else {
                        // Flash white
                        enemy.material.emissive.setHex(0xffffff)
                        setTimeout(() => {
                            if (enemy) enemy.material.emissive.setHex(0x000000)
                        }, 100)
                    }
                }
            })
        }

        // Check Boss
        if (this.boss) {
            const bossBox = new THREE.Box3().setFromObject(this.boss)
            projectiles.forEach((proj, pIndex) => {
                if (projectilesToRemove.includes(pIndex)) return

                const projBox = new THREE.Box3().setFromObject(proj)
                if (bossBox.intersectsBox(projBox)) {
                    // Hit Boss
                    this.boss.userData.health -= proj.userData.damage || 1
                    projectilesToRemove.push(pIndex)

                    // Flash Boss
                    const oldColor = this.boss.material.color.getHex()
                    this.boss.material.color.setHex(0xffffff)
                    setTimeout(() => {
                        if (this.boss) this.boss.material.color.setHex(oldColor)
                    }, 100)

                    if (this.boss.userData.health <= 0) {
                        this.destroyBoss()
                    }
                }
            })
        }

        return projectilesToRemove
    }

    destroyEnemy(index) {
        const enemy = this.enemies[index]
        this.scene.remove(enemy)
        this.enemies.splice(index, 1)
        // Add explosion particle effect here (handled by GameManager usually)
    }

    destroyBoss() {
        this.scene.remove(this.boss)
        this.boss = null
        this.active = true // Resume normal spawning
    }

    reset() {
        this.enemies.forEach(e => this.scene.remove(e))
        this.enemies = []
        if (this.boss) {
            this.scene.remove(this.boss)
            this.boss = null
        }
        this.active = true
        this.spawnTimer = 0
    }
}
