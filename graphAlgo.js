// --- DOM Elements ---
const visualizationArea = document.getElementById('visualizationArea');
const generateArrayBtn = document.getElementById('generateArray');
const actionBtn = document.getElementById('actionButton');
const stopBtn = document.getElementById('stopButton');
const stepBtn = document.getElementById('stepButton');
const arraySizeSlider = document.getElementById('arraySize');
const speedSlider = document.getElementById('speed');
const algorithmSelect = document.getElementById('algorithmSelect');
const searchValueInput = document.getElementById('searchValue');
const searchContainer = document.getElementById('search-container');
const messageArea = document.getElementById('messageArea');
const timeComplexityEl = document.getElementById('timeComplexity');
const spaceComplexityEl = document.getElementById('spaceComplexity');

const mainControls = [
  generateArrayBtn,
  arraySizeSlider,
  speedSlider,
  algorithmSelect,
  searchValueInput,
];

// State variables
let mainArray = [];
let isRunning = false;
let isPaused = false;
let stopSignal = false;
let sortedIndices = [];
let isSorted = false;
let stepPromiseResolve = null;

// Complexity info
const algorithmComplexities = {
  bubbleSort: { time: 'O(n²) Avg/Worst, O(n) Best', space: 'O(1)' },
  selectionSort: { time: 'O(n²) Best/Avg/Worst', space: 'O(1)' },
  insertionSort: { time: 'O(n²) Avg/Worst, O(n) Best', space: 'O(1)' },
  mergeSort: { time: 'O(n log n) Best/Avg/Worst', space: 'O(n)' },
  quickSort: { time: 'O(n log n) Avg/Best, O(n²) Worst', space: 'O(log n)' },
  linearSearch: { time: 'O(n) Avg/Worst, O(1) Best', space: 'O(1)' },
  binarySearch: { time: 'O(log n) Avg/Worst, O(1) Best', space: 'O(1)' },
};

// Helper Functions
function waitForStep() {
  return new Promise((resolve, reject) => {
    if (stopSignal) return reject(new Error('Stopped by user'));
    stepPromiseResolve = resolve;
    if (!isPaused) {
      const delay = 101 - speedSlider.value;
      setTimeout(() => {
        if (stepPromiseResolve === resolve) {
          stepPromiseResolve();
          stepPromiseResolve = null;
        }
      }, delay);
    }
  });
}

function toggleMainControls(state) {
  mainControls.forEach((control) => (control.disabled = state));
}

function showMessage(msg, color = 'text-yellow-400') {
  messageArea.textContent = msg;
  messageArea.className = `text-center text-lg h-8 mb-4 ${color}`;
}

// Core Functions
function generateArray() {
  if (isRunning) return;
  sortedIndices = [];
  isSorted = false;
  mainArray = [];
  const size = arraySizeSlider.value;
  for (let i = 0; i < size; i++) {
    mainArray.push(Math.floor(Math.random() * (100 - 5 + 1)) + 5);
  }
  renderArray();
}

function renderArray(highlights = {}) {
  const { comparing = [], found = [], sorted = sortedIndices } = highlights;
  visualizationArea.innerHTML = '';
  const barWidth = Math.max(1, Math.floor(800 / mainArray.length) - 4);

  mainArray.forEach((value, index) => {
    const bar = document.createElement('div');
    bar.classList.add('bar');
    bar.style.height = `${value * 3.5}px`;
    bar.style.width = `${barWidth}px`;

    if (mainArray.length < 50) {
      bar.textContent = value;
      bar.style.color = 'black';
      bar.style.fontSize = '10px';
      bar.style.textAlign = 'center';
      bar.style.paddingTop = '2px';
    }

    if (sorted.includes(index)) bar.classList.add('sorted');
    if (found.includes(index)) bar.classList.add('found');
    else if (comparing.includes(index)) bar.classList.add('comparing');

    visualizationArea.appendChild(bar);
  });
}

async function finalSortAnimation() {
  isSorted = true;
  for (let i = 0; i < mainArray.length; i++) {
    if (stopSignal) return;
    if (!sortedIndices.includes(i)) sortedIndices.push(i);
  }
  renderArray({ sorted: sortedIndices });
  await waitForStep();
}

// Update UI when algorithm changes
function updateUI() {
  const selectedAlgorithm = algorithmSelect.value;
  if (selectedAlgorithm.includes('Search')) {
    actionBtn.textContent = 'Search!';
    searchContainer.style.display = 'block';
  } else {
    actionBtn.textContent = 'Sort!';
    searchContainer.style.display = 'none';
  }
  const complexity = algorithmComplexities[selectedAlgorithm];
  timeComplexityEl.textContent = complexity.time;
  spaceComplexityEl.textContent = complexity.space;
}

// Sorting and searching algorithms (as before)...

// --- linearSearch, binarySearch, bubbleSort, selectionSort, insertionSort, mergeSort, quickSort ... (same as previous code) ---

// Add event listeners
generateArrayBtn.addEventListener('click', generateArray);
arraySizeSlider.addEventListener('input', generateArray);
algorithmSelect.addEventListener('change', updateUI);

stopBtn.addEventListener('click', () => {
  stopSignal = true;
  if (stepPromiseResolve) {
    stepPromiseResolve();
    stepPromiseResolve = null;
  }
});

stepBtn.addEventListener('click', () => {
  if (isPaused && stepPromiseResolve) {
    stepPromiseResolve();
    stepPromiseResolve = null;
  }
});

actionBtn.addEventListener('click', async () => {
  if (isRunning) {
    isPaused = !isPaused;
    actionBtn.textContent = isPaused ? 'Resume' : 'Pause';
    stepBtn.disabled = !isPaused;
    if (!isPaused && stepPromiseResolve) {
      stepPromiseResolve();
      stepPromiseResolve = null;
    }
    return;
  }

  isRunning = true;
  isPaused = false;
  stopSignal = false;
  toggleMainControls(true);
  actionBtn.textContent = 'Pause';
  stopBtn.disabled = false;
  stepBtn.disabled = true;
  sortedIndices = [];
  showMessage('');

  const selectedAlgorithm = algorithmSelect.value;

  try {
    if (selectedAlgorithm.includes('Search')) {
      const target = parseInt(searchValueInput.value, 10);
      if (isNaN(target)) {
        showMessage('Please enter a valid number to search.', 'text-red-400');
      } else {
        switch (selectedAlgorithm) {
          case 'linearSearch':
            await linearSearch(target);
            break;
          case 'binarySearch':
            await binarySearch(target);
            break;
        }
      }
    } else {
      switch (selectedAlgorithm) {
        case 'bubbleSort':
          await bubbleSort();
          break;
        case 'selectionSort':
          await selectionSort();
          break;
        case 'insertionSort':
          await insertionSort();
          break;
        case 'mergeSort':
          await mergeSort();
          break;
        case 'quickSort':
          await quickSort();
          break;
      }
      await finalSortAnimation();
      if (!stopSignal) showMessage('Complete!', 'text-green-400');
    }
  } catch (error) {
    if (error.message === 'Stopped by user') {
      showMessage('Algorithm stopped by user.', 'text-red-400');
    } else {
      showMessage('An unexpected error occurred.', 'text-red-400');
      console.error(error);
    }
  } finally {
    isRunning = false;
    isPaused = false;
    toggleMainControls(false);
    updateUI();
    stopBtn.disabled = true;
    stepBtn.disabled = true;
  }
});

window.onload = () => {
  generateArray();
  updateUI();
};
