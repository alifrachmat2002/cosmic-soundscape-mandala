/**
 * Cosmic Soundscape Mandala - Audio Engine
 * Powered by Web Audio API
 */

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.delayNode = null;
    this.delayFeedback = null;
    this.filterNode = null;
    
    // Synth Configuration
    this.waveform = 'triangle'; // 'sine', 'triangle', 'fm', 'sawtooth'
    this.decay = 2.5; // in seconds
    this.delayAmount = 0.4; // 0 to 0.9 feedback
    
    // Celestial Scales (MIDI numbers)
    this.scales = {
      zen: [48, 50, 52, 55, 57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84], // C Major Pentatonic
      lydian: [48, 50, 52, 54, 55, 57, 59, 60, 62, 64, 66, 67, 69, 71, 72, 74, 76, 78, 79, 81, 83, 84], // C Lydian (Mystical major)
      phrygian: [40, 41, 43, 45, 47, 48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76], // E Phrygian (Dark ambient)
      hirajoshi: [45, 47, 48, 52, 53, 57, 59, 60, 64, 65, 69, 71, 72, 76, 77, 81] // A Hirajoshi (Zen Japanese)
    };
    
    this.currentScaleName = 'zen';
  }

  /**
   * Initialize Web Audio API after user gesture
   */
  async init() {
    if (this.ctx) return;
    
    // Create Audio Context
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContextClass();
    
    // 1. Master Gain Node
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.7, this.ctx.currentTime);
    
    // 2. Master Lowpass Filter (for ambient sweeping)
    this.filterNode = this.ctx.createBiquadFilter();
    this.filterNode.type = 'lowpass';
    this.filterNode.frequency.setValueAtTime(4000, this.ctx.currentTime);
    this.filterNode.Q.setValueAtTime(1.5, this.ctx.currentTime);
    
    // 3. Stereo Ping-Pong/Feedback Delay Line
    // Left delay
    this.delayLeft = this.ctx.createDelay(1.0);
    this.delayLeft.delayTime.setValueAtTime(0.375, this.ctx.currentTime); // 375ms delay
    
    // Right delay
    this.delayRight = this.ctx.createDelay(1.0);
    this.delayRight.delayTime.setValueAtTime(0.5, this.ctx.currentTime); // 500ms delay
    
    // Feedback gains
    this.feedbackLeft = this.ctx.createGain();
    this.feedbackLeft.gain.setValueAtTime(this.delayAmount, this.ctx.currentTime);
    
    this.feedbackRight = this.ctx.createGain();
    this.feedbackRight.gain.setValueAtTime(this.delayAmount, this.ctx.currentTime);
    
    // Cross-feedback path
    this.delayLeft.connect(this.feedbackLeft);
    this.feedbackLeft.connect(this.delayRight); // Left feeds into right
    
    this.delayRight.connect(this.feedbackRight);
    this.feedbackRight.connect(this.delayLeft); // Right feeds back to left
    
    // Stereo splitters & mergers
    const splitter = this.ctx.createChannelSplitter(2);
    const merger = this.ctx.createChannelMerger(2);
    
    // Send delay signals to left and right channels
    this.delayLeft.connect(merger, 0, 0);
    this.delayRight.connect(merger, 0, 1);
    
    // Connect delays back to master volume
    merger.connect(this.masterGain);
    
    // 4. Hook everything up
    // Audio source -> filterNode -> masterGain -> destination
    // Audio source -> filterNode -> delayLeft & delayRight
    this.filterNode.connect(this.masterGain);
    this.filterNode.connect(this.delayLeft);
    this.filterNode.connect(this.delayRight);
    
    this.masterGain.connect(this.ctx.destination);
    
    // Resume context if suspended (browser behavior)
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
  }

  /**
   * Convert MIDI note to Frequency (Hz)
   */
  midiToFreq(note) {
    return 440 * Math.pow(2, (note - 69) / 12);
  }

  /**
   * Set the master volume level
   */
  setVolume(volume) {
    if (!this.ctx) return;
    const cleanVol = Math.max(0, Math.min(1, parseFloat(volume)));
    this.masterGain.gain.setTargetAtTime(cleanVol, this.ctx.currentTime, 0.05);
  }

  /**
   * Set delay feedback amount
   */
  setDelay(amount) {
    this.delayAmount = Math.max(0, Math.min(0.9, parseFloat(amount)));
    if (this.feedbackLeft && this.feedbackRight) {
      this.feedbackLeft.gain.setTargetAtTime(this.delayAmount, this.ctx.currentTime, 0.1);
      this.feedbackRight.gain.setTargetAtTime(this.delayAmount, this.ctx.currentTime, 0.1);
    }
  }

  /**
   * Set synth envelope decay
   */
  setDecay(value) {
    this.decay = Math.max(0.1, Math.min(10, parseFloat(value)));
  }

  /**
   * Set synth waveform
   */
  setVoice(voice) {
    this.waveform = voice;
  }

  /**
   * Set active celestial scale
   */
  setScale(scaleName) {
    if (this.scales[scaleName]) {
      this.currentScaleName = scaleName;
    }
  }

  /**
   * Sweep the lowpass filter cutoff frequency
   * @param {number} ratio - 0 to 1 mapping to frequency range
   */
  sweepFilter(ratio) {
    if (!this.filterNode) return;
    // Map ratio logarithmically between 200Hz and 8000Hz
    const minFreq = 200;
    const maxFreq = 8000;
    const targetFreq = minFreq * Math.pow(maxFreq / minFreq, ratio);
    this.filterNode.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.15);
  }

  /**
   * Trigger a single note from the current scale
   * @param {number} scaleIndexRatio - float between 0 and 1 (maps to position in scale array)
   * @param {number} panValue - float between -1 (Left) and 1 (Right)
   * @param {number} velocity - float between 0 and 1 (volume strength)
   */
  triggerNote(scaleIndexRatio, panValue = 0, velocity = 0.5) {
    if (!this.ctx) return;
    
    // Safety check: ensure AudioContext is active
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
      return;
    }

    const scale = this.scales[this.currentScaleName];
    // Map ratio to index
    const index = Math.floor(scaleIndexRatio * scale.length);
    const clampedIndex = Math.max(0, Math.min(scale.length - 1, index));
    const midiNote = scale[clampedIndex];
    const baseFreq = this.midiToFreq(midiNote);
    
    const now = this.ctx.currentTime;
    
    // Create stereo panner for this voice
    const panner = this.ctx.createStereoPanner();
    panner.pan.setValueAtTime(panValue, now);
    panner.connect(this.filterNode);
    
    // Play voice based on chosen configuration
    if (this.waveform === 'fm') {
      this.playFMVoice(baseFreq, velocity, panner, now);
    } else {
      this.playOscillatorVoice(baseFreq, velocity, panner, now);
    }
  }

  /**
   * Subtractive synth voice (Sine, Triangle, Sawtooth)
   */
  playOscillatorVoice(frequency, velocity, outputNode, startTime) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = this.waveform === 'fm' ? 'triangle' : this.waveform;
    osc.frequency.setValueAtTime(frequency, startTime);
    
    // Envelope attack/decay
    const attackTime = 0.02; // soft attack
    const decayTime = this.decay;
    
    gain.gain.setValueAtTime(0, startTime);
    // Exponential ramp up to target velocity
    gain.gain.linearRampToValueAtTime(velocity * 0.25, startTime + attackTime);
    // Exponential ramp down to 0
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + attackTime + decayTime);
    
    osc.connect(gain);
    gain.connect(outputNode);
    
    osc.start(startTime);
    osc.stop(startTime + attackTime + decayTime + 0.1);
    
    // Cleanup nodes after playing
    setTimeout(() => {
      osc.disconnect();
      gain.disconnect();
      outputNode.disconnect();
    }, (attackTime + decayTime + 0.5) * 1000);
  }

  /**
   * Frequency Modulation (FM) Voice (Carrier + Modulator)
   * Creates bell/chime textures
   */
  playFMVoice(frequency, velocity, outputNode, startTime) {
    const carrier = this.ctx.createOscillator();
    const modulator = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    const carrierGain = this.ctx.createGain();
    
    // Carrier wave setup (Sine)
    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(frequency, startTime);
    
    // Modulator setup (often 1.5x, 2x, or 2.61x frequency ratio for metallic bell sound)
    const harmonicRatio = 2.61;
    modulator.type = 'sine';
    modulator.frequency.setValueAtTime(frequency * harmonicRatio, startTime);
    
    // FM Envelope values
    const attackTime = 0.01;
    const decayTime = this.decay;
    
    // Modulator index (controls brightness over time)
    const maxIndex = frequency * 2.0; // FM Index depth
    modGain.gain.setValueAtTime(0, startTime);
    modGain.gain.linearRampToValueAtTime(maxIndex, startTime + attackTime);
    modGain.gain.exponentialRampToValueAtTime(0.0001, startTime + attackTime + (decayTime * 0.4)); // Modulator decays faster than carrier for organic sound
    
    // Carrier Amplitude envelope
    carrierGain.gain.setValueAtTime(0, startTime);
    carrierGain.gain.linearRampToValueAtTime(velocity * 0.22, startTime + attackTime);
    carrierGain.gain.exponentialRampToValueAtTime(0.0001, startTime + attackTime + decayTime);
    
    // Wire up FM Synth
    modulator.connect(modGain);
    modGain.connect(carrier.frequency); // Modulates carrier frequency
    carrier.connect(carrierGain);
    carrierGain.connect(outputNode);
    
    // Start oscillators
    carrier.start(startTime);
    modulator.start(startTime);
    
    const duration = attackTime + decayTime;
    carrier.stop(startTime + duration + 0.1);
    modulator.stop(startTime + duration + 0.1);
    
    // Cleanup nodes after playing
    setTimeout(() => {
      carrier.disconnect();
      modulator.disconnect();
      modGain.disconnect();
      carrierGain.disconnect();
      outputNode.disconnect();
    }, (duration + 0.5) * 1000);
  }
}
