/* =============================================================
   SPEECH PERCEPTION EXPERIMENT
   Two-phase design:
     Phase 1 — Identification   (9 stimuli × 8 reps = 72 trials)
     Phase 2 — Discrimination   (40 pairs  × 8 reps = 320 trials)
   Participants are randomly assigned to:
     'released'   → released_identification / released_discrimination
     'unreleased' → unreleased_identification / unreleased_discrimination
   ============================================================= */


// -------------------------------------------------------------
// 1. CONDITION ASSIGNMENT
//    Randomly assign on first load; store in sessionStorage so
//    a page refresh within the same session keeps the same condition.
// -------------------------------------------------------------

const CONDITION = (() => {
  let stored = sessionStorage.getItem('condition');
  if (!stored) {
    stored = Math.random() < 0.5 ? 'released' : 'unreleased';
    sessionStorage.setItem('condition', stored);
  }
  return stored;
})();

// A short participant ID (timestamp-based) used when saving data
const PARTICIPANT_ID = (() => {
  let stored = sessionStorage.getItem('participant_id');
  if (!stored) {
    stored = 'P_' + Date.now();
    sessionStorage.setItem('participant_id', stored);
  }
  return stored;
})();


// -------------------------------------------------------------
// 2. STIMULUS PATHS
//    All paths are relative to index.html.
//    Edit STIMULI_ROOT if you move the stimuli folder.
// -------------------------------------------------------------

const STIMULI_ROOT = 'stimuli/';

// --- Identification stimuli ---
// Unreleased: bead_step1.wav … bead_step9.wav
// Released:   step1_released.wav … step9_released.wav
function identificationPath(step) {
  if (CONDITION === 'released') {
    return `${STIMULI_ROOT}released_identification/step${step}_released.wav`;
  } else {
    return `${STIMULI_ROOT}unreleased_identification/bead_step${step}.wav`;
  }
}

// --- Discrimination stimuli ---
// Sub-folders: high/, medium/, low/, same/
// File names:  high_diff_01.wav … low_diff_08.wav … same_01.wav …
function discriminationPath(subfolder, filename) {
  return `${STIMULI_ROOT}${CONDITION}_discrimination/${subfolder}/${filename}`;
}

// Build the flat list of all discrimination files
function buildDiscriminationFiles() {
  const files = [];

  // high: 7 pairs
  for (let i = 1; i <= 7; i++) {
    const n = String(i).padStart(2, '0');
    files.push({
      path: discriminationPath('high', `high_diff_${n}.wav`),
      contrast: 'high',
      trial_type: 'different',
      pair_id: `high_diff_${n}`
    });
  }

  // medium: 8 pairs
  for (let i = 1; i <= 8; i++) {
    const n = String(i).padStart(2, '0');
    files.push({
      path: discriminationPath('medium', `medium_diff_${n}.wav`),
      contrast: 'medium',
      trial_type: 'different',
      pair_id: `medium_diff_${n}`
    });
  }

  // low: 8 pairs
  for (let i = 1; i <= 8; i++) {
    const n = String(i).padStart(2, '0');
    files.push({
      path: discriminationPath('low', `low_diff_${n}.wav`),
      contrast: 'low',
      trial_type: 'different',
      pair_id: `low_diff_${n}`
    });
  }

  // same: 17 pairs
  for (let i = 1; i <= 17; i++) {
    const n = String(i).padStart(2, '0');
    files.push({
      path: discriminationPath('same', `same_${n}.wav`),
      contrast: 'none',
      trial_type: 'same',
      pair_id: `same_${n}`
    });
  }

  return files;  // 40 entries total
}

const DISCRIMINATION_FILES = buildDiscriminationFiles();


// -------------------------------------------------------------
// 3. PRELOAD LISTS
//    Collect every audio file that will be played so jsPsych
//    can preload them before the experiment starts.
// -------------------------------------------------------------

const identificationAudio = Array.from({ length: 9 }, (_, i) => identificationPath(i + 1));
const discriminationAudio = DISCRIMINATION_FILES.map(f => f.path);
const allAudio = [...identificationAudio, ...discriminationAudio];


// -------------------------------------------------------------
// 4. HELPER: Fisher-Yates shuffle (in-place)
// -------------------------------------------------------------

