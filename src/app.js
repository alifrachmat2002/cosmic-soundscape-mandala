/**
 * Cosmic Soundscape Mandala - Application State Coordinator
 */

import { AudioEngine } from './audio.js';
import { MandalaCanvas } from './canvas.js';

document.addEventListener('DOMContentLoaded', () => {
  // 1. Initialize core variables
  const audio = new AudioEngine();
  const canvasElement = document.getElementById('mandala-canvas');
  const canvas = new MandalaCanvas(canvasElement, audio);
  
  let isPlaying = false;
  let bpm = 45;

  // 2. DOM Elements Selection
  const introOverlay = document.getElementById('intro-overlay');
  const activateBtn = document.getElementById('activate-audio-btn');
  const clearBtn = document.getElementById('clear-btn');
  
  const bpmSlider = document.getElementById('bpm-slider');
  const bpmVal = document.getElementById('bpm-val');
  const volumeSlider = document.getElementById('master-volume');
  
  const scaleBtns = document.querySelectorAll('.btn-scale');
  const synthVoiceSelect = document.getElementById('synth-voice');
  const synthDecay = document.getElementById('synth-decay');
  const decayVal = document.getElementById('decay-val');
  const synthDelay = document.getElementById('synth-delay');
  const delayVal = document.getElementById('delay-val');
  
  const rotationSlider = document.getElementById('mandala-rotation');
  const rotationVal = document.getElementById('rotation-val');
  const particleSlider = document.getElementById('particle-density');
  const particleVal = document.getElementById('particle-val');
  const gridToggle = document.getElementById('grid-toggle');
  
  const toolBtns = document.querySelectorAll('.tool-btn');
  const presetBtns = document.querySelectorAll('.btn-preset');

  // ==========================================================================
  // Core Render loop
  // ==========================================================================
  function tick() {
    if (isPlaying) {
      canvas.update(bpm);
    }
    canvas.draw();
    requestAnimationFrame(tick);
  }

  // ==========================================================================
  // Event Bindings - Audio Activation & Overlay
  // ==========================================================================
  activateBtn.addEventListener('click', async () => {
    try {
      // Initialize Web Audio Engine
      await audio.init();
      isPlaying = true;
      
      // Load Default Preset configuration
      canvas.loadPreset('orbit');
      
      // Hide Overlay with transition
      introOverlay.style.opacity = '0';
      setTimeout(() => {
        introOverlay.style.display = 'none';
      }, 500);
      
      // Kickstart RequestAnimationFrame Loop
      tick();
    } catch (err) {
      console.error("Failed to initialize audio context: ", err);
      alert("Could not initialize audio. Please ensure you are running on a secure domain and allow audio permissions.");
    }
  });

  // ==========================================================================
  // Event Bindings - Top Controls & Slider Configs
  // ==========================================================================
  bpmSlider.addEventListener('input', (e) => {
    bpm = parseInt(e.target.value);
    bpmVal.textContent = bpm;
  });

  volumeSlider.addEventListener('input', (e) => {
    audio.setVolume(parseFloat(e.target.value));
  });

  clearBtn.addEventListener('click', () => {
    canvas.nodes = [];
    canvas.pulses = [];
    canvas.particles = [];
  });

  // ==========================================================================
  // Event Bindings - Sidebars Soundscape & Synthesizer Adjustments
  // ==========================================================================
  
  // Scale Selector Buttons
  scaleBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      scaleBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const scaleName = btn.dataset.scale;
      audio.setScale(scaleName);
    });
  });

  // Synth Waveform Dropdown
  synthVoiceSelect.addEventListener('change', (e) => {
    audio.setVoice(e.target.value);
  });

  // Decay Slider
  synthDecay.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    audio.setDecay(val);
    decayVal.textContent = val.toFixed(1) + 's';
  });

  // Delay / Echo Slider
  synthDelay.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    audio.setDelay(val);
    delayVal.textContent = Math.round(val * 100) + '%';
  });

  // Mandala Rotation Slider
  rotationSlider.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    canvas.rotationSpeed = val;
    rotationVal.textContent = val.toFixed(1);
  });

  // Particle Density Slider
  particleSlider.addEventListener('input', (e) => {
    const val = parseInt(e.target.value);
    canvas.particleDensity = val / 100;
    particleVal.textContent = val + '%';
  });

  // Grid lines Toggle Switch
  gridToggle.addEventListener('change', (e) => {
    canvas.showGrid = e.target.checked;
  });

  // Preset Configurations
  presetBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const preset = btn.dataset.preset;
      canvas.loadPreset(preset);
    });
  });

  // ==========================================================================
  // Event Bindings - Tool Selector
  // ==========================================================================
  toolBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      toolBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      canvas.selectedTool = btn.dataset.tool;
    });
  });

  // ==========================================================================
  // Mouse & Touch Canvas Events
  // ==========================================================================
  
  // Helper to extract clean cursor coordinates on canvas bounding client rect
  function getCanvasCoords(event) {
    const rect = canvasElement.getBoundingClientRect();
    let clientX, clientY;
    
    if (event.touches && event.touches.length > 0) {
      clientX = event.touches[0].clientX;
      clientY = event.touches[0].clientY;
    } else {
      clientX = event.clientX;
      clientY = event.clientY;
    }
    
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  }

  // Prevent browser context menu on right click to allow clean node deletions
  canvasElement.addEventListener('contextmenu', (e) => {
    e.preventDefault();
  });

  // Mousedown / Touchstart
  const handleDown = (e) => {
    if (!isPlaying) return;
    
    const coords = getCanvasCoords(e);
    const node = canvas.getNodeAt(coords.x, coords.y);
    const isRightClick = e.button === 2;

    if (node) {
      if (isRightClick) {
        // Delete Node on right click
        canvas.nodes = canvas.nodes.filter(n => n.id !== node.id);
        canvas.spawnParticles(node.x, node.y, 20, '#ff3366', 1.5);
      } else {
        // Grab Node for dragging
        canvas.draggedNode = node;
      }
    } else if (!isRightClick) {
      // Left click on empty space: place new node
      const relX = coords.x - canvas.centerX;
      const relY = coords.y - canvas.centerY;
      canvas.addNode(relX, relY, canvas.selectedTool);
    }
  };

  canvasElement.addEventListener('mousedown', handleDown);
  canvasElement.addEventListener('touchstart', (e) => {
    // Prevent scrolling/zooming on mobile
    e.preventDefault();
    handleDown(e);
  }, { passive: false });

  // Mousemove / Touchmove
  const handleMove = (e) => {
    if (!isPlaying) return;
    
    const coords = getCanvasCoords(e);

    if (canvas.draggedNode) {
      // Dragging node around
      canvas.draggedNode.x = coords.x - canvas.centerX;
      canvas.draggedNode.y = coords.y - canvas.centerY;
      canvas.draggedNode.activeGlow = 0.5; // Dim glowing feedback while dragging
    } else {
      // Normal cursor hover check
      canvas.hoveredNode = canvas.getNodeAt(coords.x, coords.y);
    }
  };

  canvasElement.addEventListener('mousemove', handleMove);
  canvasElement.addEventListener('touchmove', (e) => {
    e.preventDefault();
    handleMove(e);
  }, { passive: false });

  // Mouseup / Touchend
  const handleUp = () => {
    canvas.draggedNode = null;
  };

  canvasElement.addEventListener('mouseup', handleUp);
  canvasElement.addEventListener('touchend', handleUp);
  canvasElement.addEventListener('mouseleave', handleUp);
});
