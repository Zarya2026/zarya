// SPDX-License-Identifier: GPL-3.0-only
// Страница «Зари» использует открытое ядро эмулятора БК от VDM.
// Эти имена используются скриптами ядра, загружаемыми с bk.pdp-11.net.
var base, cpu, fdc, bkkeys, keymap, soundOn = 0;
var joyMapper = {translateKey: () => false};

(() => {
  const ui = id => document.getElementById(id);
  const canvas = ui('screen'), context = canvas.getContext('2d');
  const mode = new URLSearchParams(location.search).get('mode') === 'mono' ? 'mono' : 'color';
  const label = mode === 'mono' ? 'Моно' : 'Цвет';
  const message = text => { ui('status').textContent = text; };
  const error = reason => {
    console.error(reason);
    message('Не удалось запустить БК. Проверьте доступ к bk.pdp-11.net и обновите страницу.');
  };
  ui('mode').textContent = label;
  let frames = 0, running = false, paused = false, held = null;
  let nextTime = 0, audio = false;
  const diskBytes = 24 * 4 * 32 * 512;
  const auto = new Map([[555, 27], [569, 27], [583, 10]]);

  function sound(on) {
    if (!base) return;
    if (on && !base.srend.getAudioContext()) {
      base.srend.cycles = cpu.Cycles;
      base.srend.On = false;
      base.sounds(true, true, false, false, true);
      base.soundClear();
    }
    const ctx = base.srend.getAudioContext();
    if (!ctx) return;
    if (on) ctx.resume().catch(console.warn);
    audio = on;
    base.setVolume(on && !paused ? 0.15 : 0);
    ui('audio').textContent = on ? 'Выключить звук' : 'Включить звук';
    ui('audio').setAttribute('aria-pressed', String(on));
  }

  const keyboard = ui('keyboard'), pressed = ui('pressed');
  let pointer = null;
  function release() {
    if (!held && pointer === null) return;
    if (held) keymap.keyRelease(held);
    held = null;
    pointer = null;
    pressed.hidden = true;
    base.keyboard_setKeyDown(false);
  }

  // BKkeys сам обрабатывает регистры и СТОП. Для остальных клавиш
  // он вызывает pushKey с готовым кодом БК, в том числе для РУС и ЛАТ.
  window.pushKey = code => base.keyboard_punch(code);
  keyboard.addEventListener('pointerdown', e => {
    if (!running || paused || e.button !== 0 || pointer !== null) return;
    e.preventDefault();
    const box = keyboard.getBoundingClientRect(), vb = bkkeys.vkbViewBox;
    const key = {X:(e.clientX - box.left) * vb.w / box.width,
                 Y:(e.clientY - box.top) * vb.h / box.height};
    if (held) release();
    if (!bkkeys.kbpressed(key)) return;
    pointer = e.pointerId;
    keyboard.setPointerCapture(pointer);
    Object.assign(pressed.style, {
      left: key.X0 * 100 / vb.w + '%', top: key.Y0 * 100 / vb.h + '%',
      width: (key.X2-key.X0) * 100 / vb.w + '%', height: (key.Y2-key.Y0) * 100 / vb.h + '%'
    });
    pressed.hidden = false;
    canvas.focus({preventScroll:true});
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    keyboard.addEventListener(event, e => { if (pointer === e.pointerId) release(); });
  }
  ui('toggle-keys').onclick = () => {
    release();
    keyboard.hidden = !keyboard.hidden;
    ui('toggle-keys').setAttribute('aria-expanded', String(!keyboard.hidden));
    ui('toggle-keys').textContent = keyboard.hidden ? 'Показать клавиатуру' : 'Скрыть клавиатуру';
    canvas.focus({preventScroll:true});
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });

  function keydown(e) {
    if (!running || paused || e.metaKey || e.target.closest('button,a,input')) return;
    if (e.key === 'Tab' || e.key === 'F5' || e.key === 'F12') return;
    e.preventDefault();
    if (e.repeat) return;
    if (pointer !== null) release();
    keymap.keyHit(e);
    const code = keymap.pollKey(), events = keymap.pollEvents();
    if (events & 1) cpu.nmi();
    else if (events & 2) base.cycleVideomodes();
    else if (code >= 0 && code < 256) base.keyboard_punch(code);
    held = e;
  }
  window.addEventListener('keydown', keydown);
  window.addEventListener('keyup', e => {
    if (held && e.code === held.code) release();
  });
  window.addEventListener('blur', release);
  ui('audio').onclick = () => { sound(!audio); canvas.focus(); };
  ui('pause').onclick = () => {
    paused = !paused;
    release();
    nextTime = performance.now();
    ui('pause').textContent = paused ? 'Продолжить' : 'Пауза';
    if (audio) base.setVolume(paused ? 0 : 0.15);
    canvas.focus();
  };
  ui('save').onclick = () => {
    const blob = new Blob([base.smkIde.diskImage], {type:'application/octet-stream'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'Zarya-' + mode + '.hdd';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    canvas.focus();
  };

  function diskMode(disk) {
    // У АльтПро слова таблицы идут в обратном порядке, байты инвертированы.
    const word = pos => (disk[pos] | disk[pos + 1] << 8) ^ 65535;
    const geometry = [24, 4, 32, 513, 1, 3040];
    if (geometry.some((n, i) => word(4094 - i * 2) !== n)) return null;
    const volume = 32 * 512;
    if (word(volume + 0o400) !== 0o123456 || word(volume + 310) !== 3040) return null;
    const count = word(volume + 24);
    if (320 + (count + 1) * 24 > 0o10600) return null;

    // Автозапуск выбирает третий пункт корня. В разных выпусках файлы
    // игры меняли длину и положение. Продолжаем с диска самого игрока.
    const root = [], data = new Set();
    for (let i = 0; i < count; i++) {
      const pos = volume + 320 + i * 24;
      const folder = disk[pos + 1] ^ 255;
      if (folder !== 0 && folder !== 2) continue;
      const name = String.fromCharCode(...disk.slice(pos + 2, pos + 16).map(b => b ^ 255)).trimEnd();
      if (folder === 0) root.push(name);
      else data.add(name);
    }
    if (root[0] !== '\x7fDOS' || root[1] !== '\x7fDATA' || root[2] !== 'ZARYA.EXE'
        || !data.has('ZARYA.A00')) return null;
    return data.has('ZARYA.C05') ? 'mono' : 'color';
  }
  ui('load').onclick = () => ui('disk').click();
  ui('disk').onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = '';
    ui('load').disabled = true;
    try {
      if (file.size !== diskBytes) throw new Error('Нужен образ HDD размером 1,5 МиБ.');
      const disk = new Uint8Array(await file.arrayBuffer());
      const savedMode = diskMode(disk);
      if (!savedMode) throw new Error('Не удалось найти «Зарю» на диске. Выберите HDD с игрой.');
      if (savedMode !== mode) {
        const choice = savedMode === 'mono' ? 'моно' : 'цвет';
        throw new Error('Выберите «Играть · ' + choice + '» и откройте этот диск ещё раз.');
      }
      ui('disk-error').textContent = '';
      boot(disk);
    } catch (reason) {
      ui('disk-error').textContent = reason.message;
    } finally {
      ui('load').disabled = false;
      canvas.focus();
    }
  };

  function frame() {
    // Оба диска открываются в C:. Из DOS пропускаем DATA и выбираем ZARYA.EXE.
    if (!running) {
      if (auto.has(frames)) base.keyboard_punch(auto.get(frames));
      if (auto.has(frames - 3)) base.keyboard_setKeyDown(false);
    }
    while (cpu.Cycles < base.nextIrqCycle) cpu.exec_insn();
    base.endVideoFrame();
    base.irq();
    base.startVideoFrame(base.nextIrqCycle);
    base.nextIrqCycle += base.getVsyncPeriod();
    if (cpu.Cycles > 500000000) base.minimizeCycles();
    frames++;
  }

  function tick(now) {
    try {
      if (!paused && !document.hidden) {
        if (!running) {
          // Ускоряем только начальную загрузку. Даём браузеру время показать кадры.
          const until = performance.now() + 14;
          do { frame(); } while (frames < 2039 && performance.now() < until);
          if (frames >= 2039) {
            running = true;
            nextTime = performance.now();
            if (audio) base.soundClear();
            // На границе кадра процессор может находиться в обработчике IRQ.
            message(base.readWORD(0o7704) === 1
              ? 'БК-0011М · 4 МГц' : 'Ручное управление · проверьте экран БК');
            ui('pause').disabled = ui('save').disabled = false;
            canvas.focus({preventScroll:true});
          } else {
            const phase = frames < 555 ? 'МК-ДОС' : 'Загружается «Заря»';
            message(phase + ' · ' + Math.floor(100 * frames / 2039) + '%');
          }
        } else {
          nextTime = Math.max(nextTime, now - 60);
          while (now >= nextTime) {
            frame();
            nextTime += base.getVsyncPeriod() / 4000;
          }
        }
        context.putImageData(base.getFramebufferImageData(), 0, 0);
      }
      requestAnimationFrame(tick);
    } catch (reason) { error(reason); }
  }

  function boot(disk) {
    // При смене диска цикл tick остаётся один. Машину создаём заново.
    release();
    const previous = base?.srend.getAudioContext();
    if (previous) {
      base.setVolume(0);
      previous.close().catch(console.warn);
    }
    soundOn = frames = 0;
    audio = paused = running = false;
    ui('audio').textContent = 'Включить звук';
    ui('audio').setAttribute('aria-pressed', 'false');
    ui('pause').textContent = 'Пауза';
    ui('pause').disabled = ui('save').disabled = true;
    try {
      base = new BaseBK001x();
      cpu = new K1801VM1();
      fdc = new FDDController();
      bkkeys = new BKkeys();
      keymap = new KeyMapper();
      base.configurePlatform('SMK11');
      base.setVideoMode(mode === 'mono' ? 0 : 2);
      const ide = base.smkIde;
      ide.attachImage('Zarya.hds', disk);
      // СМК v2.05 пишет CLR и MOV #6 словом по нечётному адресу.
      // Старый контроллер смотрит на старший байт. Пришлем оба одинаковыми.
      const write = ide.writeWord;
      ide.writeWord = function(address, value) {
        if (address === 0o177743) value = (value & 255) * 257;
        return write.call(this, address, value);
      };
      cpu.reset();
      // Первый IRQ не должен накопиться до установки его вектора в МК-ДОС.
      base.writeWord(0o177662, 0o40000);
      BK_speed.mhz = 4000000;
      const synth = base.getSynth();
      // Без On ядро пропускает записи в регистры AY. Сам AudioContext
      // создаём только по нажатию кнопки, когда браузер разрешит звук.
      base.srend.On = true;
      synth.On = synth.mixed = true;
      synth.enableTurboSound(true);
      ui('audio').disabled = false;
    } catch (reason) { error(reason); }
  }
  window.zaryaBoot = function(encoded) {
    boot(Uint8Array.from(atob(encoded), c => c.charCodeAt(0)));
    ui('load').disabled = false;
    requestAnimationFrame(tick);
  };
  const diskScript = document.createElement('script');
  diskScript.src = mode + '.js';
  diskScript.onerror = () => error('Нет файла ' + mode + '.js');
  document.head.appendChild(diskScript);
})();
