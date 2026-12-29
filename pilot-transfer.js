const PilotTemplates = {"color": {"hdi": "WgQYADfIBAAAQAACIAAAAAAAAABCMENBRjI0NTc3QkUwQkM0NTMxRAEAAQAEADF2MC4wLjAuQVpZUiBBT0NPTCBSICAgICAgICAgICAgICAgICAgICAgICAgICAgIAGAAAAAAgBAAAAAAAAAAAAAAAAAAQwAAAAAAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAApYU=", "head": "UEsDBBQAAAAAAAAAIQDqZny/IQEAACEBAAAJAAAAemFyeWEuZXh0QGV4dGVuZHMgYmsvQkstMDAxMU0tc21rNTEyLmV4dApAdmVyc2lvbiDQl9Cw0YDRjyAyNTYKLWZkZDA6aW1hZ2UKaGRkOmltYWdlID0gemFyeWEuaGRkCmRpc3BsYXk6bW9kZSA9IGNvbG9yCnNvdW5kLWNhcmQ6ZGVmYXVsdCA9IHRzLWF5MQpAc2NyaXB0CldBSVQgXzEyNTAwCktFWURPV04gZG93bgpXQUlUIF82MApLRVlVUCBkb3duCldBSVQgXzI0MApLRVlET1dOIGRvd24KV0FJVCBfNjAKS0VZVVAgZG93bgpXQUlUIF8yNDAKS0VZRE9XTiBlbnRlcgpXQUlUIF82MApLRVlVUCBlbnRlcgpXQUlUIF8xNDAwClBLAwQUAAAAAAAAACEAf9PMIwAAGAAAABgACQAAAHphcnlhLmhkZA==", "tail": "UEsBAhQDFAAAAAAAAAAhAOpmfL8hAQAAIQEAAAkAAAAAAAAAAAAAAIABAAAAAHphcnlhLmV4dFBLAQIUAxQAAAAAAAAAIQB/08wjAAAYAAAAGAAJAAAAAAAAAAAAAACAAUgBAAB6YXJ5YS5oZGRQSwUGAAAAAAIAAgBuAAAAbwEYAAAA", "localCRC": 342, "directoryCRC": 71}, "mono": {"hdi": "WgQYADfIBAAAQAACIAAAAAAAAABBQ0YwNkYwQTE4ODgyOTA1QTQ1QgEAAQAEADF2MC4wLjAuQVpZUiBBT01PTiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIAGAAAAAAgBAAAAAAAAAAAAAAAAAAQwAAAAAAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAApcE=", "head": "UEsDBBQAAAAAAAAAIQC7MrJpHgEAAB4BAAAJAAAAemFyeWEuZXh0QGV4dGVuZHMgYmsvQkstMDAxMU0tc21rNTEyLmV4dApAdmVyc2lvbiDQl9Cw0YDRjyA1MTIKLWZkZDA6aW1hZ2UKaGRkOmltYWdlID0gemFyeWEuaGRkCmRpc3BsYXk6bW9kZSA9IGJ3CnNvdW5kLWNhcmQ6ZGVmYXVsdCA9IHRzLWF5MQpAc2NyaXB0CldBSVQgXzEyNTAwCktFWURPV04gZG93bgpXQUlUIF82MApLRVlVUCBkb3duCldBSVQgXzI0MApLRVlET1dOIGRvd24KV0FJVCBfNjAKS0VZVVAgZG93bgpXQUlUIF8yNDAKS0VZRE9XTiBlbnRlcgpXQUlUIF82MApLRVlVUCBlbnRlcgpXQUlUIF8xNDAwClBLAwQUAAAAAAAAACEApJR8IQAAGAAAABgACQAAAHphcnlhLmhkZA==", "tail": "UEsBAhQDFAAAAAAAAAAhALsysmkeAQAAHgEAAAkAAAAAAAAAAAAAAIABAAAAAHphcnlhLmV4dFBLAQIUAxQAAAAAAAAAIQCklHwhAAAYAAAAGAAJAAAAAAAAAAAAAACAAUUBAAB6YXJ5YS5oZGRQSwUGAAAAAAIAAgBuAAAAbAEYAAAA", "localCRC": 339, "directoryCRC": 71}}
;
// Стандартный HDD «Зари» с одним томом МК-ДОС. Все смещения в байтах.
const PilotTransfer = (() => {
  const block = 512, volume = 32 * block, sectors = 3040;
  const size = volume + sectors * block;
  const word = (a, p) => a[p] | a[p + 1] << 8;
  const put = (a, p, w) => { a[p] = w; a[p + 1] = w >> 8; };
  const check = (ok, text) => { if (!ok) throw new Error(text); };
  const pilotFile = /^PILOT([123])\.([AB])$/;
  const cfg = 'ZARYA.CFG';

  function catalog(hdd) {
    const invalid = 'Нужен обычный HDD «Зари» размером 1,5 МиБ.';
    check(hdd.length === size && [24,4,32,513,1,sectors].every(
      (v, i) => (word(hdd, 4094 - 2*i) ^ 65535) === v), invalid);
    // У АльтПро байты инвертированы. Копию можно менять, исходный файл остаётся целым.
    const disk = hdd.subarray(volume).map(x => x ^ 255);
    check(word(disk, 256) === 0o123456 && word(disk, 310) === sectors && word(disk,312) === 20, invalid);
    const count = word(disk, 24), used = word(disk, 26);
    const tail = 320 + count * 24;
    const broken = 'Нарушена структура каталога МК-ДОС.';
    check(tail + 24 <= 0o10600, broken);
    const files = new Map(), data = new Set();
    let end = 20, total = 0;
    for (let p = 320; p < tail; p += 24) {
      const start = word(disk,p+16), blocks = word(disk,p+18), length = word(disk,p+22);
      check(disk[p] !== 255 && start + blocks <= sectors && length <= blocks * block, broken);
      if (blocks) {
        check(start >= end, broken);
        end = start + blocks;
        total += blocks;
      }
      const name = String.fromCharCode(...disk.subarray(p+2,p+16)).trimEnd();
      if (disk[p+1] === 2) data.add(name);
      if (disk[p+1] !== 0) continue;
      check(!files.has(name), broken);
      files.set(name, disk.subarray(start * block, start * block + length));
    }
    check(total === used, broken);
    check(files.has('ZARYA.EXE') && files.has('\x7fDATA') && data.has('ZARYA.A00'), invalid);
    return {disk, count, used, tail, end, files, mode:data.has('ZARYA.C05') ? 'mono' : 'color'};
  }

  // GL_NAME в station-system-name.inc. Начальные слова галактики хранятся у пилота.
  function systemName(p) {
    const pairs = 'ALLEXEGEZACEBISOUSESARMAINDIREA?ERATENBERALAVETIEDORQUANTEISRION';
    let a = word(p,42), b = word(p,44), c = word(p,46), name = '';
    function turn() { [a,b,c] = [b,c,(a+b+c) & 65535]; }
    for (let i=0; i<4*word(p,48); i++) turn();
    for (let n=(a & 64) ? 4 : 3; n; n--) {
      const k = (c >> 8 & 31) * 2;
      if (k) name += pairs.slice(k,k+2).replace('?','');
      turn();
    }
    return name.charAt(0) + name.slice(1).toLowerCase();
  }

  // При подсчёте контрольной суммы поле с самой суммой считается нулевым.
  function pilot(p) {
    const w = i => word(p,i);
    if (p.length !== 2862 || w(0) !== 0o46120 || w(2) !== 6 || !w(4) || w(6) !== p.length-32) return;
    const nul = p.indexOf(0,8);
    if (nul < 8 || nul > 18 || (w(40)>47 && w(40)!==254 && w(40)!==255) ||
        w(48)>255 || (w(40)===255 && w(48)!==0) || w(348)>6 || w(622)>2) return;
    let sum = 0;
    for (let i=0; i<p.length; i+=2) {
      if (i !== 30) sum = (sum + w(i)) & 65535;
      sum = ((sum << 1) | (sum >>> 15)) & 65535;
    }
    if (sum !== w(30)) return;
    // MK_CARGO_WEIGHED. Три товара, измеряемые не в тоннах, места в трюме не занимают.
    let tons = 0;
    for (let i=0; i<38; i++) if (i<13 || i>15) tons += w(120+2*i);
    const name = new TextDecoder('koi8-r').decode(p.subarray(8,nul));
    return {name, sequence:w(4), cash:w(36)+65536*w(38), tons, system:systemName(p)};
  }

  function config(bytes, warnings) {
    function sum(end) {
      let n=0;
      for (let i=0; i<end; i+=2) n += word(bytes,i);
      return (n & 65535) === word(bytes,end);
    }
    if (![16,64].includes(bytes.length) || word(bytes,0)!==0o43532 || word(bytes,2)!==1 ||
        (word(bytes,4) | word(bytes,8) | word(bytes,10) | bytes[12])>1 || word(bytes,6)>2 || !sum(14)) {
      warnings.push('Настройки не прошли проверку и останутся стандартными.');
      return;
    }
    // У основных настроек своя сумма. Если весь блок цел, сохраняем
    // назначения как есть. Их совместимость проверит сама игра.
    if (bytes.length===64 && (!sum(62) || ![0,0o42513].includes(word(bytes,60)))) {
      warnings.push('Не удалось прочитать раскладку. Можно перенести только основные настройки.');
      return bytes.subarray(0,16);
    }
    return bytes;
  }

  function inspect(hdd) {
    const {files,mode} = catalog(hdd);
    const pilots=[], warnings=[], records=new Map();
    if (files.has(cfg)) {
      const settings = config(files.get(cfg), warnings);
      if (settings) records.set(cfg,settings);
    }
    for (let slot=1; slot<=3; slot++) {
      let newest, count=0, found=false;
      for (const suffix of ['A','B']) {
        const key = 'PILOT' + slot + '.' + suffix;
        if (!files.has(key)) continue;
        found = true;
        const body = files.get(key), info = pilot(body);
        if (!info) continue;
        records.set(key,body);
        count++;
        if (!newest || newest.sequence < info.sequence) newest=info;
      }
      if (newest) pilots.push({slot,...newest});
      if (found && !count) warnings.push('Место '+slot+' пропущено. Нет пригодных для переноса записей.');
      if (count===1) warnings.push('Место '+slot+' переносится с одной исправной копией.');
    }
    return {pilots,warnings,mode,records,settings:records.has(cfg)};
  }

  function transfer(source, clean, settings=false) {
    const {records,pilots} = inspect(source);
    check(pilots.length, 'Нет сохранений для переноса.');
    if (!settings) records.delete(cfg);
    const {disk, files, count, used, tail, end} = catalog(clean);
    check(![...files.keys()].some(n => n===cfg || pilotFile.test(n)),
      'Для переноса нужен чистый диск без пилотов и настроек.');
    check(end===used+20 && word(disk,tail+16)===end && word(disk,tail+18)===sectors-end,
      'Не удалось определить свободное место на новом диске.');
    check(tail+24*(records.size+1)<=0o10600, 'Каталог нового диска заполнен.');
    let p=tail, next=end;
    for (const [name,body] of records) {
      const length = Math.ceil(body.length/block);
      check(next+length<=sectors, 'На новом диске недостаточно места.');
      disk.fill(0,p,p+24);
      disk.set(new TextEncoder().encode(name.padEnd(14)),p+2);
      put(disk,p+16,next);
      put(disk,p+18,length);
      put(disk,p+20,name===cfg ? 0o37400 : 0o40000);
      put(disk,p+22,body.length);
      disk.fill(0,next*block,(next+length)*block);
      disk.set(body,next*block);
      next+=length;
      p+=24;
    }
    // После последнего файла МК-ДОС ждёт запись об остатке свободного места.
    disk.fill(255,p,p+16);
    put(disk,p+16,next);
    put(disk,p+18,sectors-next);
    disk.fill(0,p+20,p+24);
    put(disk,24,count+records.size);
    put(disk,26,used+next-end);
    const result = Uint8Array.from(clean);
    result.set(disk.map(x => x ^ 255),volume);
    const saved = inspect(result).records;
    for (const [name,body] of records) {
      const copy = saved.get(name);
      check(copy && copy.length===body.length && body.every((v,i)=>copy[i]===v),
        'Ошибка проверки файла '+name);
    }
    return result;
  }
  // В HDI перед нулевым сектором хранится паспорт ATA. Переносим на
  // диск нового выпуска только файлы, старый паспорт ему не подходит.
  function unpack(bytes) {
    if (bytes.length===size) return bytes;
    check(bytes.length===size+block && bytes[510]===0xa5 &&
      [24,4,32].every((v,i)=>word(bytes,[2,6,12][i])===v) &&
      !(bytes.subarray(0,block).reduce((a,b)=>a+b,0)&255),
      'Выберите отдельный диск «Зари» в формате HDD или HDI.');
    return bytes.subarray(block);
  }

  function crc32(bytes) {
    let crc = -1;
    for (const byte of bytes) {
      crc ^= byte;
      for (let i=0; i<8; i++) crc = (crc>>>1) ^ ((crc&1) ? 0xedb88320 : 0);
    }
    return ~crc >>> 0;
  }

  function pack(disk, format, template) {
    if (format==='hdd') return disk;
    const decode = s => Uint8Array.from(atob(s),c=>c.charCodeAt(0));
    if (format==='hdi') {
      const result = new Uint8Array(block+size);
      result.set(decode(template.hdi));
      result.set(disk,block);
      return result;
    }
    check(format==='ext.zip','Неизвестный формат диска.');
    const head = decode(template.head), tail = decode(template.tail);
    const crc = crc32(disk);
    new DataView(head.buffer).setUint32(template.localCRC,crc,true);
    new DataView(tail.buffer).setUint32(template.directoryCRC,crc,true);
    const result = new Uint8Array(head.length+size+tail.length);
    result.set(head);
    result.set(disk,head.length);
    result.set(tail,head.length+size);
    return result;
  }
  return {size,inspect,transfer,unpack,pack};
})();
if (typeof module !== 'undefined') module.exports = PilotTransfer;

