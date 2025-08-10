// --- DOM Elements ---
// Get important elements from the page to interact with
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

// List of controls to enable/disable when algorithm runs
const mainControls = [generateArrayBtn, arraySizeSlider, speedSlider, algorithmSelect, searchValueInput];

// --- State Variables ---
// Variables to keep track of the current state of the app
let mainArray = [];          // The array of numbers to be visualized
let isRunning = false;       // Whether an algorithm is currently running
let isPaused = false;        // Whether the animation is paused
let stopSignal = false;      // Signal to stop the algorithm immediately
let sortedIndices = [];      // Indices marked as sorted (green color)
let isSorted = false;        // Flag to check if array is sorted
let stepPromiseResolve = null; // Promise resolver for controlling step-by-step animation

// --- Time and Space Complexity info for algorithms ---
const algorithmComplexities = {
    bubbleSort: { time: 'O(n²) Avg/Worst, O(n) Best', space: 'O(1)' },
    selectionSort: { time: 'O(n²) Best/Avg/Worst', space: 'O(1)' },
    insertionSort: { time: 'O(n²) Avg/Worst, O(n) Best', space: 'O(1)' },
    mergeSort: { time: 'O(n log n) Best/Avg/Worst', space: 'O(n)' },
    quickSort: { time: 'O(n log n) Avg/Best, O(n²) Worst', space: 'O(log n)' },
    linearSearch: { time: 'O(n) Avg/Worst, O(1) Best', space: 'O(1)' },
    binarySearch: { time: 'O(log n) Avg/Worst, O(1) Best', space: 'O(1)' },
};

// --- Helper Functions ---

/**
 * Waits for a delay based on speed slider or waits for a step button press if paused.
 * Returns a promise that resolves when time passes or user steps forward.
 */
function waitForStep() {
    return new Promise((resolve, reject) => {
        // If stop signal is given, reject the promise to end animation early
        if (stopSignal) return reject(new Error("Stopped by user"));
        
        // Save the resolve function to call it later (for step button or resume)
        stepPromiseResolve = resolve;

        // If not paused, automatically resolve after delay based on speed slider
        if (!isPaused) {
            const delay = 101 - speedSlider.value; // Higher slider = faster speed
            setTimeout(() => {
                // Make sure promise wasn't already resolved by step or stop
                if (stepPromiseResolve === resolve) {
                    stepPromiseResolve();
                    stepPromiseResolve = null;
                }
            }, delay);
        }
        // If paused, will resolve only on step button press
    });
}

/**
 * Enable or disable main controls like sliders and buttons.
 * @param {boolean} state - true to disable, false to enable
 */
function toggleMainControls(state) {
    mainControls.forEach(control => control.disabled = state);
}

/**
 * Show a message to the user in the message area with optional color.
 * @param {string} msg - The message text
 * @param {string} color - CSS class for text color (default yellow)
 */
function showMessage(msg, color = 'text-yellow-400') {
    messageArea.textContent = msg;
    messageArea.className = `text-center text-lg h-8 mb-4 ${color}`;
}

// --- Core Functions ---

/**
 * Generates a new random array based on size slider and renders it.
 * Does nothing if algorithm is currently running.
 */
function generateArray() {
    if (isRunning) return; // Prevent changes during execution
    sortedIndices = [];
    isSorted = false;
    mainArray = [];
    const size = arraySizeSlider.value;
    for (let i = 0; i < size; i++) {
        // Random values between 5 and 100
        mainArray.push(Math.floor(Math.random() * (100 - 5 + 1)) + 5);
    }
    renderArray();
}

/**
 * Renders the array bars on screen, with optional highlighting for comparing, found, or sorted.
 * @param {Object} highlights - Object with arrays of indices to highlight
 */
function renderArray(highlights = {}) {
    const { comparing = [], found = [], sorted = sortedIndices } = highlights;
    visualizationArea.innerHTML = ''; // Clear previous bars
    const barWidth = Math.max(1, Math.floor(800 / mainArray.length) - 4); // Adjust width for size

    mainArray.forEach((value, index) => {
        const bar = document.createElement('div');
        bar.classList.add('bar');
        bar.style.height = `${value * 3.5}px`; // Scale bar height
        bar.style.width = `${barWidth}px`;

        // Show value text if array is small (easy to read)
        if (mainArray.length < 50) {
             bar.textContent = value;
             bar.style.color = 'black';
             bar.style.fontSize = '10px';
             bar.style.textAlign = 'center';
             bar.style.paddingTop = '2px';
        }

        // Apply color classes based on highlights
        if (sorted.includes(index)) bar.classList.add('sorted');
        if (found.includes(index)) bar.classList.add('found');
        else if (comparing.includes(index)) bar.classList.add('comparing');

        visualizationArea.appendChild(bar);
    });
}