function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}
// -------------------------------------------------------------
// 5. CONSENT AND DEMOGRAPHICS
//    Placed before trial builders so they are defined before
//    being pushed onto the timeline.
// -------------------------------------------------------------

// --- Consent form ---
// Two choices: agree proceeds, disagree aborts the experiment.
const consent = {
  type: jsPsychHtmlButtonResponse,
  stimulus: `
    <div class="instructions">
      <h2>Participant Information and Consent</h2>
      <p>Thank you for taking part in this speech perception experiment.</p>
      <p>The experiment has <strong>two parts</strong> and will take approximately
       <strong>14 minutes</strong> in total.</p>
      <p>Please use headphones if possible and find a quiet place to complete the experiment without interruptions.All data are collected
         anonymously and will be used for research purposes only.</p>
      <p>By clicking <strong>I agree</strong> you confirm that you are
         18 or older and consent to participate in this study.</p>
    </div>`,
  choices: ['I agree', 'I do not agree'],
  data: { trial_id: 'consent' },
  on_finish: function(data) {
    if (data.response === 1) {
      jsPsych.abortExperiment(
        'You chose not to participate. Thank you for your time. You may now close this window.'
      );
    }
  }
};

// --- Demographic questionnaire ---
// Device and age checks abort the experiment early if criteria are not met.
// All responses are added as global data properties.
const demographics = {
  type: jsPsychSurveyHtmlForm,
  preamble: `
    <div class="instructions">
      <h2>Background Information</h2>
      <p>Please complete the short questionnaire below before the experiment begins.</p>
    </div>`,
  html: `
    <div class="instructions" style="margin-top: 0;">
      <p>
        <label>Age:
          <input name="age" type="number" min="18" max="99" required
                 style="width:70px; margin-left:8px;">
        </label>
      </p>
      <p>
        <label>Gender:
          <input name="gender" type="text"
                 style="margin-left:8px;">
        </label>
      </p>
      <p>
        <label>Native language (L1):
          <input name="l1" type="text" required
                 style="margin-left:8px;">
        </label>
      </p>
      <p>
        <label>Other languages you speak:
          <input name="other_langs" type="text"
                 style="margin-left:8px;">
        </label>
      </p>
      <p>
        <label>Device you are using:
          <select name="device" required style="margin-left:8px;">
            <option value="">— please select —</option>
            <option value="desktop">Desktop or laptop</option>
            <option value="tablet">Tablet</option>
            <option value="phone">Phone</option>
          </select>
        </label>
      </p>
    </div>`,
  data: { trial_id: 'demographics' },
  on_finish: function(data) {
    if (!data.response) return;
    const resp = data.response;

    // Require desktop or laptop
    if (resp.device === 'tablet' || resp.device === 'phone') {
      jsPsych.abortExperiment(
        'This experiment requires a desktop or laptop computer. Thank you for your interest.'
      );
    }

    // Require age 18+
    if (parseInt(resp.age) < 18) {
      jsPsych.abortExperiment(
        'You must be 18 or older to participate. Thank you for your interest.'
      );
    }

    // Attach responses to every subsequent data row
    jsPsych.data.addProperties(resp);
  }
};

// -------------------------------------------------------------
// 5. TRIAL BUILDERS
// -------------------------------------------------------------

// --- 5a. Identification trial ---
// Plays one stimulus; participant clicks "bead" or "beat".
// Button order is fixed (bead = index 0, beat = index 1) so
// response coding is unambiguous: 0 = "bead", 1 = "beat".
function makeIdentificationTrial(step, trialNumber, totalTrials) {
  return {
    type: jsPsychAudioButtonResponse,
    stimulus: identificationPath(step),
    choices: ['bead', 'beat'],
    prompt: `
      <div class="phase-label">Phase 1 — Identification</div>
      <p>Listen to the word and click what you heard.</p>
      <div class="trial-counter">Trial ${trialNumber} of ${totalTrials}</div>
    `,
    response_allowed_while_playing: false,  // must wait for audio to finish
    trial_ends_after_audio: false,
    data: {
      phase: 'identification',
      condition: CONDITION,
      participant_id: PARTICIPANT_ID,
      step: step,
      stimulus_file: identificationPath(step)
    }
  };
}

