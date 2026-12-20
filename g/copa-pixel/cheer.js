// All times use the match's AudioContext clock. Each celebration owns its mix.
window.goalSound = function goalSound(ac, finalWhistle=false) {
  if (!ac || ac.state === 'closed') return () => {};
  const start = ac.currentTime, duration = 3.75;
  const mix = ac.createGain(), voices = new Set();
  mix.gain.setValueAtTime(0.54, start);
  mix.connect(ac.destination);

  // Share one noise sample, taking a different slice for each voice.
  const noise = ac.createBuffer(1, Math.ceil(ac.sampleRate * (duration + 1)), ac.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  function voice(at, points, hz, endHz, q, pan, tone = false) {
    const t = start + at, length = points[points.length - 1][0];
    const source = tone ? ac.createOscillator() : ac.createBufferSource();
    const envelope = ac.createGain();
    let output = source, pitch;
    if (tone) {
      pitch = source.frequency;
    } else {
      source.buffer = noise;
      const band = ac.createBiquadFilter();
      band.type = 'bandpass';
      band.Q.value = q;
      pitch = band.frequency;
      source.connect(band);
      output = band;
    }
    pitch.setValueAtTime(hz, t);
    if (tone && hz > 1500) {
      // A short breath attack, a fluttering reed and a soft pitch drop on release.
      for (const [dt, ratio] of [[.022,1.065],[.046,1.052],[.105,1.063],[.136,1.054],[.215,1.061],[.256,1.048]]) {
        pitch.linearRampToValueAtTime(hz * ratio, t + dt);
      }
    }
    pitch.exponentialRampToValueAtTime(endHz, t + length);
    envelope.gain.setValueAtTime(0, t);
    for (const [dt, level] of points) envelope.gain.linearRampToValueAtTime(level, t + dt);
    output.connect(envelope);
    if (ac.createStereoPanner && pan) {
      const panner = ac.createStereoPanner();
      panner.pan.value = pan;
      envelope.connect(panner);
      panner.connect(mix);
    } else envelope.connect(mix);
    voices.add(source);
    source.onended = () => {
      voices.delete(source);
      source.disconnect();
      if (!voices.size) mix.disconnect();
    };
    if (tone) source.start(t);
    else source.start(t, Math.random() * 0.9);
    source.stop(t + length);
  }

  if (finalWhistle) {
    for (const [at,len] of [[.04,.22],[.41,.22],[.81,.86]]) {
      voice(at, [[.02,.05],[len*.48,.044],[len*.82,.046],[len,0]], 2670, 2490, 0, 0, true);
      voice(at+.009, [[.02,.019],[len*.8,.016],[len,0]], 2710, 2535, 0, .04, true);
      voice(at, [[.015,.026],[len*.8,.012],[len,0]], 2950, 2580, 4, 0);
    }
  } else {
  // Referee's whistle. Slightly detuned chambers give it a natural trill.
  voice(.07, [[.014,.03],[.038,.049],[.103,.044],[.17,.048],[.25,.033],[.32,0]], 2660, 2510, 0, 0, true);
  voice(.083, [[.018,.017],[.07,.013],[.155,.019],[.255,.012],[.304,0]], 2704, 2560, 0, .04, true);
  voice(.061, [[.018,.038],[.055,.016],[.255,.014],[.35,0]], 2950, 2580, 4, 0);

  // The ball hits the mesh before the stands swell behind the whistle.
  voice(.16, [[.008,.14],[.05,.05],[.18,0]], 142, 53, 0, 0, true);
  voice(.16, [[.006,.077],[.035,.023],[.17,0]], 1660, 560, 1.1, 0);
  for (const side of [-1, 1]) {
    voice(.22, [[.18,.041],[.52,.154],[.84,.104],[1.24,.122],[2.1,.065],[2.78,.043],[3.53,0]], 540+side*46, 360, 1.65, side*.65);
    voice(.31, [[.28,.067],[.68,.049],[1.48,.036],[2.34,0]], 340+side*15, 480, 4, side*.39);
  }
  // Two distant fireworks, without the train of sharp crackles.
  for (const [at, pan] of [[.89,-.65],[1.97,.64]]) {
    voice(at, [[.017,.107],[.085,.054],[.37,.012],[.62,0]], 300, 94, .92, pan);
    voice(at, [[.008,.051],[.041,.017],[.16,0]], 1450, 540, 1.2, pan);
  }
  }
  let stopped = false;
  return function stopCheer() {
    if (stopped || !voices.size || ac.state === 'closed') return;
    stopped = true;
    const now = ac.currentTime;
    mix.gain.cancelScheduledValues(now);
    mix.gain.setValueAtTime(mix.gain.value, now);
    mix.gain.linearRampToValueAtTime(0, now + .018);
    for (const source of voices) source.stop(now + .02);
  };
};

// Match ambience shares the unlocked context but has its own mute and lifecycle.
window.crowdAmbience = function crowdAmbience(ac) {
  if (!ac || ac.state === 'closed') return {update() {}, stop() {}};
  const mix = ac.createGain(), sources = [];
  mix.gain.value = 0;
  mix.connect(ac.destination);
  const start = ac.currentTime;
  const noise = ac.createBuffer(1, Math.ceil(ac.sampleRate * 3.7), ac.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  // Two diffuse sections of the stands with the bright hiss rolled off.
  for (const side of [-1, 1]) {
    const sound = ac.createBufferSource();
    sound.buffer = noise;
    sound.loop = true;
    sound.playbackRate.value = 1 + side * .037;
    let out = mix;
    if (ac.createStereoPanner) {
      out = ac.createStereoPanner();
      out.pan.value = side * .68;
      out.connect(mix);
    }
    const murmur = ac.createBiquadFilter(), soften = ac.createBiquadFilter();
    murmur.type = 'bandpass';
    murmur.frequency.value = 435 + side * 52;
    murmur.Q.value = 1.6;
    soften.type = 'lowpass';
    soften.frequency.value = 940;
    soften.Q.value = .3;
    sound.connect(murmur);
    murmur.connect(soften);
    soften.connect(out);
    sources.push(sound);
    sound.start(start, side < 0 ? 0 : 1.2);
  }

  let stopped = false, phase = '', last = -1;
  let rise = start + .25, duration = 3.7, strength = .017;
  function quiet(now) {
    mix.gain.cancelScheduledValues(now);
    mix.gain.setValueAtTime(mix.gain.value, now);
    mix.gain.linearRampToValueAtTime(0, now + .025);
  }
  function update(game) {
    if (stopped || ac.state === 'closed') return;
    const now = ac.currentTime, next = game?.phase;
    if (next !== 'play') {
      if (phase) quiet(now);
      phase = '';
      return;
    }
    // Keep parameter traffic independent of the display refresh rate.
    if (next === phase && now - last < .05) return;
    if (phase !== next) mix.gain.cancelScheduledValues(now);
    last = now;
    phase = next;
    const {x = 0, z = 0} = game.ball || {};
    const distance = Math.hypot(30 - Math.abs(x), Math.max(0, Math.abs(z) - 5));
    const tension = Math.max(0, 1 - distance / 21);
    // Independent swells separated by quiet gaps, with no repeating tune.
    if (now >= rise + duration) {
      rise = now + .9 + Math.random() * 2.9;
      duration = 2.7 + Math.random() * 3.6;
      strength = .013 + Math.random() * .01;
    }
    const progress = Math.max(0, (now - rise) / duration);
    const wave = Math.sin(Math.PI * progress) ** 2;
    const level = strength * wave * (1 + 1.35 * tension);
    mix.gain.setTargetAtTime(level, now, .12);
  }
  function stop() {
    if (stopped) return;
    stopped = true;
    if (ac.state === 'closed') { mix.disconnect(); return; }
    const now = ac.currentTime;
    quiet(now);
    let remaining = sources.length;
    for (const source of sources) {
      source.onended = () => {
        source.disconnect();
        if (--remaining === 0) mix.disconnect();
      };
      source.stop(now + .03);
    }
  }
  return {update, stop};
};
