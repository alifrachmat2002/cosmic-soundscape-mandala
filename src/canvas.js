/**
 * Cosmic Soundscape Mandala - Canvas Renderer & Particle Physics
 */

export class MandalaCanvas {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {AudioEngine} audioEngine
   */
  constructor(canvas, audioEngine) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = audioEngine;
    
    // UI state configurations
    this.rotationSpeed = 1.0; // multiplier
    this.particleDensity = 0.6; // multiplier
    this.showGrid = true;
    
    // Elements lists
    this.nodes = [];
    this.pulses = [];
    this.particles = [];
    this.stars = [];
    
    // Interaction states
    this.draggedNode = null;
    this.hoveredNode = null;
    this.selectedTool = 'emitter';
    
    // Canvas coordinate specs
    this.centerX = 0;
    this.centerY = 0;
    this.rotationAngle = 0;
    
    this.initStars();
    this.setupResize();
  }

  /**
   * Setup starfield background
   */
  initStars() {
    this.stars = [];
    const count = 120;
    for (let i = 0; i < count; i++) {
      this.stars.push({
        x: Math.random() - 0.5,
        y: Math.random() - 0.5,
        size: Math.random() * 1.5 + 0.5,
        brightness: Math.random(),
        fadeSpeed: Math.random() * 0.02 + 0.005
      });
    }
  }

  /**
   * Handle resize for retina/high-DPI screens
   */
  setupResize() {
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = this.canvas.getBoundingClientRect();
      
      this.canvas.width = rect.width * dpr;
      this.canvas.height = rect.height * dpr;
      this.ctx.scale(dpr, dpr);
      
      this.centerX = rect.width / 2;
      this.centerY = rect.height / 2;
    };
    
    window.addEventListener('resize', resize);
    resize();
  }

  /**
   * Add a new node relative to center coordinates
   */
  addNode(xRel, yRel, type) {
    const id = Date.now() + Math.random().toString(36).substr(2, 5);
    
    // Properties based on node type
    let color = 'var(--neon-cyan)';
    let radius = 12;
    let label = 'Pulsar';
    
    if (type === 'resonator') {
      color = 'var(--neon-pink)';
      radius = 10;
      label = 'Resonator';
    } else if (type === 'deflector') {
      color = 'var(--neon-purple)';
      radius = 11;
      label = 'Mirror';
    } else if (type === 'attractor') {
      color = 'var(--neon-yellow)';
      radius = 13;
      label = 'Gravity';
    }

    const node = {
      id,
      x: xRel, // X relative to center
      y: yRel, // Y relative to center
      type,
      color,
      radius,
      label,
      activeGlow: 0, // 0 to 1 for trigger animations
      phase: Math.random() * Math.PI * 2, // for idle floating animation
      pulseTimer: 0 // Used by emitters for automatic beat pulses
    };
    
    this.nodes.push(node);
    this.spawnParticles(xRel, yRel, 15, node.color);
    return node;
  }

  /**
   * Find node under client coordinates (mouseX, mouseY)
   */
  getNodeAt(mouseX, mouseY) {
    const xRel = mouseX - this.centerX;
    const yRel = mouseY - this.centerY;
    
    for (const node of this.nodes) {
      const dist = Math.hypot(node.x - xRel, node.y - yRel);
      if (dist <= node.radius + 6) {
        return node;
      }
    }
    return null;
  }

  /**
   * Spawn a visual particle burst
   */
  spawnParticles(xRel, yRel, count, colorHex, velocityMultiplier = 1.0) {
    const densityAdjustedCount = Math.floor(count * this.particleDensity);
    
    for (let i = 0; i < densityAdjustedCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (Math.random() * 2 + 1) * velocityMultiplier;
      
      this.particles.push({
        x: xRel,
        y: yRel,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1.0,
        decay: Math.random() * 0.03 + 0.015,
        size: Math.random() * 3 + 1,
        color: colorHex
      });
    }
  }

  /**
   * Trigger the soundwave expansion ring (Pulse)
   */
  spawnPulse(xRel, yRel, color, sourceId = null, baseSpeed = 2.5) {
    const pulse = {
      id: Math.random().toString(),
      x: xRel,
      y: yRel,
      radius: 0,
      maxRadius: Math.max(this.centerX, this.centerY) * 1.5,
      speed: baseSpeed,
      color: color || '#00f0ff',
      strength: 1.0,
      triggeredNodes: new Set(), // Prevent double triggering a node per pulse wave
      sourceNodeId: sourceId
    };
    this.pulses.push(pulse);
  }

  /**
   * Load presets configurations
   */
  loadPreset(presetName) {
    this.nodes = [];
    this.pulses = [];
    this.particles = [];
    
    const centerDist = Math.min(this.centerX, this.centerY) * 0.45;
    
    if (presetName === 'orbit') {
      // Spiral of resonators orbiting a central pulsar
      this.addNode(0, 0, 'emitter'); // Core emitter
      
      const numResonators = 8;
      for (let i = 0; i < numResonators; i++) {
        const angle = (i / numResonators) * Math.PI * 2;
        const radius = centerDist * (0.4 + (i / numResonators) * 0.8);
        this.addNode(Math.cos(angle) * radius, Math.sin(angle) * radius, 'resonator');
      }
    } 
    else if (presetName === 'zen') {
      // Star formation, slow, calming layout
      this.addNode(0, 0, 'emitter');
      
      const starPoints = 5;
      for (let i = 0; i < starPoints; i++) {
        const angle = (i / starPoints) * Math.PI * 2;
        this.addNode(Math.cos(angle) * centerDist, Math.sin(angle) * centerDist, 'resonator');
        
        // Outer rings
        const outerAngle = angle + (Math.PI / starPoints);
        this.addNode(Math.cos(outerAngle) * centerDist * 1.5, Math.sin(outerAngle) * centerDist * 1.5, 'resonator');
      }
    } 
    else if (presetName === 'binary') {
      // Two emitters separated with mirror deflectors and resonators in between
      this.addNode(-centerDist, 0, 'emitter');
      this.addNode(centerDist, 0, 'emitter');
      
      // Central mirror deflectors
      this.addNode(0, -centerDist * 0.5, 'deflector');
      this.addNode(0, centerDist * 0.5, 'deflector');
      
      // Resonator constellation around
      this.addNode(0, 0, 'resonator');
      this.addNode(-centerDist * 0.5, centerDist * 0.8, 'resonator');
      this.addNode(centerDist * 0.5, centerDist * 0.8, 'resonator');
      this.addNode(-centerDist * 0.5, -centerDist * 0.8, 'resonator');
      this.addNode(centerDist * 0.5, -centerDist * 0.8, 'resonator');
    }
  }

  /**
   * Main Physics & Logic Update Loop
   * @param {number} bpm - current tempo
   */
  update(bpm) {
    // 1. Slow rotation of mandala coords
    this.rotationAngle += 0.001 * this.rotationSpeed;
    if (this.rotationAngle > Math.PI * 2) this.rotationAngle -= Math.PI * 2;

    const beatInterval = (60 / bpm) * 60; // frames at 60fps

    // 2. Update Emitters & Trigger pulses
    this.nodes.forEach(node => {
      // Idle float animation phase
      node.phase += 0.02;
      
      if (node.activeGlow > 0) {
        node.activeGlow -= 0.05; // Fade out trigger glow
      }

      if (node.type === 'emitter') {
        node.pulseTimer++;
        if (node.pulseTimer >= beatInterval) {
          node.pulseTimer = 0;
          node.activeGlow = 1.0;
          
          // Emitter sends a sound pulse outward
          this.spawnPulse(node.x, node.y, node.color, node.id);
          this.spawnParticles(node.x, node.y, 8, node.color, 0.5);
        }
      }
    });

    // 3. Update Wave Pulses (Expanding Rings)
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const pulse = this.pulses[i];
      pulse.radius += pulse.speed;
      pulse.strength = 1.0 - (pulse.radius / pulse.maxRadius);
      
      // Remove pulses that are fully expanded
      if (pulse.radius >= pulse.maxRadius || pulse.strength <= 0) {
        this.pulses.splice(i, 1);
        continue;
      }

      // Check collisions with other nodes
      this.nodes.forEach(node => {
        // Skip if source node triggered it initially
        if (node.id === pulse.sourceNodeId) return;
        if (pulse.triggeredNodes.has(node.id)) return;

        const dist = Math.hypot(node.x - pulse.x, node.y - pulse.y);
        
        // Collides with pulse wavefront
        if (Math.abs(dist - pulse.radius) < pulse.speed * 0.6) {
          pulse.triggeredNodes.add(node.id);
          node.activeGlow = 1.0;

          // Sound triggers and reactions depend on node type
          if (node.type === 'resonator') {
            // Map node position relative to center to trigger note parameters
            const distance = Math.hypot(node.x, node.y);
            const maxDimension = Math.min(this.centerX, this.centerY) * 1.2;
            
            // Calculate scaleIndexRatio: closer to center = higher index/note
            const distRatio = 1.0 - Math.min(1.0, distance / maxDimension);
            
            // Pan: X-coordinate controls balance (-1 to 1)
            const pan = Math.min(1.0, Math.max(-1.0, (node.x + this.centerX) / this.centerX - 1.0));
            
            // Velocity based on pulse strength
            const velocity = pulse.strength * 0.7 + 0.3;

            // Trigger Synthesizer
            this.audio.triggerNote(distRatio, pan, velocity);

            // Spawns visuals
            this.spawnParticles(node.x, node.y, 25, node.color, 1.2);
          } 
          else if (node.type === 'deflector') {
            // Deflectors trigger a secondary cascading micro-pulse in 360deg
            this.spawnPulse(node.x, node.y, node.color, node.id, pulse.speed * 1.1);
            this.spawnParticles(node.x, node.y, 12, node.color, 1.5);
          } 
          else if (node.type === 'attractor') {
            // Attractor absorbs the waves energy slightly, triggers visual implosion
            this.spawnParticles(node.x, node.y, 18, node.color, -1.0); // reverse velocity moves particles inward
          }
        }
      });
    }

    // 4. Update Particle Physics
    const attractors = this.nodes.filter(n => n.type === 'attractor');
    
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      
      // Apply gravitational attraction from Black Holes
      attractors.forEach(att => {
        const dx = att.x - p.x;
        const dy = att.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 5 && dist < 180) {
          const force = (120 / (dist * dist)) * att.activeGlow;
          p.vx += (dx / dist) * force;
          p.vy += (dy / dist) * force;
        }
      });

      // Apply velocity and drag
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.98;
      p.vy *= 0.98;
      
      p.life -= p.decay;

      // Remove dead particles
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    // 5. Ambient Filter sweeping based on active particles and pulses
    // Busy soundscapes trigger brighter filter sweep
    const activityRatio = Math.min(1.0, (this.pulses.length * 0.1) + (this.particles.length * 0.005));
    this.audio.sweepFilter(0.3 + activityRatio * 0.5);
  }

  /**
   * Draw the visual viewport
   */
  draw() {
    const width = this.canvas.width / (window.devicePixelRatio || 1);
    const height = this.canvas.height / (window.devicePixelRatio || 1);
    
    // Clear canvas with trace transparency for motion-blur trails
    this.ctx.fillStyle = 'rgba(3, 2, 12, 0.18)';
    this.ctx.fillRect(0, 0, width, height);

    // 1. Draw starfield
    this.ctx.save();
    this.ctx.translate(this.centerX, this.centerY);
    this.ctx.rotate(this.rotationAngle * 0.1); // Stars rotate very slowly
    this.stars.forEach(star => {
      // Flicker brightness
      star.brightness += (Math.random() - 0.5) * 0.04;
      star.brightness = Math.max(0.1, Math.min(0.9, star.brightness));
      
      const x = star.x * width * 1.5;
      const y = star.y * height * 1.5;
      
      this.ctx.fillStyle = `rgba(255, 255, 255, ${star.brightness})`;
      this.ctx.beginPath();
      this.ctx.arc(x, y, star.size, 0, Math.PI * 2);
      this.ctx.fill();
    });
    this.ctx.restore();

    // 2. Draw Geometric Mandala Grid (Background layout)
    if (this.showGrid) {
      this.drawMandalaGrid(width, height);
    }

    // 3. Draw Connecting Constellation Lines (Interactive geometry)
    this.drawConstellationLines();

    // 4. Draw Wave Pulses
    this.pulses.forEach(pulse => {
      this.ctx.save();
      this.ctx.translate(this.centerX, this.centerY);
      
      this.ctx.strokeStyle = pulse.color;
      this.ctx.lineWidth = 1.5;
      this.ctx.globalAlpha = pulse.strength * 0.7;
      
      // Neon glow filter (performance optimized)
      this.ctx.shadowBlur = 8;
      this.ctx.shadowColor = pulse.color;
      
      this.ctx.beginPath();
      this.ctx.arc(pulse.x, pulse.y, pulse.radius, 0, Math.PI * 2);
      this.ctx.stroke();
      
      this.ctx.restore();
    });

    // 5. Draw Particles
    this.particles.forEach(p => {
      this.ctx.save();
      this.ctx.translate(this.centerX, this.centerY);
      
      this.ctx.fillStyle = p.color;
      this.ctx.globalAlpha = p.life;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      this.ctx.fill();
      
      this.ctx.restore();
    });

    // 6. Draw Nodes
    this.nodes.forEach(node => {
      this.ctx.save();
      this.ctx.translate(this.centerX, this.centerY);
      
      // Idle float offset
      const floatY = Math.sin(node.phase) * 1.5;
      const x = node.x;
      const y = node.y + floatY;

      // Glow Ring indicator
      const glowScale = 1.0 + node.activeGlow * 0.8;
      this.ctx.strokeStyle = node.color;
      this.ctx.globalAlpha = node.activeGlow * 0.4;
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.arc(x, y, node.radius * glowScale, 0, Math.PI * 2);
      this.ctx.stroke();

      // Main Node fill & drop-shadow neon glow
      this.ctx.shadowBlur = 12 + node.activeGlow * 8;
      this.ctx.shadowColor = node.color;
      this.ctx.globalAlpha = 1.0;
      this.ctx.fillStyle = node.color;
      this.ctx.beginPath();
      this.ctx.arc(x, y, node.radius, 0, Math.PI * 2);
      this.ctx.fill();

      // Inner details
      this.ctx.shadowBlur = 0;
      this.ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      this.ctx.beginPath();
      this.ctx.arc(x, y, node.radius * 0.4, 0, Math.PI * 2);
      this.ctx.fill();

      // Hover / Selection rings
      if (node === this.hoveredNode || node === this.draggedNode) {
        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.arc(x, y, node.radius + 6, 0, Math.PI * 2);
        this.ctx.stroke();
      }

      this.ctx.restore();
    });
  }

  /**
   * Draw sacred geometry behind elements
   */
  drawMandalaGrid(width, height) {
    this.ctx.save();
    this.ctx.translate(this.centerX, this.centerY);
    this.ctx.rotate(this.rotationAngle);
    
    const maxRadius = Math.min(this.centerX, this.centerY) * 0.95;
    const ringCount = 5;
    
    this.ctx.strokeStyle = 'rgba(112, 0, 255, 0.12)';
    this.ctx.lineWidth = 1;
    this.ctx.shadowBlur = 0;

    // Concrentic Circles
    for (let i = 1; i <= ringCount; i++) {
      const r = (i / ringCount) * maxRadius;
      this.ctx.beginPath();
      this.ctx.arc(0, 0, r, 0, Math.PI * 2);
      this.ctx.stroke();
    }

    // Concentric star polygons / lines
    const lineCount = 12;
    for (let i = 0; i < lineCount; i++) {
      const angle = (i / lineCount) * Math.PI * 2;
      this.ctx.beginPath();
      this.ctx.moveTo(0, 0);
      this.ctx.lineTo(Math.cos(angle) * maxRadius, Math.sin(angle) * maxRadius);
      this.ctx.stroke();
    }

    // Draw secondary outer ornamental geometric links
    this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.05)';
    this.ctx.beginPath();
    for (let i = 0; i < lineCount; i++) {
      const angle1 = (i / lineCount) * Math.PI * 2;
      const angle2 = ((i + 2) / lineCount) * Math.PI * 2;
      this.ctx.moveTo(Math.cos(angle1) * maxRadius * 0.6, Math.sin(angle1) * maxRadius * 0.6);
      this.ctx.lineTo(Math.cos(angle2) * maxRadius * 0.6, Math.sin(angle2) * maxRadius * 0.6);
    }
    this.ctx.stroke();

    this.ctx.restore();
  }

  /**
   * Connect nodes close to each other with glowing lines
   */
  drawConstellationLines() {
    const threshold = 180;
    
    this.ctx.save();
    this.ctx.translate(this.centerX, this.centerY);
    
    for (let i = 0; i < this.nodes.length; i++) {
      for (let j = i + 1; j < this.nodes.length; j++) {
        const n1 = this.nodes[i];
        const n2 = this.nodes[j];
        
        const dist = Math.hypot(n1.x - n2.x, n1.y - n2.y);
        
        if (dist < threshold) {
          const strength = 1.0 - (dist / threshold);
          
          // Gradient between node colors
          const grad = this.ctx.createLinearGradient(n1.x, n1.y, n2.x, n2.y);
          grad.addColorStop(0, n1.color);
          grad.addColorStop(1, n2.color);
          
          this.ctx.strokeStyle = grad;
          this.ctx.globalAlpha = strength * 0.25;
          this.ctx.lineWidth = strength * 1.5;
          
          this.ctx.beginPath();
          this.ctx.moveTo(n1.x, n1.y);
          this.ctx.lineTo(n2.x, n2.y);
          this.ctx.stroke();
        }
      }
    }
    
    this.ctx.restore();
  }
}
