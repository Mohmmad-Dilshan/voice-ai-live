// server.js
require('dotenv').config();
const express = require('express');
const fetch = require('node-fetch');
const path = require('path');
const app = express();
const cors = require('cors');

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

const OPENAI_KEY = process.env.OPENAI_API_KEY;
const ELEVEN_KEY = process.env.ELEVEN_API_KEY;
const ELEVEN_VOICE = process.env.ELEVEN_VOICE_ID || '21m00Tcm4TlvDq8ikWAM';

if (!OPENAI_KEY) console.warn('OPENAI_API_KEY missing in .env');
if (!ELEVEN_KEY) console.warn('ELEVEN_API_KEY missing in .env');

// SSE streaming endpoint: GET /api/stream?text=encoded_text
// This opens a server-sent event connection and proxies OpenAI streaming tokens to the client.
app.get('/api/stream', async (req, res) => {
  const userText = req.query.text || '';
  if (!userText) return res.status(400).json({ error: 'Missing text' });

  // set SSE headers
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive'
  });

  // Make streaming request to OpenAI Chat Completions (text/event-stream)
  try {
    const openaiResp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${OPENAI_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: 'You are a helpful bilingual assistant — reply in Hindi when the user is Hindi, otherwise in English. Keep replies conversational and short.' },
          { role: 'user', content: userText }
        ],
        max_tokens: 600,
        temperature: 0.7,
        stream: true
      })
    });

    if (!openaiResp.ok) {
      const errText = await openaiResp.text();
      console.error('OpenAI stream error:', errText);
      res.write(`event: error\ndata: ${JSON.stringify({ message: 'OpenAI response error' })}\n\n`);
      res.end();
      return;
    }

    // stream the response body and forward data events as SSE to client
    const reader = openaiResp.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let done = false;
    let accumulated = '';

    while (!done) {
      const { value, done: readerDone } = await reader.read();
      done = readerDone;
      if (value) {
        const chunk = decoder.decode(value);
        // OpenAI streaming sends lines prefixed with "data: " separated by \n\n
        // We'll forward each 'data' payload to client.
        const parts = chunk.split(/\n\n/);
        for (const p of parts) {
          if (!p.trim()) continue;
          if (p.indexOf('data: ') === 0) {
            const jsonStr = p.replace(/^data: /, '').trim();
            if (jsonStr === '[DONE]') {
              // stream finished
              res.write(`event: done\ndata: {}\n\n`);
            } else {
              try {
                const parsed = JSON.parse(jsonStr);
                // extract delta content if present
                const delta = parsed.choices?.[0]?.delta?.content;
                if (delta) {
                  accumulated += delta;
                  // send partial piece to client
                  res.write(`event: partial\ndata: ${JSON.stringify({ text: delta })}\n\n`);
                }
                // if final content - some responses include finish_reason
                const finish = parsed.choices?.[0]?.finish_reason;
                if (finish) {
                  // send final event with accumulated text
                  res.write(`event: final\ndata: ${JSON.stringify({ text: accumulated })}\n\n`);
                }
              } catch (e) {
                // ignore parse errors
              }
            }
          }
        }
      }
    }

    // close after a tiny delay
    setTimeout(() => {
      res.end();
    }, 200);
  } catch (err) {
    console.error('Stream proxy error', err);
    res.write(`event: error\ndata: ${JSON.stringify({ message: 'Server error' })}\n\n`);
    res.end();
  }
});

// TTS endpoint: POST /api/tts { text: "...", voice?: id }
// Returns audio/mpeg
app.post('/api/tts', async (req, res) => {
  try {
    const text = req.body.text || req.query.text || '';
    const voice = req.body.voice || req.query.voice || ELEVEN_VOICE;
    if (!text) return res.status(400).json({ error: 'Missing text' });

    const elevenUrl = `https://api.elevenlabs.io/v1/text-to-speech/${voice}`;
    const payload = {
      text,
      model: 'eleven_multilingual_v1',
      voice_settings: { stability: 0.5, similarity_boost: 0.75 }
    };

    const r = await fetch(elevenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
        'xi-api-key': ELEVEN_KEY
      },
      body: JSON.stringify(payload)
    });

    if (!r.ok) {
      const txt = await r.text();
      console.error('ElevenLabs TTS error', r.status, txt);
      return res.status(500).json({ error: 'TTS error', details: txt });
    }

    const audioBuffer = await r.arrayBuffer();
    res.set('Content-Type', 'audio/mpeg');
    return res.send(Buffer.from(audioBuffer));
  } catch (err) {
    console.error('TTS server error', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

app.listen(process.env.PORT || 3000, () => {
  console.log('Server listening on port', process.env.PORT || 3000);
});
