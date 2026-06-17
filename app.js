const bridgeStatus = document.querySelector('#bridgeStatus');
const driveList = document.querySelector('#driveList');
const refreshButton = document.querySelector('#refreshButton');
const writeButton = document.querySelector('#writeButton');
const readButton = document.querySelector('#readButton');
const deleteButton = document.querySelector('#deleteButton');
const statusBox = document.querySelector('#status');
const output = document.querySelector('#output');

let drives = [];
let selectedDriveId = '';

function hasBridge() {
  return Boolean(window.flashDrive);
}

function formatBytes(bytes) {
  if (!bytes) return '0 B';

  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** index;

  return `${value.toFixed(value >= 10 || index === 0 ? 0 : 1)} ${units[index]}`;
}

function setStatus(message, type = '') {
  statusBox.className = `status ${type}`.trim();
  statusBox.textContent = message;
}

function setBusy(isBusy) {
  const disabled = isBusy || !hasBridge();
  refreshButton.disabled = disabled;
  writeButton.disabled = disabled || !selectedDriveId;
  readButton.disabled = disabled || !selectedDriveId;
  deleteButton.disabled = disabled || !selectedDriveId;
}

function setBridgeMode() {
  if (hasBridge()) {
    bridgeStatus.className = 'mode-badge ready';
    bridgeStatus.textContent = 'Electron bridge ready';
    return;
  }

  bridgeStatus.className = 'mode-badge missing';
  bridgeStatus.textContent = 'Browser mode';
  setStatus('เปิดเว็บนี้ใน browser ปกติได้ แต่ hardware bridge จะใช้ได้เมื่อ Electron desktop app โหลด URL นี้เท่านั้น', 'warn');
  output.textContent = 'window.flashDrive is not available in a normal browser.';
}

function renderDrives() {
  driveList.innerHTML = '';

  if (drives.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty';
    empty.textContent = hasBridge() ? 'ยังไม่พบ removable drive' : 'รอ Electron bridge';
    driveList.append(empty);
    selectedDriveId = '';
    setBusy(false);
    return;
  }

  drives.forEach((drive) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `drive-button${drive.id === selectedDriveId ? ' active' : ''}`;

    const title = document.createElement('div');
    title.className = 'drive-title';
    title.innerHTML = `<span>${drive.label}</span><span>${drive.id}</span>`;

    const meta = document.createElement('div');
    meta.className = 'drive-meta';
    meta.textContent = `${drive.fileSystem} | Free ${formatBytes(drive.freeSpace)} of ${formatBytes(drive.size)}`;

    button.append(title, meta);
    button.addEventListener('click', () => {
      selectedDriveId = drive.id;
      renderDrives();
      setStatus(`เลือก ${drive.id} แล้ว พร้อมทดสอบ`, 'ok');
    });
    driveList.append(button);
  });

  setBusy(false);
}

async function refreshDrives() {
  if (!hasBridge()) {
    setBridgeMode();
    renderDrives();
    return;
  }

  setBusy(true);
  setStatus('กำลังค้นหา USB flash drive...');

  try {
    const result = await window.flashDrive.list();
    drives = result.drives || [];

    if (!drives.some((drive) => drive.id === selectedDriveId)) {
      selectedDriveId = drives[0]?.id || '';
    }

    renderDrives();
    setStatus(drives.length ? `พบ ${drives.length} removable drive` : 'ยังไม่พบ removable drive', drives.length ? 'ok' : '');

    if (result.message) {
      output.textContent = result.message;
    }
  } catch (error) {
    drives = [];
    selectedDriveId = '';
    renderDrives();
    setStatus(error.message, 'error');
  } finally {
    setBusy(false);
  }
}

async function runDriveAction(actionName, action) {
  if (!selectedDriveId || !hasBridge()) return;

  setBusy(true);
  setStatus(`กำลัง ${actionName} ที่ ${selectedDriveId}...`);

  try {
    const result = await action(selectedDriveId);
    output.textContent = JSON.stringify(result, null, 2);
    setStatus(`${actionName} สำเร็จ`, 'ok');
  } catch (error) {
    setStatus(error.message, 'error');
  } finally {
    setBusy(false);
  }
}

refreshButton.addEventListener('click', refreshDrives);
writeButton.addEventListener('click', () => runDriveAction('เขียนไฟล์ทดสอบ', window.flashDrive.writeTestFile));
readButton.addEventListener('click', () => runDriveAction('อ่านไฟล์ทดสอบ', window.flashDrive.readTestFile));
deleteButton.addEventListener('click', () => runDriveAction('ลบไฟล์ทดสอบ', window.flashDrive.deleteTestFile));

setBridgeMode();
renderDrives();
refreshDrives();
