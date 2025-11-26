import * as THREE from 'three'
import { Background } from './Background.js'

export class World {
    constructor(scene) {
        this.scene = scene
        this.floorSegments = []
        this.segmentLength = 20
        this.totalSegments = 10

        // Biome Colors
        this.biomes = [
            { score: 0, color: 0x00ffff }, // Neon Blue
            { score: 1000, color: 0xff00ff }, // Neon Pink
            { score: 2000, color: 0x00ff00 }, // Neon Green
            { score: 3000, color: 0xff4500 }  // Solar Red
        ]
        this.currentBiomeIndex = 0
        this.targetColor = new THREE.Color(0x00ffff)
        this.currentColor = new THREE.Color(0x00ffff)

        this.background = new Background(scene)
        this.init()
    }

    init() {
        // Create initial segments
        for (let i = 0; i < this.totalSegments; i++) {
            this.createSegment(i * this.segmentLength)
        }
    }

    createSegment(zPos) {
        // Create a Grid instead of a solid block for Tron look
        const segment = new THREE.Group()
        segment.position.set(0, 0, zPos)

        // Floor Grid
        const gridHelper = new THREE.GridHelper(10, 10, 0xff00ff, 0x00ffff) // Neon Pink/Cyan
        gridHelper.position.y = 0
        gridHelper.position.z = 0
        // GridHelper is usually flat on XZ, which is what we want.
        // But we need it to match the segment length (20). 
        // GridHelper size is square. Let's scale it.
        gridHelper.scale.z = 2
        segment.add(gridHelper)

        // Add a dark floor plane below to block view
        const geometry = new THREE.PlaneGeometry(10, this.segmentLength, 20, 20)
        const material = new THREE.MeshStandardMaterial({
            color: 0x000000,
            emissive: this.currentColor.getHex(),
            emissiveIntensity: 0.2,
            wireframe: true
        })
        const floorMesh = new THREE.Mesh(geometry, material)
        floorMesh.rotation.x = -Math.PI / 2
        floorMesh.position.y = -0.1
        segment.add(floorMesh)

        // Add some neon pillars on the side
        this.addDecorations(segment)

        this.scene.add(segment)
        this.floorSegments.push(segment)
    }

    addDecorations(segment) {
        // Neon Pillars
        const pillarGeo = new THREE.BoxGeometry(0.2, 4, 0.2)
        const pillarMat = new THREE.MeshBasicMaterial({ color: 0x00ff00 }) // Neon Green

        for (let i = 0; i < 4; i++) {
            const pillar = new THREE.Mesh(pillarGeo, pillarMat)
            const side = Math.random() > 0.5 ? 1 : -1
            const x = (5 + Math.random() * 5) * side
            const z = (Math.random() - 0.5) * 10 // Half segment length

            pillar.position.set(x, 2, z)
            segment.add(pillar)
        }
    }

    update(delta, speed) {
        // Move segments towards the camera (negative Z)
        // Actually, in this setup, the player stays at 0,0,0 (or fixed Z) and the world moves towards positive Z?
        // Wait, usually runner games move world towards +Z if camera looks at -Z.
        // My camera is at (0, 3, 8) looking at (0, 0, 0).
        // Update background parallax
        this.background.update(delta, speed)

        // So the player is at 0.
        // The world should move towards +Z (towards camera) to simulate player moving -Z?
        // Or player moves -Z and camera follows?
        // Let's move the world towards the camera (negative Z direction for endless runner effect)

        // Move segments
        for (let i = 0; i < this.floorSegments.length; i++) {
            const segment = this.floorSegments[i]
            segment.position.z += speed * delta  // Move toward camera
        }

        // Recycle segments (now checking for segments that moved past the camera)
        if (this.floorSegments[this.floorSegments.length - 1].position.z > this.segmentLength) {
            const lastSegment = this.floorSegments.pop()
            lastSegment.position.z = this.floorSegments[0].position.z - this.segmentLength
            this.floorSegments.unshift(lastSegment)

            // Randomize decoration height for variety
            // The first child is the GridHelper, the second is the floorMesh, subsequent are decorations
            // Let's assume decorations are added after the floorMesh
            for (let i = 2; i < lastSegment.children.length; i++) {
                const decoration = lastSegment.children[i]
                if (decoration instanceof THREE.Mesh) { // Ensure it's a mesh
                    decoration.scale.y = Math.random() * 5 + 2
                    decoration.position.y = decoration.scale.y / 2
                }
            }
        }
    }

    updateBiome(score, delta) {
        // Determine target biome
        let targetBiome = this.biomes[0]
        for (let i = 0; i < this.biomes.length; i++) {
            if (score >= this.biomes[i].score) {
                targetBiome = this.biomes[i]
            }
        }

        this.targetColor.setHex(targetBiome.color)

        // Smoothly transition color
        this.currentColor.lerp(this.targetColor, delta * 0.5)

        // Apply color to all segments
        this.floorSegments.forEach(segmentGroup => {
            // The floor mesh is the second child (index 1) in the segment group
            const floorMesh = segmentGroup.children[1]
            if (floorMesh && floorMesh.material) {
                floorMesh.material.emissive.copy(this.currentColor)
            }
            // Update decoration color too (pillars are children from index 2 onwards)
            for (let i = 2; i < segmentGroup.children.length; i++) {
                const decoration = segmentGroup.children[i]
                if (decoration instanceof THREE.Mesh && decoration.material) {
                    decoration.material.color.copy(this.currentColor)
                }
            }
        })
    }

    reset() {
        this.floorSegments.forEach((segment, i) => {
            segment.position.z = i * this.segmentLength
        })
        this.currentBiomeIndex = 0
        this.currentColor.setHex(this.biomes[0].color)
        this.targetColor.setHex(this.biomes[0].color)

        // Reset colors
        this.floorSegments.forEach(segmentGroup => {
            const floorMesh = segmentGroup.children[1]
            if (floorMesh && floorMesh.material) {
                floorMesh.material.emissive.copy(this.currentColor)
            }
            for (let i = 2; i < segmentGroup.children.length; i++) {
                const decoration = segmentGroup.children[i]
                if (decoration instanceof THREE.Mesh && decoration.material) {
                    decoration.material.color.copy(this.currentColor)
                }
            }
        })
    }
}