;
// Одна форма для руководства и отдельного локального просмотра.
(() => {
  if (typeof document === 'undefined') return;
  const panel = document.getElementById('update-pilots');
  if (!Object.keys(PilotTemplates).length) {panel.hidden = true; return;}
  const bk = panel.dataset.bk || 'bk/';
  panel.insertAdjacentHTML('beforeend', `
<div id="pick">
  <button id="open">Выбрать старый диск</button>
  <input id="disk" type="file" accept=".hdd,.hdi" hidden>
  <span id="source">HDD или HDI · 1,5 МиБ</span>
</div>
<p id="error" role="alert"></p>
<p id="warnings" role="status"></p>
<div id="preview" hidden>
  <table aria-label="Пилоты для переноса">
    <thead><tr><th scope="col">Пилот</th><th scope="col">Система</th><th scope="col">Счёт, Cr</th><th scope="col">Трюм, т</th></tr></thead>
    <tbody id="pilots"></tbody>
  </table>
  <div id="options">
    <label>Где продолжить
      <select id="destination">
        <option value="hdd">Эмулятор БК от VDM</option>
        <option value="ext.zip">eCat3 в браузере</option>
        <option value="hdi">eCat3 на компьютере</option>
      </select>
    </label>
    <label>Экран
      <select id="target">
        <option value="color">Цвет · 256 × 256</option>
        <option value="mono">Моно · 512 × 256</option>
      </select>
    </label>
  </div>
  <div id="actions">
    <button id="save">Скачать HDD с пилотами</button>
    <label id="cfg"><input type="checkbox" id="settings"> Перенести настройки</label>
  </div>
  <p id="status" role="status"></p>
</div>
<small>Файлы остаются на вашем компьютере. Старый диск не изменится.</small>`);
  const ui = id => panel.querySelector('#' + id);
  const labels = {hdd:'Скачать HDD с пилотами',hdi:'Скачать HDI с пилотами','ext.zip':'Скачать пакет eCat3 с пилотами'};
  function updateChoice() {
    ui('status').textContent = '';
    ui('save').textContent = labels[ui('destination').value];
  }

  // Тот же образ, что получает эмулятор БК от VDM. Обычный script работает
  // и при открытии руководства с диска без локального сервера.
  function cleanDisk(mode) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      let data;
      window.zaryaBoot = encoded => {data = encoded;};
      script.src = bk + mode + '.js';
      script.onload = script.onerror = () => {
        delete window.zaryaBoot;
        script.remove();
        try {
          const raw = atob(data);
          if (raw.length !== PilotTransfer.size) throw Error();
          const bytes = new Uint8Array(raw.length);
          for (let i=0; i<raw.length; i++) bytes[i] = raw.charCodeAt(i);
          resolve(bytes);
        } catch {
          reject(Error('Не удалось загрузить чистый HDD. Попробуйте ещё раз.'));
        }
      };
      document.head.append(script);
    });
  }

  let previous;
  ui('open').onclick = () => ui('disk').click();
  ui('disk').onchange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = '';
    ui('open').disabled = true;
    ui('preview').hidden = true;
    ui('settings').checked = false;
    ui('error').textContent = ui('warnings').textContent = ui('status').textContent = '';
    ui('pilots').replaceChildren();
    ui('source').textContent = file.name;
    previous = null;
    try {
      if (![PilotTransfer.size,PilotTransfer.size+512].includes(file.size))
        throw Error('Выберите HDD или HDI «Зари» размером 1,5 МиБ. В eCat3 нужен файл с панели HDD.');
      const bytes = PilotTransfer.unpack(new Uint8Array(await file.arrayBuffer()));
      const info = PilotTransfer.inspect(bytes);
      ui('warnings').textContent = info.warnings.join(' ');
      if (!info.pilots.length) throw Error('На этом диске нет пилотов для переноса.');
      ui('target').value = info.mode;
      ui('destination').value = bytes.byteOffset ? 'hdi' :
        /^zarya( \(\d+\))?\.hdd$/i.test(file.name) ? 'ext.zip' : 'hdd';
      updateChoice();
      ui('cfg').hidden = !info.settings;
      for (const p of info.pilots) {
        const row = ui('pilots').insertRow();
        const cash = (p.cash/10).toFixed(1).replace('.',',');
        for (const value of [p.slot+' · '+p.name,p.system,cash,p.tons]) row.insertCell().textContent=value;
      }
      previous = bytes;
      ui('preview').hidden = false;
      ui('destination').focus({preventScroll:true});
    } catch (e) {ui('error').textContent = e.message;}
    finally {ui('open').disabled = false;}
  };
  ui('options').onchange = ui('settings').onchange = updateChoice;
  ui('save').onclick = async () => {
    ui('error').textContent = ui('status').textContent = '';
    const mode = ui('target').value;
    const format = ui('destination').value;
    const controls = ['open','save','settings','target','destination'].map(ui);
    for (const control of controls) control.disabled = true;
    ui('save').textContent = 'Готовим диск…';
    try {
      const clean = await cleanDisk(mode);
      const result = PilotTransfer.transfer(previous,clean,ui('settings').checked);
      const file = document.createElement('a');
      const image = PilotTransfer.pack(result,format,PilotTemplates[mode]);
      file.href = URL.createObjectURL(new Blob([image],{type:'application/octet-stream'}));
      file.download = 'Zarya-'+mode+'-pilots.'+format;
      file.click();
      setTimeout(() => URL.revokeObjectURL(file.href),30000);
      const launch = document.createElement('a');
      if (format==='ext.zip') {
        launch.href = 'https://ecat.emuverse.ru/?machine=BK-0011M-smk512&lang=ru&kbd=1&kbdscale=auto';
        launch.textContent = 'Откройте eCat3';
        ui('status').append(launch,' и щёлкните по экрану БК. Нажмите «Загрузить файл» и выберите '+file.download+' без распаковки.');
      } else if (format==='hdi') {
        ui('status').textContent = 'В eCat3 подключите '+file.download+' как винчестер БК-0011М с СМК-512. Запустите ZARYA.EXE.';
      } else {
        launch.href = bk+'index.html?mode='+mode;
        launch.textContent = mode==='mono' ? 'Запустите монохромную версию' : 'Запустите цветную версию';
        ui('status').append(launch,', нажмите «Открыть диск» и выберите '+file.download+'.');
      }
      launch.target = '_blank';
      launch.rel = 'noopener noreferrer';
      ui('status').append(' В меню игры выберите «Продолжить».');
    } catch (e) {ui('error').textContent = e.message;}
    finally {
      ui('save').textContent = labels[format];
      for (const control of controls) control.disabled = false;
    }
  };
})();
