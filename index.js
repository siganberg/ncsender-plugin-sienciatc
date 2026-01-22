/**
 * Sienci ATC Plugin for ncSender
 * Pneumatic automatic tool changer for Sienci ATC systems.
 *
 * Copyright (C) 2025 ncSender
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 */

const PLUGIN_ID = 'com.ncsender.sienciatc';

const toFiniteNumber = (value, fallback = 0) => {
  const num = Number.parseFloat(value);
  return Number.isFinite(num) ? num : fallback;
};

const buildInitialConfig = (raw = {}) => ({
  maxTools: toFiniteNumber(raw.maxTools, 6),
  safeZ: toFiniteNumber(raw.safeZ, -5),
  dwellTime: toFiniteNumber(raw.dwellTime, 500),
  clampOutput: raw.clampOutput || 'M64 P0',
  releaseOutput: raw.releaseOutput || 'M65 P0',
  probePosition: {
    x: toFiniteNumber(raw.probePosition?.x, 0),
    y: toFiniteNumber(raw.probePosition?.y, 0),
    z: toFiniteNumber(raw.probePosition?.z, -50)
  },
  probeMaxTravel: toFiniteNumber(raw.probeMaxTravel, 50),
  probeFeedrate: toFiniteNumber(raw.probeFeedrate, 100),
  toolPositions: raw.toolPositions || [],
  setupCompleted: raw.setupCompleted === true
});

