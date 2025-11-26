import * as THREE from 'three'

export class Player {
    constructor(scene) {
        this.scene = scene
        this.velocity = new THREE.Vector3()
        this.isJumping = false
        this.isSliding = false
        this.slideTimer = 0
        this.gravity = -25
        this.jumpForce = 10

        this.init()
    }

    init() {
        // Create a group for the character
        this.mesh = new THREE.Group()
        this.mesh.position.set(0, 0.5, 0)

        // Materials
        const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe74c3c }) // Red body
        const headMat = new THREE.MeshStandardMaterial({ color: 0xf1c40f }) // Yellow head
        const limbMat = new THREE.MeshStandardMaterial({ color: 0x34495e }) // Dark limbs

        // Body
        const bodyGeo = new THREE.BoxGeometry(0.6, 0.6, 0.4)
        this.body = new THREE.Mesh(bodyGeo, bodyMat)
        this.body.position.y = 0.4
        this.body.castShadow = true
        this.mesh.add(this.body)

        // Head
        const headGeo = new THREE.BoxGeometry(0.4, 0.4, 0.4)
        this.head = new THREE.Mesh(headGeo, headMat)
        this.head.position.y = 1.0
        this.head.castShadow = true
        this.mesh.add(this.head)

        // Limbs (Arms and Legs)
        const limbGeo = new THREE.BoxGeometry(0.2, 0.6, 0.2)

        // Left Leg
        this.leftLeg = new THREE.Mesh(limbGeo, limbMat)
        this.leftLeg.position.set(-0.2, 0, 0)
        this.leftLeg.castShadow = true
        this.mesh.add(this.leftLeg)

        // Right Leg
        this.rightLeg = new THREE.Mesh(limbGeo, limbMat)
        this.rightLeg.position.set(0.2, 0, 0)
        this.rightLeg.castShadow = true
        this.mesh.add(this.rightLeg)

        // Left Arm
        this.leftArm = new THREE.Mesh(limbGeo, limbMat)
        this.leftArm.position.set(-0.45, 0.5, 0)
        this.leftArm.castShadow = true
        this.mesh.add(this.leftArm)

        // Right Arm
        this.rightArm = new THREE.Mesh(limbGeo, limbMat)
        this.rightArm.position.set(0.45, 0.5, 0)
        this.rightArm.castShadow = true
        this.rightArm.castShadow = true
        this.mesh.add(this.rightArm)

        // Shield Visual (Bubble)
        const shieldGeo = new THREE.SphereGeometry(0.8, 16, 16)
        const shieldMat = new THREE.MeshBasicMaterial({
            color: 0x00ffff,
            transparent: true,
            opacity: 0.3,
            wireframe: true
        })
        this.shieldMesh = new THREE.Mesh(shieldGeo, shieldMat)
        this.shieldMesh.visible = false
        this.mesh.add(this.shieldMesh)

        this.scene.add(this.mesh)

        this.runTime = 0
        this.targetX = 0
        this.currentX = 0
        this.laneWidth = 3
        this.jumpCount = 0
        this.maxJumps = 2
        this.isSpinning = false
        this.spinAngle = 0

        // Charge Shot
        this.isCharging = false
        this.chargeTime = 0
        this.chargeLevel = 0 // 0 = none, 1 = partial, 2 = full

        // Health & Lives
        this.maxHealth = 10
        this.health = this.maxHealth
        this.lives = 3
        this.isInvulnerable = false
        this.invulnerabilityTime = 0
    }

    setShield(active) {
        this.shieldMesh.visible = active
    }

    takeDamage(amount) {
        if (this.isInvulnerable) return false

        if (this.shieldMesh.visible) {
            this.setShield(false) // Shield absorbs hit
            this.triggerInvulnerability()
            return false // No health damage
        }

        this.health -= amount
        if (this.health < 0) this.health = 0

        this.triggerInvulnerability()
        return true // Took damage
    }

    triggerInvulnerability() {
        this.isInvulnerable = true
        this.invulnerabilityTime = 1.5 // 1.5 seconds iframes
        // Visual flash handled in update
    }

    reset() {
        this.mesh.position.set(0, 0.5, 0)
        this.velocity.set(0, 0, 0)
        this.isJumping = false
        this.isSliding = false
        this.mesh.scale.set(1, 1, 1)
        this.mesh.rotation.set(0, 0, 0)
        this.health = this.maxHealth // Reset health on game reset
        // Lives are managed by GameManager usually, but we can reset here if hard reset
    }

    startCharge() {
        this.isCharging = true
        this.chargeTime = 0
    }

    releaseCharge() {
        this.isCharging = false
        const level = this.chargeLevel

        // Reset
        this.chargeTime = 0
        this.chargeLevel = 0
        this.mesh.scale.set(1, 1, 1) // Reset visual size
        this.body.material.emissive.setHex(0x000000) // Reset glow

        return level
    }

    shoot() {
        // Visual recoil or arm movement
        this.rightArm.rotation.x = -Math.PI / 2 // Point forward
        setTimeout(() => {
            this.rightArm.rotation.x = 0 // Reset
        }, 200)
    }

    moveLeft() {
        if (this.targetX > -this.laneWidth) {
            this.targetX -= this.laneWidth
        }
    }

    moveRight() {
        if (this.targetX < this.laneWidth) {
            this.targetX += this.laneWidth
        }
    }

    jump() {
        if (this.isSliding) return

        if (this.jumpCount < this.maxJumps) {
            this.velocity.y = this.jumpForce
            this.isJumping = true
            this.jumpCount++

            // Spin on second jump (Sonic style)
            if (this.jumpCount === 2) {
                this.isSpinning = true
            }
        }
    }

    slide() {
        if (!this.isJumping && !this.isSliding) {
            this.isSliding = true
            this.slideTimer = 0.8 // Slide for 0.8 seconds

            // Visual change: Scale down Y
            this.mesh.scale.y = 0.5
            this.mesh.position.y = 0.25 // Adjust position to stay on ground
        }
    }

    update(delta) {
        // Invulnerability Logic
        if (this.isInvulnerable) {
            this.invulnerabilityTime -= delta
            if (this.invulnerabilityTime <= 0) {
                this.isInvulnerable = false
                this.mesh.visible = true
            } else {
                // Flash
                this.mesh.visible = Math.floor(this.invulnerabilityTime * 10) % 2 === 0
            }
        }

        // Charge Logic
        if (this.isCharging) {
            this.chargeTime += delta

            // Visual Feedback
            if (this.chargeTime > 1.5) {
                this.chargeLevel = 2 // Super Charge
                this.body.material.emissive.setHex(0xff00ff) // Purple glow
                this.body.material.emissiveIntensity = 1.0 + Math.sin(this.chargeTime * 20) * 0.5 // Pulse fast
            } else if (this.chargeTime > 0.5) {
                this.chargeLevel = 1 // Partial Charge
                this.body.material.emissive.setHex(0x00ffff) // Blue glow
                this.body.material.emissiveIntensity = 0.5 + Math.sin(this.chargeTime * 10) * 0.2 // Pulse slow
            }
        }

        // Smooth X movement
        this.currentX += (this.targetX - this.currentX) * 10 * delta
        this.mesh.position.x = this.currentX

        // Apply gravity
        this.velocity.y += this.gravity * delta

        // Apply velocity
        this.mesh.position.y += this.velocity.y * delta

        // Ground collision
        if (this.mesh.position.y <= 0) {
            this.mesh.position.y = 0
            this.velocity.y = 0
            this.isJumping = false
            this.jumpCount = 0
            this.isSpinning = false
            this.mesh.rotation.x = 0 // Reset rotation from spin
        }

        // Slide Logic
        if (this.isSliding) {
            this.slideTimer -= delta
            if (this.slideTimer <= 0) {
                this.isSliding = false
                this.mesh.scale.y = 1.0
                this.mesh.position.y = 0 // Reset position
            }
        }

        // Animation
        // Tilt body when moving side to side
        const tilt = (this.targetX - this.currentX) * 0.1
        this.mesh.rotation.z = -tilt

        if (this.isSpinning) {
            // Sonic Spin Attack
            this.spinAngle += delta * 20
            this.mesh.rotation.x = -this.spinAngle

            // Curl limbs
            this.leftLeg.rotation.x = 0
            this.rightLeg.rotation.x = 0
            this.leftArm.rotation.x = 0
            this.rightArm.rotation.x = 0
        } else if (this.isJumping) {
            // Jump pose
            this.leftLeg.rotation.x = -0.5
            this.rightLeg.rotation.x = 0.5
            this.leftArm.rotation.x = -2.5
            this.rightArm.rotation.x = -2.5
        } else if (this.isSliding) {
            // Slide pose (Lean back)
            this.mesh.rotation.x = -0.5
            this.leftLeg.rotation.x = 1.5
            this.rightLeg.rotation.x = 1.5
            this.leftArm.rotation.x = 0
            this.rightArm.rotation.x = 0
        } else {
            // Run animation
            this.mesh.rotation.x = 0 // Reset rotation
            this.runTime += delta * 10
            this.leftLeg.rotation.x = Math.sin(this.runTime) * 0.5
            this.rightLeg.rotation.x = Math.cos(this.runTime) * 0.5
            this.leftArm.rotation.x = Math.cos(this.runTime) * 0.5
            this.rightArm.rotation.x = Math.sin(this.runTime) * 0.5
        }
    }

    reset() {
        this.mesh.position.set(0, 0.5, 0)
        this.velocity.set(0, 0, 0)
        this.isJumping = false
        this.isSliding = false
        this.mesh.scale.set(1, 1, 1)
        this.mesh.rotation.set(0, 0, 0)
    }
}
