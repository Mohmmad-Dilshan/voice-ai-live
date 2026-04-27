// app.js - client
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const transcriptEl = document.getElementById('transcript');
const waveEl = document.getElementById('wave');
const aiTextEl = document.getElementById('aiText');
const typingBubble = document.getElementById('typingBubble');
const audioPlayer = document.getElementById('audioPlayer');
const mouthEl = document.getElementById('mouth');
const langSelect = document.getElementById('langSelect');

// build wave bars
for (let i=0;i<5;i++){ const b=document.createElement('div'); b.className='bar'; waveEl.appendChild(b); }

let recognition = null;
let listening = false;
let sse = null;

function setWave(on){ waveEl.classList.toggle('hidden', !on); }
function showTyping(on){ typingBubble.classList.toggle('hidden', !on); }
function setMouthTalking(on){ mouthEl.classList.toggle('talk', on); }

// approximate lip-sync: count vowels and schedule mouth movement during audio playback
function approximateLipSyncFromText(text, audioDuration){
  // count vowel-like groups to estimate syllables
  const syllables = Math.max(1, (text.match(/[aeiouyअआइईउऊएऐओऔॅॉोौाीुूेैोौ]/gi) || []).length);
  // schedule mouth toggles roughly syllables over duration
  const intervals = [];
  const avg = audioDuration / Math.max(1, syllables);
  let t = 0;
  for (let i=0;i<syllables;i++){
    const on = Math.max(80, avg * 0.6 * (0.6 + Math.random()*0.8));
    const off = Math.max(40, avg * 0.4 * (0.4 + Math.random()*0.6));
    intervals.push({ on, off });
  }
  return intervals;
}

function playAudioBlobAndLipSync(blob, finalText){
  const url = URL.createObjectURL(blob);
  audioPlayer.src = url;
  audioPlayer.play().catch(e=>console.error(e));

  audioPlayer.onplay = async () => {
    setWave(false);
    setMouthTalking(true);
    showTyping(false);

    // try to estimate audio duration and generate lip sync toggles
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const arrayBuffer = await blob.arrayBuffer();
    const buffer = await audioCtx.decodeAudioData(arrayBuffer).catch(()=>null);
    const duration = (buffer && buffer.duration) ? buffer.duration : (audioPlayer.duration || 3);
    const schedule = approximateLipSyncFromText(finalText, duration);

    // run toggles
    (async function runSchedule(){
      for (let s of schedule){
        setMouthTalking(true);
        await new Promise(r => setTimeout(r, s.on));
        setMouthTalking(false);
        await new Promise(r => setTimeout(r, s.off));
      }
      // ensure we keep mouth talking while audio playing
      // fallback: keep mouth on until audio ends
    })();
  };

  audioPlayer.onended = () => {
    setMouthTalking(false);
    setWave(false);
  };
}

// Listen for user speech
function startRecognition(){
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition){ alert('SpeechRecognition not supported. Use Chrome or Edge.'); return; }

  recognition = new SpeechRecognition();
  recognition.lang = (langSelect.value==='auto')? 'en-US' : (langSelect.value==='hi' ? 'hi-IN' : 'en-US');
  recognition.interimResults = false;
  recognition.continuous = false;

  recognition.onstart = () => { listening = true; setWave(true); startBtn.disabled = true; stopBtn.disabled = false; transcriptEl.textContent = 'Listening...'; };
  recognition.onend = () => { listening = false; setWave(false); startBtn.disabled = false; stopBtn.disabled = true; };
  recognition.onerror = (e) => { console.error('rec error', e); transcriptEl.textContent = 'Error: ' + (e.error || e.message); };

  recognition.onresult = (ev) => {
    const text = ev.results[0][0].transcript;
    transcriptEl.textContent = text;
    // start SSE connection to receive streaming partials
    startStreamForText(text);
  };

  recognition.start();
}

function stopRecognition(){
  if (recognition && listening) recognition.stop();
}

// Start SSE to server to receive streaming 'partial' events and 'final'
function startStreamForText(text){
  // close old if exists
  if (sse) { sse.close(); sse = null; }

  aiTextEl.textContent = '';
  showTyping(true);
  setWave(false);

  // EventSource only supports GET; encode user text in query param
  const url = `/api/stream?text=${encodeURIComponent(text)}`;
  sse = new EventSource(url);

  let finalAccum = '';

  sse.addEventListener('partial', (ev) => {
    const data = JSON.parse(ev.data);
    aiTextEl.textContent += data.text; // append partial
    // keep typing bubble visible
    showTyping(true);
  });

  sse.addEventListener('final', (ev) => {
    const data = JSON.parse(ev.data);
    finalAccum = data.text || aiTextEl.textContent;
    aiTextEl.textContent = finalAccum;
    showTyping(false);
    // fetch TTS from server and play with lip-sync
    fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: finalAccum })
    }).then(async r => {
      if (!r.ok) throw new Error('TTS error');
      const blob = await r.blob();
      playAudioBlobAndLipSync(blob, finalAccum);
    }).catch(err => {
      console.error('TTS play error', err);
      showTyping(false);
    });

    // close SSE (server will close too)
    if (sse) { sse.close(); sse = null; }
  });

  sse.addEventListener('error', (ev) => {
    console.error('SSE error', ev);
    showTyping(false);
    if (sse) { sse.close(); sse = null; }
  });
}

// UI handlers
startBtn.addEventListener('click', async () => {
  // Play welcome TTS via server then start listening
  setWave(true);
  showTyping(false);
  try {
    const welcome = (langSelect.value==='hi') ? 'नमस्ते। मैं आपकी कैसे मदद कर सकता हूँ?' : 'Welcome. How can I help you?';
    const resp = await fetch('/api/tts', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: welcome })
    });
    if (!resp.ok) throw new Error('welcome tts failed');
    const blob = await resp.blob();
    // play welcome audio, show mouth animation during playback
    playAudioBlobAndLipSync(blob, welcome);
    audioPlayer.onended = () => {
      // after welcome finishes, start recognition
      startRecognition();
    };
  } catch(err) {
    console.error(err);
    setWave(false);
    // fallback: use browser TTS then start recognition
    speechSynthesis.speak(new SpeechSynthesisUtterance('Welcome. How can I help you?'));
    setTimeout(startRecognition, 1400);
  }
});

stopBtn.addEventListener('click', () => stopRecognition());
