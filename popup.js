const enabled = document.getElementById('enabled');
const status = document.getElementById('status');
const frameInputs = document.querySelectorAll('input[name="frame"]');
const presetButtons = document.querySelectorAll('[data-preset]');
const sliders = document.querySelectorAll('input[type="range"]');

function showValue(slider) {
  const unit = slider.id === 'filterBlur' ? 'px' : '%';
  document.getElementById(slider.id + 'Value').textContent = slider.value + unit;
}

function selectPreset(name) {
  for (const button of presetButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.preset === name));
  }
}

function showStatus() {
  status.textContent = enabled.checked ? 'Replacing thumbnails' : 'Showing YouTube originals';
}

function save(patch) {
  chrome.storage.local.set(patch, () => {
    if (chrome.runtime.lastError) status.textContent = 'Could not save settings';
  });
}

function showFilters(values) {
  for (const slider of sliders) {
    slider.value = values[slider.id];
    showValue(slider);
  }
  selectPreset(values.filterPreset);
}

for (const control of document.querySelectorAll('input, button')) control.disabled = true;

chrome.storage.local.get(DEFAULTS, values => {
  if (chrome.runtime.lastError) {
    status.textContent = 'Could not load settings';
    return;
  }

  enabled.checked = values.enabled;
  showStatus();
  for (const input of frameInputs) input.checked = Number(input.value) === normalizeFrame(values.frameNumber);
  showFilters(values);
  for (const control of document.querySelectorAll('input, button')) control.disabled = false;
});

enabled.addEventListener('change', () => {
  showStatus();
  save({ enabled: enabled.checked });
});

for (const input of frameInputs) {
  input.addEventListener('change', () => save({ frameNumber: Number(input.value) }));
}

for (const button of presetButtons) {
  button.addEventListener('click', () => {
    const name = button.dataset.preset;
    const patch = { ...PRESETS[name], filterPreset: name };
    showFilters(patch);
    save(patch);
  });
}

for (const slider of sliders) {
  slider.addEventListener('input', () => {
    showValue(slider);
    selectPreset('custom');
  });
  slider.addEventListener('change', () => {
    save({ [slider.id]: Number(slider.value), filterPreset: 'custom' });
  });
}
