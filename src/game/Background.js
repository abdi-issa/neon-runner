import * as THREE from 'three'

export class Background {
    constructor(scene) {
        this.scene = scene
        this.buildings = []
        this.buildingCount = 20
        this.scrollSpeedRatio = 0.1 // Moves at 10% of game speed (parallax)

        this.init()
    }

    init() {
        // Create a group for background elements
        this.mesh = new THREE.Group()
        this.scene.add(this.mesh)

        // Create initial buildings
        for (let i = 0; i < this.buildingCount; i++) {
            this.spawnBuilding(i * 15 - 100) // Spread out, starting behind camera
        }
    }

    spawnBuilding(zPos) {
        // Random dimensions
        const width = Math.random() * 10 + 5
        const height = Math.random() * 40 + 20
        const depth = Math.random() * 10 + 5

        // Neon Cyberpunk Colors
        const colors = [0x00ffff, 0xff00ff, 0x0000ff, 0x800080]
        const color = colors[Math.floor(Math.random() * colors.length)]

        const geometry = new THREE.BoxGeometry(width, height, depth)
        const material = new THREE.MeshStandardMaterial({
            color: 0x111111, // Dark building
            emissive: color,
            emissiveIntensity: 0.2,
            roughness: 0.2,
            metalness: 0.8
        })

        const building = new THREE.Mesh(geometry, material)

        // Position far away (X) and ground level (Y)
        // X should be far to the side (e.g., -50 to -100)
        const xPos = -40 - Math.random() * 40
        building.position.set(xPos, height / 2 - 10, zPos) // -10 to lower them a bit relative to track

        // Add "Windows" (simple emissive texture or just random boxes)
        // For performance, let's just add a few glowing strips
        this.addWindows(building, width, height, depth, color)

        this.mesh.add(building)
        this.buildings.push(building)
    }

    addWindows(building, w, h, d, color) {
        // Add random glowing windows
        const windowCount = Math.floor(Math.random() * 5) + 2
        for (let i = 0; i < windowCount; i++) {
            const winGeo = new THREE.BoxGeometry(w + 0.2, Math.random() * 2 + 0.5, d + 0.2)
            const winMat = new THREE.MeshBasicMaterial({ color: color })
            const win = new THREE.Mesh(winGeo, winMat)
            win.position.y = (Math.random() - 0.5) * h * 0.8
            building.add(win)
        }
    }

    update(delta, gameSpeed) {
        const moveDistance = gameSpeed * this.scrollSpeedRatio * delta

        for (let i = this.buildings.length - 1; i >= 0; i--) {
            const building = this.buildings[i]
            building.position.z += moveDistance // Move toward camera (positive Z)

            // Recycle if passed camera
            if (building.position.z > 50) {
                // Find furthest building
                let minZ = 1000
                this.buildings.forEach(b => {
                    if (b.position.z < minZ) minZ = b.position.z
                })

                building.position.z = minZ - (Math.random() * 10 + 10)

                // Randomize properties again for variety
                building.scale.y = Math.random() * 1.5 + 0.5
                building.position.x = -40 - Math.random() * 40
            }
        }
    }
}
