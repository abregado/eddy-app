// The part of the Config screen for the server connection: joining, allowing and locking out devices, backups and the version.
import { icon } from './icons.js';
import { text, fill, escape, formatDate, formatTime } from './text.js';
import * as sync from './sync.js';

const { state } = sync;
// What the screen knows beyond state. found: the answer of the server at the entered address.
let screen = {};
let redraw = () => {};
let toast = () => {};

const when = (time) => `${formatDate(time, { day: 'numeric', month: 'short' })}, ${formatTime(time)}`;

// One line about the connection. It says first whether entries are still only on this device.
export function statusLine() {
  if (state.status === 'none') return text('notConnected');
  if (state.status === 'pending') return text('waitingShort');
  if (state.status !== 'approved') return text('lockedShort');
  if (state.unsent) return state.sending ? text('sending') : fill('unsent', state.unsent);
  if (state.online === false) return text('offline');
  return text('synced');
}
// Where the entries are. It must never say that the server has something that it may not have.
export const storedLine = () => (state.status !== 'approved' ? text('unsharedData') : state.unsent ? fill('unsentData', state.unsent) : text('sharedData'));
// Anything someone should act on.
export const needsAttention = () => state.waiting > 0 || state.backupFailed || state.refused > 0 || ['locked', 'unknown'].includes(state.status);

function message(error) {
  console.error(error);
  const known = text('serverErrors');
  toast(known[error.code] ?? known.server);
}

async function attempt(work) {
  try {
    return await work();
  } catch (error) {
    message(error);
  }
}

const card = (title, body) => `<section class="card"><h2>${title}</h2>${body}</section>`;

const JOIN_TEXT = { none: 'connectText', unknown: 'unknownText', locked: 'lockedCodeText' };
const joinHtml = () => card(text(state.status === 'none' ? 'connectTitle' : 'connectAgain'), `
  <p>${text(JOIN_TEXT[state.status])}</p>
  <form data-form="join">
    <label class="l" for="address">${text('address')}</label>
    <input id="address" name="address" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" value="${escape(screen.address ?? (state.url || location.origin))}">
    <label class="l" for="device">${text('deviceName')}</label>
    <input id="device" name="device" maxlength="40" placeholder="${text('deviceExample')}" value="${escape(screen.name ?? state.device?.name ?? '')}">
    ${screen.needsCode || screen.wantsCode ? `
      <label class="l" for="code">${text('code')}</label>
      <input id="code" name="code" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="ABCD-EFGH" value="${escape(screen.code ?? '')}">
      <p class="small">${text('codeHint')}${screen.needsCode ? ` ${text('codeFirst')}` : ''}</p>` : ''}
    <button class="main" data-submit="join">${text('connect')}</button>
    ${screen.needsCode || screen.wantsCode ? '' : `<button type="button" class="link" data-server="code">${text('haveCode')}</button>`}
  </form>`);

const pendingHtml = () => card(text('pendingTitle'), `
  <p>${text('pendingText')}</p>
  <p class="number">${escape(state.device?.number)}</p>
  <button class="plain" data-server="forget">${text('cancel')}</button>`);

// The code also helps when every allowed device is gone and only this one is left.
const lockedHtml = () => card(text('lockedTitle'), `
  <p>${text('lockedText')}</p>
  <button class="link" data-server="code">${text('haveCode')}</button>`);

function deviceHtml(device) {
  const own = device.id === state.device?.id;
  const button = (action, name, style = '') => `<button class="plain ${style}" data-server="${action}" data-id="${escape(device.id)}">${name}</button>`;
  const line = {
    pending: () => `${fill('numberIs', `<b>${escape(device.number)}</b>`)}`,
    locked: () => text('lockedOut'),
    approved: () => (own ? text('thisDevice') : fill('lastSeen', when(device.seenAt))),
  }[device.status]();
  const buttons = {
    pending: () => button('allow', text('allow'), 'strong') + button('lock', text('refuse')),
    locked: () => button('allow', text('allowAgain')),
    approved: () => (own ? '' : button('lock', text('lockOut'))),
  }[device.status]();
  return `<li class="${device.status}"><div><b>${escape(device.name)}</b><span>${line}</span></div><div class="buttons">${buttons}</div></li>`;
}