/**
 * Animates the final step of sorting, marking all bars as sorted.
 * Waits for user step or delay.
 */
async function finalSortAnimation() {
    isSorted = true;
    for (let i = 0; i < mainArray.length; i++) {
        if(stopSignal) return;
        if (!sortedIndices.includes(i)) sortedIndices.push(i);
    }
    renderArray({ sorted: sortedIndices });
    await waitForStep();
}

/**
 * Updates the UI controls based on selected algorithm.
 * Shows/hides search input and updates complexity info.
 */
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

// --- Sorting and Searching Algorithms ---

// Each algorithm uses 'await waitForStep()' to pause animation between steps

async function linearSearch(target) {
    for (let i = 0; i < mainArray.length; i++) {
        renderArray({ comparing: [i] });
        await waitForStep();
        if (mainArray[i] === target) {
            renderArray({ found: [i] });
            showMessage(`Value ${target} found at index ${i}.`, 'text-green-400');
            return;
        }
    }
    showMessage(`Value ${target} not found in the array.`, 'text-red-400');
    renderArray();
}

async function binarySearch(target) {
    // If array not sorted, sort it first using quicksort
    if (!isSorted) {
        showMessage('Array not sorted. Sorting with QuickSort first...');
        mainArray.sort((a, b) => a - b);
        await finalSortAnimation();
        await waitForStep();
    }
    let low = 0, high = mainArray.length - 1;
    while (low <= high) {
        if(stopSignal) throw new Error("Stopped by user");
        let mid = Math.floor((low + high) / 2);
        renderArray({ comparing: [low, high], found: [mid] });
        await waitForStep();
        if (mainArray[mid] === target) {
            renderArray({ found: [mid] });
            showMessage(`Value ${target} found at index ${mid}.`, 'text-green-400');
            return;
        } else if (mainArray[mid] < target) {
            low = mid + 1;
        } else {
            high = mid - 1;
        }
    }
    showMessage(`Value ${target} not found in the array.`, 'text-red-400');
    renderArray();
}

async function bubbleSort() {
    let n = mainArray.length;
    for (let i = 0; i < n - 1; i++) {
        for (let j = 0; j < n - i - 1; j++) {
            renderArray({ comparing: [j, j + 1] });
            await waitForStep();
            if (mainArray[j] > mainArray[j + 1]) {
                // Swap elements
                [mainArray[j], mainArray[j + 1]] = [mainArray[j + 1], mainArray[j]];
                renderArray({ found: [j, j + 1] });
                await waitForStep();
            }
        }
        // Mark the last element of this pass as sorted
        sortedIndices.push(n - 1 - i);
    }
    sortedIndices.push(0);
}

async function selectionSort() {
    let n = mainArray.length;
    for (let i = 0; i < n - 1; i++) {
        let min_idx = i;
        for (let j = i + 1; j < n; j++) {
            renderArray({ comparing: [j, min_idx] });
            await waitForStep();
            if (mainArray[j] < mainArray[min_idx]) min_idx = j;
        }
        // Swap the found minimum element with the first element
        [mainArray[i], mainArray[min_idx]] = [mainArray[min_idx], mainArray[i]];
        renderArray({ found: [i, min_idx] });
        await waitForStep();
        sortedIndices.push(i);
    }
    sortedIndices.push(mainArray.length - 1);
}

async function insertionSort() {
    let n = mainArray.length;
    sortedIndices.push(0); // First element considered sorted
    for (let i = 1; i < n; i++) {
        let key = mainArray[i];
        let j = i - 1;
        renderArray({ found: [i], comparing: j < 0 ? [] : [j] });
        await waitForStep();
        // Move elements greater than key one position ahead
        while (j >= 0 && mainArray[j] > key) {
            mainArray[j + 1] = mainArray[j];
            renderArray({ found: [j + 1], comparing: [j] });
            await waitForStep();
            j = j - 1;
        }
        mainArray[j + 1] = key;
        renderArray({ found: [j + 1] });
        await waitForStep();
    }
}

async function mergeSort() {
    await mergeSortRecursive(0, mainArray.length - 1);
}

async function mergeSortRecursive(l, r) {
    if (l >= r) {
        if(l === r) sortedIndices.push(l); // Single element is sorted
        return;
    }
    const m = l + Math.floor((r - l) / 2);
    await mergeSortRecursive(l, m);
    await mergeSortRecursive(m + 1, r);
    await merge(l, m, r);
}