// --- 5b. Discrimination trial ---
// Plays a pre-concatenated two-stimulus file (S1 + ISI + S2).
// Participant clicks "same" or "different".
// Button order: same = index 0, different = index 1.
function makeDiscriminationTrial(fileInfo, trialNumber, totalTrials) {
  return {
    type: jsPsychAudioButtonResponse,
    stimulus: fileInfo.path,
    choices: ['same', 'different'],
    prompt: `
      <div class="phase-label">Phase 2 — Discrimination</div>
      <p>Listen to the two sounds.<br>Are they the <strong>same</strong> or <strong>different</strong>?</p>
      <div class="trial-counter">Trial ${trialNumber} of ${totalTrials}</div>
    `,
    response_allowed_while_playing: false,
    trial_ends_after_audio: false,
    data: {
      phase: 'discrimination',
      condition: CONDITION,
      participant_id: PARTICIPANT_ID,
      contrast: fileInfo.contrast,
      trial_type: fileInfo.trial_type,   // 'same' or 'different'
      pair_id: fileInfo.pair_id,
      stimulus_file: fileInfo.path,
      // Correct answer coded numerically: same=0, different=1
      correct_response: fileInfo.trial_type === 'same' ? 0 : 1
    }
  };
}

// --- 5c. Inter-trial fixation (500 ms blank) ---
const fixationTrial = {
  type: jsPsychHtmlKeyboardResponse,
  stimulus: '<div class="fixation">+</div>',
  choices: 'NO_KEYS',
  trial_duration: 500,
  data: { phase: 'fixation' }
};


// -------------------------------------------------------------
// 6. BUILD TRIAL SEQUENCES
// -------------------------------------------------------------

// --- 6a. Identification sequence ---
// 9 steps × 8 repetitions = 72 trials, fully shuffled.
function buildIdentificationTrials() {
  const REPS = 8;
  const steps = [];
  for (let rep = 0; rep < REPS; rep++) {
    for (let step = 1; step <= 9; step++) {
      steps.push(step);
    }
  }
  shuffle(steps);  // randomize across all 72

  const total = steps.length;
  const trials = [];
  steps.forEach((step, idx) => {
    trials.push(fixationTrial);
    trials.push(makeIdentificationTrial(step, idx + 1, total));
  });
  return trials;  // 144 entries (fixation + trial alternating)
}

// --- 6b. Discrimination sequence ---
// 40 pairs × 8 repetitions = 320 trials, fully shuffled in one block.
// All contrast sizes and same trials are interleaved.
function buildDiscriminationTrials() {
  const REPS = 6;
  const pool = [];
  for (let rep = 0; rep < REPS; rep++) {
    DISCRIMINATION_FILES.forEach(f => pool.push(f));
  }
  shuffle(pool);  // randomize all 320

  const total = pool.length;
  const trials = [];
  pool.forEach((fileInfo, idx) => {
    trials.push(fixationTrial);
    trials.push(makeDiscriminationTrial(fileInfo, idx + 1, total));
  });
  return trials;  // 640 entries
}


// -------------------------------------------------------------
// 7. INSTRUCTION SCREENS
// -------------------------------------------------------------

function makeInstructionTrial(htmlContent) {
  return {
    type: jsPsychHtmlButtonResponse,
    stimulus: htmlContent,
    choices: ['Continue →'],
    button_html: '<button class="jspsych-btn">%choice%</button>'
  };
}

const welcomeTrial = makeInstructionTrial(`
  <div class="instructions">
    <h2>Welcome</h2>
    <p>Thank you for taking part in this speech perception experiment.</p>
    <p>The experiment has <strong>two parts</strong> and will take approximately
       <strong>14 minutes</strong> in total.</p>
    <p>Please use <strong>headphones</strong> if possible and find a quiet place
       to complete the experiment without interruptions.</p>
  </div>
`);

const phase1Instructions = makeInstructionTrial(`
  <div class="instructions">
    <h2>Part 1 — Word Identification</h2>
    <p>You will hear a series of spoken words through your headphones.</p>
    <p>After each word, click the button that matches what you heard:</p>
    <ul>
      <li><strong>bead</strong> </li>
      <li><strong>beat</strong> </li>
    </ul>
    <p>Some words may sound ambiguous — that is normal. Please make your
       best guess on every trial.</p>
    <p><strong>72 trials total.</strong> There are no breaks, but you may
       pause briefly between trials if needed.</p>
  </div>
`);

