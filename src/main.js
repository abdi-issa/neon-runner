import './style.css'
import { GameManager } from './game/GameManager.js'

document.addEventListener('DOMContentLoaded', () => {
  const container = document.querySelector('#app')
  const game = new GameManager(container)
  
  // Handle window resize
  window.addEventListener('resize', () => {
    game.onWindowResize()
  })
})