async function merge(l, m, r) {
    const n1 = m - l + 1, n2 = r - m;
    let L = new Array(n1), R = new Array(n2);
    for (let i = 0; i < n1; i++) L[i] = mainArray[l + i];
    for (let j = 0; j < n2; j++) R[j] = mainArray[m + 1 + j];

    let i = 0, j = 0, k = l;
    while (i < n1 && j < n2) {
        renderArray({ comparing: [l + i, m + 1 + j] });
        await waitForStep();
        if (L[i] <= R[j]) {
            mainArray[k] = L[i];
            i++;
        } else {
            mainArray[k] = R[j];
            j++;
        }
        renderArray({ found: [k] });
        await waitForStep();
        k++;
    }
    while (i < n1) {
        mainArray[k] = L[i];
        renderArray({ found: [k] });
        await waitForStep();
        i++; k++;
    }
    while (j < n2) {
        mainArray[k] = R[j];
        renderArray({ found: [k] });
        await waitForStep();
        j++; k++;
    }
}

async function quickSort() {
    await quickSortRecursive(0, mainArray.length - 1);
}

async function quickSortRecursive(low, high) {
    if (low < high) {
        let pi = await partition(low, high);
        sortedIndices.push(pi);
        await quickSortRecursive(low, pi - 1);
        await quickSortRecursive(pi + 1, high);
    } else {
        if(low === high) sortedIndices.push(low);
    }
}

async function partition(low, high) {
    let pivot = mainArray[high];
    let i = (low - 1);
    for (let j = low; j <= high - 1; j++) {
        renderArray({ comparing: [j, high] });
        await waitForStep();
        if (mainArray[j] < pivot) {
            i++;
            [mainArray[i], mainArray[j]] = [mainArray[j], mainArray[i]];
            renderArray({ found: [i, j] });
            await waitForStep();
        }
    }
    [mainArray[i + 1], mainArray[high]] = [mainArray[high], mainArray[i + 1]];
    renderArray({ found: [i + 1, high] });
    await waitForStep();
    return (i + 1);
}

// --- Event Listeners ---
// Buttons and controls to handle user actions

generateArrayBtn.addEventListener('click', generateArray);
arraySizeSlider.addEventListener('input', generateArray);
algorithmSelect.addEventListener('change', updateUI);

stopBtn.addEventListener('click', () => { 
    stopSignal = true; 
    if (stepPromiseResolve) {
        stepPromiseResolve(); // Unblock waitForStep promise on stop
        stepPromiseResolve = null;
    }
});

stepBtn.addEventListener('click', () => {
    if (isPaused && stepPromiseResolve) {
        stepPromiseResolve(); // Advance one step if paused
        stepPromiseResolve = null;
    }
});

actionBtn.addEventListener('click', async () => {
    // Handle Pause/Resume
    if (isRunning) {
        isPaused = !isPaused;
        actionBtn.textContent = isPaused ? 'Resume' : 'Pause';
        stepBtn.disabled = !isPaused;
        if (!isPaused && stepPromiseResolve) {
            stepPromiseResolve(); // Resume animation
            stepPromiseResolve = null;
        }
        return;
    }

    // Start new execution
    isRunning = true;
    isPaused = false;
    stopSignal = false;
    toggleMainControls(true); // Disable controls while running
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
                    case 'linearSearch': await linearSearch(target); break;
                    case 'binarySearch': await binarySearch(target); break;
                }
            }
        } else {
             switch (selectedAlgorithm) {
                case 'bubbleSort': await bubbleSort(); break;
                case 'selectionSort': await selectionSort(); break;
                case 'insertionSort': await insertionSort(); break;
                case 'mergeSort': await mergeSort(); break;
                case 'quickSort': await quickSort(); break;
            }
            await finalSortAnimation();
            if(!stopSignal) showMessage('Complete!', 'text-green-400');
        }
    } catch (error) {
        if (error.message === "Stopped by user") {
            showMessage('Algorithm stopped by user.', 'text-red-400');
        } else {
            showMessage('An unexpected error occurred.', 'text-red-400');
            console.error(error);
        }
    } finally {
        // Reset states and controls after execution
        isRunning = false;
        isPaused = false;
        toggleMainControls(false);
        updateUI(); // Reset button text
        stopBtn.disabled = true;
        stepBtn.disabled = true;
    }
});

// --- Initial Setup ---
// Generate initial array and update UI when page loads
window.onload = () => {
    generateArray();
    updateUI();
};