const phase2Instructions = makeInstructionTrial(`
  <div class="instructions">
    <h2>Part 2 — Sound Discrimination</h2>
    <p>You will now hear pairs of sounds played one after the other.</p>
    <p>After each pair, judge whether the two sounds were the
       <strong>same</strong> or <strong>different</strong>.</p>
    <p><strong>240 trials total.</strong> You may take a short break
       whenever you like between trials.</p>
  </div>
`);

const endTrial = {
  type: jsPsychHtmlButtonResponse,
  stimulus: `
    <div class="instructions">
      <h2>Experiment Complete</h2>
      <p>Thank you for your participation!</p>
      <p>Your responses have been recorded.</p>
      <p>You may now close this window.</p>
    </div>
  `,
  choices: ['Download my data'],
  on_finish: function() {
    // Trigger CSV download as fallback / for local testing
    downloadData();
  }
};


// -------------------------------------------------------------
// 8. DATA SAVING
//    Two strategies are provided:
//    (a) POST to a server endpoint — use in production (JATOS, etc.)
//    (b) CSV download — fallback for local testing
//    Uncomment / edit the relevant section for your setup.
// -------------------------------------------------------------

// Strategy (a): POST to server
// Replace the URL with your data collection endpoint.
// For JATOS: use jatos.submitResultData() instead.
async function saveToServer(data) {
  const SERVER_URL = '/save_data';  // ← edit this
  try {
    const response = await fetch(SERVER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        participant_id: PARTICIPANT_ID,
        condition: CONDITION,
        timestamp: new Date().toISOString(),
        trials: data
      })
    });
    if (!response.ok) throw new Error('Server error');
    console.log('Data saved to server successfully.');
  } catch (err) {
    console.warn('Server save failed, falling back to download.', err);
    downloadData();
  }
}

// Strategy (b): Download as CSV
function downloadData() {
  const csv = jsPsych.data.get().csv();
  const blob = new Blob([csv], { type: 'text/csv' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `${PARTICIPANT_ID}_${CONDITION}_data.csv`;
  a.click();
  URL.revokeObjectURL(url);
}


// -------------------------------------------------------------
// 9. INITIALISE jsPsych AND BUILD TIMELINE
// -------------------------------------------------------------

const jsPsych = initJsPsych({
  on_finish: function() {
    // Save data when experiment ends
    // Switch between strategies as needed:
    //   saveToServer(jsPsych.data.get().values());  // production
    downloadData();                                   // local testing
  },
  // Store condition and participant ID on every trial automatically
  default_iti: 0
});

// --- Preload plugin ---
// Must be the first node in the timeline so stimuli are cached
// before any audio trial is reached.
const preloadTrial = {
  type: jsPsychPreload,
  audio: allAudio,
  show_progress_bar: true,
  message: '<p>Loading audio files, please wait…</p>',
  error_message: '<p>One or more audio files could not be loaded.<br>Please check your internet connection and refresh.</p>',
  on_start: function() {
    // Hide the static loading screen once jsPsych takes over
    const el = document.getElementById('loading-screen');
    if (el) el.style.display = 'none';
  }
};


// =============================================================
// 3. TIMELINE
// =============================================================

const timeline = [];

timeline.push(preloadTrial);
timeline.push(consent);
timeline.push(demographics);


// Phase 1: Identification
timeline.push(phase1Instructions);
buildIdentificationTrials().forEach(t => timeline.push(t));

// Break between phases
timeline.push(makeInstructionTrial(`
  <div class="instructions">
    <h2>End of Part 1</h2>
    <p>You have completed the identification task.</p>
    <p>Take a short break if you need one, then click Continue
       to begin Part 2.</p>
  </div>
`));

// Phase 2: Discrimination
timeline.push(phase2Instructions);
buildDiscriminationTrials().forEach(t => timeline.push(t));

// End screen
timeline.push(endTrial);

// Launch
jsPsych.run(timeline);