export async function onLoad(ctx) {
  ctx.log('Sienci ATC loaded');

  ctx.registerToolMenu('Sienci ATC', async () => {
    ctx.log('Sienci ATC settings opened');

    const storedSettings = ctx.getSettings() || {};
    const initialConfig = buildInitialConfig(storedSettings);
    const initialConfigJson = JSON.stringify(initialConfig)
      .replace(/</g, '\\u003c')
      .replace(/>/g, '\\u003e');

    ctx.showDialog(
      'Sienci ATC',
      /* html */ `
      <style>
        .satc-dialog {
          font-family: var(--font-family);
          color: var(--color-text);
          width: 750px;
          max-height: 85vh;
          display: flex;
          flex-direction: column;
        }

        .satc-wizard {
          display: flex;
          flex-direction: column;
          height: 100%;
        }

        .satc-wizard-progress {
          display: flex;
          justify-content: center;
          padding: 16px 24px;
          background: var(--color-surface-elevated);
          border-bottom: 1px solid var(--color-border);
          gap: 8px;
        }

        .satc-progress-step {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .satc-progress-dot {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: var(--color-surface);
          border: 2px solid var(--color-border);
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 600;
          font-size: 14px;
          color: var(--color-text-secondary);
          transition: all 0.3s ease;
        }

        .satc-progress-dot.active {
          background: var(--color-accent);
          border-color: var(--color-accent);
          color: white;
        }

        .satc-progress-dot.completed {
          background: var(--color-success, #22c55e);
          border-color: var(--color-success, #22c55e);
          color: white;
        }

        .satc-progress-line {
          width: 40px;
          height: 2px;
          background: var(--color-border);
          transition: background 0.3s ease;
        }

        .satc-progress-line.completed {
          background: var(--color-success, #22c55e);
        }

        .satc-wizard-content {
          flex: 1;
          overflow-y: auto;
          padding: 24px;
        }

        .satc-slide {
          display: none;
          animation: fadeIn 0.3s ease;
        }

        .satc-slide.active {
          display: block;
        }

        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .satc-slide-header {
          text-align: center;
          margin-bottom: 24px;
        }

        .satc-slide-title {
          font-size: 1.5rem;
          font-weight: 600;
          margin-bottom: 8px;
          color: var(--color-text);
        }

        .satc-slide-subtitle {
          font-size: 0.95rem;
          color: var(--color-text-secondary);
        }

        .satc-image-placeholder {
          width: 100%;
          height: 300px;
          background: var(--color-surface);
          border: 2px dashed var(--color-border);
          border-radius: var(--radius-medium);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          margin: 24px 0;
          color: var(--color-text-secondary);
        }

        .satc-image-placeholder svg {
          width: 64px;
          height: 64px;
          margin-bottom: 12px;
          opacity: 0.5;
        }

        .satc-image-placeholder span {
          font-size: 0.9rem;
        }

        .satc-instructions {
          background: var(--color-surface);
          border-radius: var(--radius-medium);
          padding: 16px;
          margin-top: 16px;
        }

        .satc-instructions h4 {
          font-size: 0.9rem;
          font-weight: 600;
          margin-bottom: 12px;
          color: var(--color-text);
        }

        .satc-instructions ol {
          margin: 0;
          padding-left: 20px;
        }

        .satc-instructions li {
          margin-bottom: 8px;
          font-size: 0.9rem;
          color: var(--color-text-secondary);
        }

        .satc-wizard-footer {
          display: flex;
          justify-content: space-between;
          padding: 16px 24px;
          background: var(--color-surface-elevated);
          border-top: 1px solid var(--color-border);
        }

        .satc-btn {
          padding: 10px 24px;
          border-radius: var(--radius-small);
          font-size: 0.9rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s ease;
          border: none;
        }

        .satc-btn-secondary {
          background: var(--color-surface);
          color: var(--color-text);
          border: 1px solid var(--color-border);
        }

        .satc-btn-secondary:hover {
          background: var(--color-surface-hover);
        }

        .satc-btn-primary {
          background: var(--color-accent);
          color: white;
        }

        .satc-btn-primary:hover {
          background: var(--color-accent-hover, var(--color-accent));
        }

        .satc-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .satc-form-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
        }

        .satc-form-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .satc-form-group.full-width {
          grid-column: 1 / -1;
        }

        .satc-form-label {
          font-size: 0.85rem;
          font-weight: 500;
          color: var(--color-text);
        }

        .satc-form-input {
          padding: 10px 12px;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-small);
          background: var(--color-surface);
          color: var(--color-text);
          font-size: 0.9rem;
        }

        .satc-form-input:focus {
          outline: none;
          border-color: var(--color-accent);
        }

        .satc-form-hint {
          font-size: 0.8rem;
          color: var(--color-text-secondary);
        }

        .satc-section {
          margin-bottom: 24px;
        }

        .satc-section-title {
          font-size: 1rem;
          font-weight: 600;
          margin-bottom: 16px;
          padding-bottom: 8px;
          border-bottom: 1px solid var(--color-border);
          color: var(--color-text);
        }

        .satc-tool-positions {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
          margin-top: 16px;
        }

        .satc-tool-card {
          background: var(--color-surface);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-medium);
          padding: 12px;
        }

        .satc-tool-card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }

        .satc-tool-card-title {
          font-weight: 600;
          font-size: 0.9rem;
        }

        .satc-tool-card-btn {
          padding: 4px 8px;
          font-size: 0.75rem;
          background: var(--color-accent);
          color: white;
          border: none;
          border-radius: var(--radius-small);
          cursor: pointer;
        }

        .satc-tool-coords {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
        }

        .satc-tool-coord-input {
          padding: 6px 8px;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-small);
          background: var(--color-surface-elevated);
          color: var(--color-text);
          font-size: 0.8rem;
          text-align: center;
        }

        .satc-welcome-features {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 16px;
          margin-top: 24px;
        }

        .satc-feature {
          display: flex;
          gap: 12px;
          padding: 16px;
          background: var(--color-surface);
          border-radius: var(--radius-medium);
        }

        .satc-feature-icon {
          width: 40px;
          height: 40px;
          background: var(--color-accent);
          border-radius: var(--radius-small);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          flex-shrink: 0;
        }

        .satc-feature-text h4 {
          font-size: 0.9rem;
          font-weight: 600;
          margin-bottom: 4px;
        }

        .satc-feature-text p {
          font-size: 0.8rem;
          color: var(--color-text-secondary);
          margin: 0;
        }
      </style>

      <div class="satc-dialog">
        <div class="satc-wizard">
          <div class="satc-wizard-progress">
            <div class="satc-progress-step">
              <div class="satc-progress-dot active" data-step="0">1</div>
            </div>
            <div class="satc-progress-line"></div>
            <div class="satc-progress-step">
              <div class="satc-progress-dot" data-step="1">2</div>
            </div>
            <div class="satc-progress-line"></div>
            <div class="satc-progress-step">
              <div class="satc-progress-dot" data-step="2">3</div>
            </div>
            <div class="satc-progress-line"></div>
            <div class="satc-progress-step">
              <div class="satc-progress-dot" data-step="3">4</div>
            </div>
            <div class="satc-progress-line"></div>
            <div class="satc-progress-step">
              <div class="satc-progress-dot" data-step="4">5</div>
            </div>
          </div>

          <div class="satc-wizard-content">
            <!-- Slide 0: Welcome -->
            <div class="satc-slide active" data-slide="0">
              <div class="satc-slide-header">
                <h2 class="satc-slide-title">Welcome to Sienci ATC Setup</h2>
                <p class="satc-slide-subtitle">Configure your automatic tool changer for uninterrupted, continuous operation.</p>
              </div>

              <div class="satc-welcome-features">
                <div class="satc-feature">
                  <div class="satc-feature-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
                    </svg>
                  </div>
                  <div class="satc-feature-text">
                    <h4>Flexible Tool Capacity</h4>
                    <p>Support for 6 or 12-tool rack configurations</p>
                  </div>
                </div>
                <div class="satc-feature">
                  <div class="satc-feature-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <circle cx="12" cy="12" r="10"/>
                      <path d="M12 6v6l4 2"/>
                    </svg>
                  </div>
                  <div class="satc-feature-text">
                    <h4>Continuous Operation</h4>
                    <p>Eliminates repetitive manual tool swapping</p>
                  </div>
                </div>
                <div class="satc-feature">
                  <div class="satc-feature-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M12 22V8M5 12H2a10 10 0 0 0 20 0h-3"/>
                      <circle cx="12" cy="5" r="3"/>
                    </svg>
                  </div>
                  <div class="satc-feature-text">
                    <h4>Tool Offset Memory</h4>
                    <p>Save and recall your tool length offsets</p>
                  </div>
                </div>
                <div class="satc-feature">
                  <div class="satc-feature-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <circle cx="12" cy="12" r="3"/>
                      <path d="M12 1v6m0 6v10M1 12h6m6 0h10"/>
                    </svg>
                  </div>
                  <div class="satc-feature-text">
                    <h4>High Torque Spindle</h4>
                    <p>2.2kW air-cooled spindle with quiet operation</p>
                  </div>
                </div>
              </div>
            </div>

            <!-- Slide 1: Hardware Overview -->
            <div class="satc-slide" data-slide="1">
              <div class="satc-slide-header">
                <h2 class="satc-slide-title">Hardware Overview</h2>
                <p class="satc-slide-subtitle">Familiarize yourself with the Sienci ATC components.</p>
              </div>

              <div class="satc-image-placeholder" id="satc-img-hardware">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                  <circle cx="8.5" cy="8.5" r="1.5"/>
                  <path d="M21 15l-5-5L5 21"/>
                </svg>
                <span>Hardware diagram placeholder</span>
                <span style="font-size: 0.8rem; margin-top: 4px;">Image will be added later</span>
              </div>

              <div class="satc-instructions">
                <h4>Key Components:</h4>
                <ol>
                  <li><strong>Pneumatic Drawbar</strong> - Clamps and releases the tool holder</li>
                  <li><strong>Tool Holders</strong> - TTS or similar quick-change holders</li>
                  <li><strong>Tool Rack</strong> - Holds tools in fixed positions</li>
                  <li><strong>Air Supply</strong> - Provides pneumatic pressure for operation</li>
                </ol>
              </div>
            </div>

            <!-- Slide 2: Pneumatic Setup -->
            <div class="satc-slide" data-slide="2">
              <div class="satc-slide-header">
                <h2 class="satc-slide-title">Pneumatic Connections</h2>
                <p class="satc-slide-subtitle">Ensure your air supply is properly connected.</p>
              </div>

              <div class="satc-image-placeholder" id="satc-img-pneumatic">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                  <circle cx="8.5" cy="8.5" r="1.5"/>
                  <path d="M21 15l-5-5L5 21"/>
                </svg>
                <span>Pneumatic connection diagram placeholder</span>
                <span style="font-size: 0.8rem; margin-top: 4px;">Image will be added later</span>
              </div>

              <div class="satc-instructions">
                <h4>Setup Steps:</h4>
                <ol>
                  <li>Connect air supply to the solenoid valve (minimum 90 PSI recommended)</li>
                  <li>Connect solenoid output to the drawbar actuator</li>
                  <li>Wire solenoid control to your CNC controller output</li>
                  <li>Test clamp/release manually before proceeding</li>
                </ol>
              </div>
            </div>

            <!-- Slide 3: Tool Rack Setup -->
            <div class="satc-slide" data-slide="3">
              <div class="satc-slide-header">
                <h2 class="satc-slide-title">Tool Rack Positioning</h2>
                <p class="satc-slide-subtitle">Set up your tool rack and record positions.</p>
              </div>

              <div class="satc-image-placeholder" id="satc-img-toolrack">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                  <circle cx="8.5" cy="8.5" r="1.5"/>
                  <path d="M21 15l-5-5L5 21"/>
                </svg>
                <span>Tool rack positioning diagram placeholder</span>
                <span style="font-size: 0.8rem; margin-top: 4px;">Image will be added later</span>
              </div>

              <div class="satc-instructions">
                <h4>Positioning Steps:</h4>
                <ol>
                  <li>Mount the tool rack securely within your machine's travel</li>
                  <li>Ensure adequate clearance for tool insertion/removal</li>
                  <li>Jog to each tool position and record the coordinates</li>
                  <li>Enter positions in the next step (Settings)</li>
                </ol>
              </div>
            </div>

            <!-- Slide 4: Settings -->
            <div class="satc-slide" data-slide="4">
              <div class="satc-slide-header">
                <h2 class="satc-slide-title">Configuration Settings</h2>
                <p class="satc-slide-subtitle">Enter your specific machine parameters.</p>
              </div>

              <div class="satc-section">
                <h3 class="satc-section-title">General Settings</h3>
                <div class="satc-form-grid">
                  <div class="satc-form-group">
                    <label class="satc-form-label">Number of Tools</label>
                    <input type="number" class="satc-form-input" id="satc-max-tools" min="1" max="12" value="${initialConfig.maxTools}">
                    <span class="satc-form-hint">Maximum tools in your rack</span>
                  </div>
                  <div class="satc-form-group">
                    <label class="satc-form-label">Safe Z Height (mm)</label>
                    <input type="number" class="satc-form-input" id="satc-safe-z" step="0.1" value="${initialConfig.safeZ}">
                    <span class="satc-form-hint">Z height for safe travel moves</span>
                  </div>
                  <div class="satc-form-group">
                    <label class="satc-form-label">Dwell Time (ms)</label>
                    <input type="number" class="satc-form-input" id="satc-dwell-time" min="100" max="2000" step="100" value="${initialConfig.dwellTime}">
                    <span class="satc-form-hint">Wait time after clamp/release</span>
                  </div>
                </div>
              </div>

              <div class="satc-section">
                <h3 class="satc-section-title">Pneumatic Control</h3>
                <div class="satc-form-grid">
                  <div class="satc-form-group">
                    <label class="satc-form-label">Clamp Command</label>
                    <input type="text" class="satc-form-input" id="satc-clamp-output" value="${initialConfig.clampOutput}">
                    <span class="satc-form-hint">G-code to engage clamp</span>
                  </div>
                  <div class="satc-form-group">
                    <label class="satc-form-label">Release Command</label>
                    <input type="text" class="satc-form-input" id="satc-release-output" value="${initialConfig.releaseOutput}">
                    <span class="satc-form-hint">G-code to release clamp</span>
                  </div>
                </div>
              </div>

              <div class="satc-section">
                <h3 class="satc-section-title">Tool Length Probe</h3>
                <div class="satc-form-grid">
                  <div class="satc-form-group">
                    <label class="satc-form-label">Probe X</label>
                    <input type="number" class="satc-form-input" id="satc-probe-x" step="0.001" value="${initialConfig.probePosition.x}">
                  </div>
                  <div class="satc-form-group">
                    <label class="satc-form-label">Probe Y</label>
                    <input type="number" class="satc-form-input" id="satc-probe-y" step="0.001" value="${initialConfig.probePosition.y}">
                  </div>
                  <div class="satc-form-group">
                    <label class="satc-form-label">Probe Z</label>
                    <input type="number" class="satc-form-input" id="satc-probe-z" step="0.001" value="${initialConfig.probePosition.z}">
                  </div>
                  <div class="satc-form-group">
                    <label class="satc-form-label">Max Travel (mm)</label>
                    <input type="number" class="satc-form-input" id="satc-probe-travel" min="1" max="100" value="${initialConfig.probeMaxTravel}">
                  </div>
                  <div class="satc-form-group">
                    <label class="satc-form-label">Probe Feedrate (mm/min)</label>
                    <input type="number" class="satc-form-input" id="satc-probe-feedrate" min="10" max="500" value="${initialConfig.probeFeedrate}">
                  </div>
                </div>
              </div>

              <div class="satc-section">
                <h3 class="satc-section-title">Tool Positions (Machine Coordinates)</h3>
                <div class="satc-tool-positions" id="satc-tool-positions">
                  <!-- Tool position cards will be generated dynamically -->
                </div>
              </div>
            </div>
          </div>

          <div class="satc-wizard-footer">
            <button class="satc-btn satc-btn-secondary" id="satc-btn-back" disabled>Back</button>
            <div>
              <button class="satc-btn satc-btn-secondary" id="satc-btn-close" style="margin-right: 8px;">Close</button>
              <button class="satc-btn satc-btn-primary" id="satc-btn-next">Next</button>
            </div>
          </div>
        </div>
      </div>

      <script>
        (function() {
          let currentSlide = 0;
          const totalSlides = 5;
          const initialSettings = ${initialConfigJson};

          const slides = document.querySelectorAll('.satc-slide');
          const dots = document.querySelectorAll('.satc-progress-dot');
          const lines = document.querySelectorAll('.satc-progress-line');
          const btnBack = document.getElementById('satc-btn-back');
          const btnNext = document.getElementById('satc-btn-next');
          const btnClose = document.getElementById('satc-btn-close');

          function updateUI() {
            slides.forEach((slide, index) => {
              slide.classList.toggle('active', index === currentSlide);
            });

            dots.forEach((dot, index) => {
              dot.classList.remove('active', 'completed');
              if (index < currentSlide) {
                dot.classList.add('completed');
                dot.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>';
              } else if (index === currentSlide) {
                dot.classList.add('active');
                dot.textContent = index + 1;
              } else {
                dot.textContent = index + 1;
              }
            });

            lines.forEach((line, index) => {
              line.classList.toggle('completed', index < currentSlide);
            });

            btnBack.disabled = currentSlide === 0;
            btnNext.textContent = currentSlide === totalSlides - 1 ? 'Save & Finish' : 'Next';
          }

          function generateToolCards() {
            const container = document.getElementById('satc-tool-positions');
            const maxTools = parseInt(document.getElementById('satc-max-tools').value) || 6;
            container.innerHTML = '';

            for (let i = 1; i <= maxTools; i++) {
              const pos = initialSettings.toolPositions[i - 1] || { x: 0, y: 0, z: 0 };
              const card = document.createElement('div');
              card.className = 'satc-tool-card';
              card.innerHTML = \`
                <div class="satc-tool-card-header">
                  <span class="satc-tool-card-title">Tool \${i}</span>
                  <button class="satc-tool-card-btn" data-tool="\${i}">Grab</button>
                </div>
                <div class="satc-tool-coords">
                  <input type="number" class="satc-tool-coord-input" data-tool="\${i}" data-axis="x" placeholder="X" step="0.001" value="\${pos.x}">
                  <input type="number" class="satc-tool-coord-input" data-tool="\${i}" data-axis="y" placeholder="Y" step="0.001" value="\${pos.y}">
                  <input type="number" class="satc-tool-coord-input" data-tool="\${i}" data-axis="z" placeholder="Z" step="0.001" value="\${pos.z}">
                </div>
              \`;
              container.appendChild(card);
            }

            container.querySelectorAll('.satc-tool-card-btn').forEach(btn => {
              btn.addEventListener('click', () => {
                const toolNum = btn.dataset.tool;
                console.log('[SienciATC] Grab position for tool', toolNum);
              });
            });
          }

          function collectSettings() {
            const maxTools = parseInt(document.getElementById('satc-max-tools').value) || 6;
            const toolPositions = [];

            for (let i = 1; i <= maxTools; i++) {
              const x = parseFloat(document.querySelector(\`input[data-tool="\${i}"][data-axis="x"]\`)?.value) || 0;
              const y = parseFloat(document.querySelector(\`input[data-tool="\${i}"][data-axis="y"]\`)?.value) || 0;
              const z = parseFloat(document.querySelector(\`input[data-tool="\${i}"][data-axis="z"]\`)?.value) || 0;
              toolPositions.push({ x, y, z });
            }

            return {
              maxTools,
              safeZ: parseFloat(document.getElementById('satc-safe-z').value) || -5,
              dwellTime: parseInt(document.getElementById('satc-dwell-time').value) || 500,
              clampOutput: document.getElementById('satc-clamp-output').value || 'M64 P0',
              releaseOutput: document.getElementById('satc-release-output').value || 'M65 P0',
              probePosition: {
                x: parseFloat(document.getElementById('satc-probe-x').value) || 0,
                y: parseFloat(document.getElementById('satc-probe-y').value) || 0,
                z: parseFloat(document.getElementById('satc-probe-z').value) || -50
              },
              probeMaxTravel: parseFloat(document.getElementById('satc-probe-travel').value) || 50,
              probeFeedrate: parseFloat(document.getElementById('satc-probe-feedrate').value) || 100,
              toolPositions,
              setupCompleted: true
            };
          }

          async function saveAndClose() {
            const newSettings = collectSettings();
            try {
              const response = await fetch('/api/plugins/${PLUGIN_ID}/settings', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newSettings)
              });
              if (response.ok) {
                window.postMessage({ type: 'close-plugin-dialog' }, '*');
              } else {
                console.error('[SienciATC] Failed to save settings:', response.status);
              }
            } catch (error) {
              console.error('[SienciATC] Failed to save settings:', error);
            }
          }

          btnNext.addEventListener('click', () => {
            if (currentSlide < totalSlides - 1) {
              currentSlide++;
              updateUI();
              if (currentSlide === 4) {
                generateToolCards();
              }
            } else {
              saveAndClose();
            }
          });

          btnBack.addEventListener('click', () => {
            if (currentSlide > 0) {
              currentSlide--;
              updateUI();
            }
          });

          btnClose.addEventListener('click', () => {
            window.postMessage({ type: 'close-plugin-dialog' }, '*');
          });

          document.getElementById('satc-max-tools')?.addEventListener('change', generateToolCards);

          updateUI();

          if (initialSettings.setupCompleted) {
            currentSlide = 4;
            updateUI();
            generateToolCards();
          }
        })();
      </script>
    `
    );
  });
}

export async function onUnload(ctx) {
  ctx.log('Sienci ATC unloading');
}