function connectedHtml() {
  const { info, newest } = screen;
  const backup = info?.backup;
  return `
  ${state.refused ? card(text('refusedTitle'), `<p>${fill('refusedText', state.refused)}</p>`) : ''}
  ${card(text('devices'), info ? `<ul class="devices">${info.devices.map(deviceHtml).join('')}</ul>${info.devices.some((device) => device.status === 'pending') ? `<p class="small">${text('allowHint')}</p>` : ''}` : `<p>${text(state.online === false ? 'offlineText' : 'loading')}</p>`)}
  ${info ? card(text('backups'), `
    ${info.backupFailed ? `<p class="warn">${text('backupFailed')}</p>` : ''}
    <p>${backup ? fill('lastBackup', when(backup.at)) : text('noBackup')}</p>
    <button class="plain" data-server="backup">${text('backupNow')}</button>
    ${screen.backedUp ? `<p class="done" role="status">${text('backupDone')}</p>` : ''}`) : ''}
  ${card(text('version'), `
    <p>${info ? `Eddy ${escape(info.version)}` : ''}</p>
    ${newest ? `<p>${newest.newest === info?.version ? text('upToDate') : `${fill('newer', escape(newest.newest))} <a href="${escape(newest.page)}" target="_blank" rel="noopener">${text('whatsNew')}</a>`}</p>` : ''}
    <button class="plain" data-server="newest">${text('checkUpdates')}</button>`)}
  ${card(text('address'), `
    <form data-form="move"><input name="address" aria-label="${text('address')}" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" value="${escape(screen.address ?? state.url)}">
    <button class="plain" data-submit="move">${text('changeAddress')}</button></form>`)}`;
}

export const html = () => `
  <div id="devices">${state.status === 'locked' && !screen.wantsCode ? lockedHtml()
    : state.status === 'pending' ? pendingHtml() : state.status === 'approved' ? connectedHtml() : joinHtml()}</div>`;

export async function load() {
  if (state.status === 'approved') screen.info = await sync.call('devices').catch(() => screen.info);
  else if (['none', 'unknown'].includes(state.status)) screen.needsCode = (await sync.findServer(screen.address ?? (state.url || location.origin)).catch(() => null))?.needsCode;
  redraw();
}

export function open(options) {
  ({ redraw, toast } = options);
  screen = {};
  load();
}

// The connection changed while the screen is open.
let last = '';
export function stateChanged() {
  const now = [state.status, state.waiting, state.refused].join();
  if (now === last) return;
  last = now;
  load();
}

// Typed text must survive drawing the screen again.
export function typed({ name, value }) {
  if (name === 'address') screen.address = value;
  if (name === 'device') screen.name = value;
  if (name === 'code') screen.code = value;
}

export function submit(form) {
  const { address, device, code } = Object.fromEntries(new FormData(form));
  if (form.dataset.form === 'move') {
    return attempt(async () => {
      await sync.move(address);
      screen.address = undefined;
      toast(text('saved'));
      load();
    });
  }
  return attempt(async () => {
    if (!device.trim()) throw Object.assign(new Error('name'), { code: 'name' });
    const found = await sync.findServer(address);
    if (found.needsCode && !code) {
      screen.needsCode = true;
      return redraw();
    }
    await sync.join(address, device, code);
    screen = {};
    load();
  });
}

const actions = {
  code() { screen.wantsCode = true; redraw(); },
  async forget() { await sync.forget(); load(); },
  async allow(id) { await sync.call('devices/allow', { id }); sync.sync(); await load(); },
  async lock(id) { await sync.call('devices/lock', { id }); sync.sync(); await load(); },
  async backup() {
    screen.backedUp = false;
    redraw();
    await sync.call('backup', {});
    screen.backedUp = true;
    await load();
  },
  async newest() { screen.newest = await sync.call('newest'); redraw(); },
};
export const act = (action, id) => attempt(() => actions[action](id));

export const banner = () => {
  if (!needsAttention()) return '';
  const words = state.waiting ? text('wantsAccess') : state.backupFailed ? text('backupFailed') : state.refused ? text('refusedTitle') : text('lockedShort');
  return `<div class="notice"><span>${words}</span><button data-action="devices">${text('show')}</button></div>`;
};
const stateIcon = () => {
  if (state.status !== 'approved') return icon('cloudOff');
  if (state.unsent && state.sending) return '<i class="spin"></i>';
  return icon(state.online !== false && !state.unsent ? 'cloud' : 'cloudOff');
};
// The first start: a clear way to the screen for connecting.
export const connectCard = () => card(text('connectTitle'), `<p>${text('connectWhy')}</p><button class="main" data-action="devices">${text('connect')}</button>`);
// Beside the name of the app, on the home screen. Entries that have not reached the server stand out.
export const homeStatus = () => {
  const pressing = state.unsent > 0 || state.status !== 'approved';
  const words = state.status === 'approved' && !state.unsent && state.online === false ? text('offlineShort') : statusLine();
  return `<p class="state${pressing ? ' pressing' : ''}">${stateIcon()}<span>${words}</span></p>`;
};
