(() => {
  'use strict';
  const wishes = [
    ['和小杨一起', '吃羊肉泡馍'],
    ['小杨请小方', '吃羊肉泡馍'],
    ['小杨给小方', '做一碗羊肉泡馍']
  ];
  const labels = ['三个愿望都抽到啦', '还剩一次抽奖机会', '还剩两次抽奖机会', '三次抽奖机会'];
  const $ = selector => document.querySelector(selector);
  const deck = $('.deck');
  const chances = $('.chances');
  const finish = $('.finish');
  const hearts = [...document.querySelectorAll('.hearts svg')];
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const sound = $('#sound');
  const opened = new Set();
  let turning = 0;
  let context;
  let soundOn = true;

  // A short paper rustle, with individual crackles and the ring of a porcelain bowl.
  // All sounds start after a user gesture. The game also works without audio support.
  function startSound() {
    if (!soundOn) return;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      context ??= new Audio();
      if (context.state === 'suspended') context.resume().catch(() => {});
    } catch { context = null; }
  }

  function playEffect(type) {
    if (!soundOn || !context) return;
    const now = context.currentTime;
    const rate = context.sampleRate;
    const isFlip = type === 'flip';
    const duration = isFlip ? .46 : .84;
    const buffer = context.createBuffer(1, Math.ceil(rate * duration), rate);
    const wave = buffer.getChannelData(0);
    if (isFlip) {
      let sample = 0;
      for (let i = 0; i < wave.length; i++) {
        sample = .9 * sample + .1 * (Math.random() * 2 - 1);
        wave[i] = sample * Math.sin(i / wave.length * Math.PI) ** 2 * .42;
      }
      for (let j = 0; j < 43; j++) {
        const offset = Math.floor(Math.random() * (wave.length - rate * .018));
        const level = Math.random() * .12;
        for (let i = 0; i < rate * .018; i++) {
          wave[offset + i] += (Math.random() * 2 - 1) * level * Math.exp(-i / (rate * .002));
        }
      }
    } else {
      for (let i = 0; i < wave.length; i++) {
        const t = i / rate;
        const phase = 2 * Math.PI * t;
        wave[i] = Math.min(1, t * 450) * (
          .088 * Math.sin(1195 * phase) * Math.exp(-6 * t) +
          .04 * Math.sin(1961 * phase) * Math.exp(-9 * t) +
          .024 * Math.sin(2968 * phase) * Math.exp(-12 * t)
        );
      }
    }
    const node = context.createBufferSource();
    node.buffer = buffer;
    node.connect(context.destination);
    node.start(now);
  }
  sound.addEventListener('click', () => {
    soundOn = !soundOn;
    sound.setAttribute('aria-pressed', String(soundOn));
    sound.title = soundOn ? '关闭音效' : '打开音效';
    if (!soundOn && context) {
      context.close().catch(() => {});
      context = null;
    } else {
      startSound();
      playEffect('ring');
    }
  });

  function updateCounter() {
    const left = wishes.length - opened.size;
    $('#remaining').textContent = labels[left];
    hearts.forEach((heart, i) => heart.classList.toggle('spent', i >= left));
  }

  function draw(card, index, event) {
    if (opened.has(index)) return;
    // Claim this card before any animation starts, even if two taps arrive together.
    opened.add(index);
    turning++;
    const [first, second] = wishes[index];
    const ending = document.createElement('b');
    ending.textContent = second;
    card.querySelector('.prize').append(first, ending);
    card.setAttribute('aria-disabled', 'true');
    card.classList.add('turning', 'open');
    updateCounter();
    const box = card.getBoundingClientRect();
    const x = event.detail ? event.clientX : box.left + box.width / 2;
    const y = event.detail ? event.clientY : box.top + box.height * .78;
    window.wishFX?.spark(x, y, box.left + box.width / 2, box.top + box.height / 2, box.width);
    startSound();
    playEffect('flip');

    setTimeout(() => {
      const rect = card.getBoundingClientRect();
      window.wishFX?.reveal(rect.left + rect.width / 2, rect.top + rect.height / 2, rect.width);
      playEffect('ring');
      const result = '愿望 ' + (index + 1) + '，' + wishes[index].join('');
      card.setAttribute('aria-label', result);
      $('.sr').textContent = result + '。' + labels[wishes.length - opened.size];
    }, motion.matches ? 0 : 300);

    setTimeout(() => {
      card.classList.remove('turning');
      turning--;
      if (opened.size !== wishes.length || turning > 0) return;
      chances.hidden = true;
      finish.hidden = false;
      window.wishFX?.celebrate();
      if (event.detail === 0 && document.activeElement === card) $('#again').focus({ preventScroll: true });
    }, motion.matches ? 0 : 880);
  }

  function deal() {
    opened.clear();
    deck.replaceChildren();
    finish.hidden = true;
    chances.hidden = false;
    updateCounter();
    wishes.forEach((_, index) => {
      const card = $('#card').content.firstElementChild.cloneNode(true);
      const number = index + 1;
      card.setAttribute('aria-label', '抽奖 ' + number);
      card.querySelector('.draw-label b').textContent = number;
      card.querySelector('.prize-no').textContent = '愿望 ' + number;
      card.querySelector('.gift').src = 'assets/gift-' + number + '.webp';
      card.querySelector('.sheep').src = 'assets/sheep-' + number + '.webp';
      card.addEventListener('click', event => draw(card, index, event));
      deck.append(card);
    });
  }
  $('#again').addEventListener('click', event => {
    deal();
    $('.sr').textContent = '新一轮开始，三次抽奖机会';
    if (event.detail === 0) $('.card').focus({ preventScroll: true });
  });
  deal();
})();
