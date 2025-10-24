'use strict';

export function escapeHtml(str){
  return String(str).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[ch]));
}

export function highlight(text, query){
  if (!query) return escapeHtml(text);
  const qEsc = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(qEsc, 'gi');
  return escapeHtml(text).replace(re, (m)=>`<mark>${escapeHtml(m)}</mark>`);
}

export function debounce(fn, wait = 300){
  let t;
  return function debounced(...args){
    clearTimeout(t);
    t = setTimeout(()=> fn.apply(this, args), wait);
  };
}

// Cache Intl formatter
let dateTimeFormatter;
function getFormatter(){
  if (!dateTimeFormatter){
    try {
      dateTimeFormatter = new Intl.DateTimeFormat('pl-PL', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit'
      });
    } catch(e) {
      dateTimeFormatter = null;
    }
  }
  return dateTimeFormatter;
}

export function formatDateTime(d){
  try {
    const fmt = getFormatter();
    if (fmt) return fmt.format(d);
    return d.toLocaleString('pl-PL');
  } catch(e){
    return d.toISOString();
  }
}

export function toLocalInputValue(d){
  const pad = (n)=>String(n).padStart(2,'0');
  const yyyy = d.getFullYear();
  const mm = pad(d.getMonth()+1);
  const dd = pad(d.getDate());
  const hh = pad(d.getHours());
  const min = pad(d.getMinutes());
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

export function validateText(text){
  if (text.length < 3) return 'Zadanie musi mieć co najmniej 3 znaki.';
  if (text.length > 255) return 'Zadanie nie może przekraczać 255 znaków.';
  return '';
}

export function validateDeadline(deadlineStr){
  if (!deadlineStr) return '';

  if (/^\d{4}$/.test(deadlineStr)) {
    const y = parseInt(deadlineStr, 10);
    const d = new Date(y, 11, 31, 23, 59, 59, 999);
    if (Number.isNaN(+d)) return 'Nieprawidłowy rok (RRRR).';
    const now = new Date();
    if (d <= now) return 'Rok musi wskazywać przyszły termin.';
    return '';
  }

  const d = new Date(deadlineStr);
  if (Number.isNaN(+d)) return 'Nieprawidłowa data/czas.';
  const now = new Date();
  if (d <= now) return 'Termin musi być pusty albo w przyszłości.';
  return '';
}