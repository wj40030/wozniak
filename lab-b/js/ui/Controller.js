'use strict';

import Todo from '../core/todo.js';
import { validateText, validateDeadline, toLocalInputValue, formatDateTime, debounce } from '../utils/utils.js';

export default class Controller {
  constructor(opts){
    this.taskListEl = opts.taskListEl;
    this.emptyMsgEl = opts.emptyMsgEl;
    this.taskInputEl = opts.taskInputEl;
    this.deadlineInputEl = opts.deadlineInputEl;
    this.addBtnEl = opts.addBtnEl;
    this.errorEl = opts.errorEl;
    this.searchInputEl = opts.searchInputEl;
    this.renderer = opts.renderer;

    this.searchQuery = '';
    this.editingId = null;

    this.onSearch = debounce(this._onSearch.bind(this), 500);

    this._bindEvents();
  }

  _bindEvents(){
    this.addBtnEl.addEventListener('click', ()=> this.onAddTask());
    this.taskInputEl.addEventListener('keydown', (e)=>{ if(e.key==='Enter') this.onAddTask(); });
    this.deadlineInputEl.addEventListener('keydown', (e)=>{ if(e.key==='Enter') this.onAddTask(); });
    this.searchInputEl.addEventListener('input', this.onSearch);

    this.taskListEl.addEventListener('click', (e)=> this.onListClick(e));
    document.addEventListener('click', (e)=> this.onDocumentClick(e), true);
  }

  redraw(){
    this.renderer.render(this.searchQuery);
  }

  _onSearch(){
    this.searchQuery = this.searchInputEl.value.trim();
    this.redraw();
  }

  clearError(){
    this.errorEl.textContent = '';
    this.errorEl.style.display = 'none';
  }

  showError(msg){
    this.errorEl.textContent = msg;
    this.errorEl.style.display = 'block';
  }

  onAddTask(){
    this.clearError();
    const text = this.taskInputEl.value.trim();
    const deadlineStr = (this.deadlineInputEl.value || '').trim();

    const validation = validateText(text) || validateDeadline(deadlineStr);
    if (validation) {
      this.showError(validation);
      return;
    }

    Todo.addTask(text, deadlineStr);
    this.taskInputEl.value = '';
    this.deadlineInputEl.value = '';
  }

  onListClick(e){
    const deleteBtn = e.target.closest('button[data-action="delete"]');
    if (deleteBtn) {
      const id = deleteBtn.getAttribute('data-id');
      Todo.removeTask(id);
      return;
    }

    const deadlineEl = e.target.closest('.task-deadline');
    if (deadlineEl) {
      const liForDeadline = deadlineEl.closest('li.task-item');
      if (!liForDeadline) return;
      const idForDeadline = liForDeadline.getAttribute('data-id');
      if (this.editingId && this.editingId !== idForDeadline) {
        this.commitActiveEdit();
      }
      this.startDeadlineEditing(liForDeadline, idForDeadline, deadlineEl);
      e.stopPropagation();
      return;
    }

    const li = e.target.closest('li.task-item');
    if (!li) return;
    const id = li.getAttribute('data-id');
    if (this.editingId && this.editingId !== id) {
      this.commitActiveEdit();
    }
    const textSpan = li.querySelector('.task-text');
    if (!textSpan) return;
    if (li.querySelector('.task-edit')) return;
    this.startEditing(li, id, textSpan);
  }

  onDocumentClick(e){
    const activeInput = document.querySelector('.task-edit');
    if (activeInput && !activeInput.contains(e.target)) {
      if (!e.target.closest('li.task-item')) {
        this.commitActiveEdit();
      }
    }
    const activeDeadlineInput = document.querySelector('input.deadline-edit');
    if (activeDeadlineInput && !activeDeadlineInput.contains(e.target)) {
      this.commitActiveDeadlineEdit();
    }
  }

  startEditing(li, id, textSpan){
    this.editingId = id;
    const originalText = textSpan.textContent;
    const input = document.createElement('textarea');
    input.className = 'task-edit';
    input.value = originalText;
    input.maxLength = 255;
    input.style.width = '100%';
    input.rows = Math.min(6, Math.max(1, originalText.split('\n').length));
    input.style.resize = 'vertical';

    textSpan.replaceWith(input);
    input.focus();
    const val = input.value; input.value = ''; input.value = val;

    input.addEventListener('keydown', (e)=>{
      if (e.key === 'Enter') {
        this.commitActiveEdit();
      } else if (e.key === 'Escape') {
        this.cancelActiveEdit(originalText);
      }
    });
    input.addEventListener('blur', ()=>{ setTimeout(()=> this.commitActiveEdit(), 0); });
  }

  commitActiveEdit(){
    const input = document.querySelector('.task-edit');
    if (!input) return;
    const li = input.closest('li.task-item');
    const id = li && li.getAttribute('data-id');
    if (!id) return;
    const newText = input.value.trim();
    const validation = validateText(newText);
    if (validation) {
      input.classList.add('invalid');
      input.title = validation;
      input.focus();
      return;
    }
    this.editingId = null;
    Todo.updateText(id, newText);
  }

  cancelActiveEdit(original){
    const input = document.querySelector('.task-edit');
    if (!input) return;
    const span = document.createElement('span');
    span.className = 'task-text';
    span.textContent = original;
    input.replaceWith(span);
    this.editingId = null;
  }

  startDeadlineEditing(li, id, deadlineEl){
    const task = Todo.tasks.find(t => t.id === id);
    const input = document.createElement('input');
    input.type = 'datetime-local';
    input.className = 'deadline-edit';
    input.style.width = '100%';
    input.setAttribute('aria-label', 'Edytuj termin (data i czas)');
    if (task && task.deadline) {
      const d = new Date(task.deadline);
      input.value = toLocalInputValue(d);
    }

    const originalNode = deadlineEl;
    const originalDeadline = task ? task.deadline : null;

    originalNode.replaceWith(input);
    input.focus();

    input.addEventListener('keydown', (e)=>{
      if (e.key === 'Enter') {
        this.commitActiveDeadlineEdit();
      } else if (e.key === 'Escape') {
        this.cancelActiveDeadlineEdit(originalNode, originalDeadline);
      }
    });
    input.addEventListener('blur', ()=>{ setTimeout(()=> this.commitActiveDeadlineEdit(), 0); });
  }

  commitActiveDeadlineEdit(){
    const input = document.querySelector('input.deadline-edit');
    if (!input) return;
    const li = input.closest('li.task-item');
    const id = li && li.getAttribute('data-id');
    if (!id) return;

    const valueStr = (input.value || '').trim();
    const validation = validateDeadline(valueStr);
    if (validation) {
      input.classList.add('invalid');
      input.title = validation;
      input.focus();
      return;
    }

    let toSave = valueStr;
    if (/^\d{4}$/.test(valueStr)) {
      const y = parseInt(valueStr, 10);
      const d = new Date(y, 11, 31, 23, 59, 59, 999);
      toSave = d.toISOString();
    }
    Todo.updateDeadline(id, toSave);
  }

  cancelActiveDeadlineEdit(originalNode, originalDeadline){
    const input = document.querySelector('input.deadline-edit');
    if (!input) return;
    const small = document.createElement('small');
    small.className = 'task-deadline';
    small.title = 'Kliknij, aby zmienić termin';
    if (originalDeadline) {
      small.classList.add('has-deadline');
      small.textContent = 'Termin: ' + formatDateTime(new Date(originalDeadline));
    } else {
      small.classList.remove('has-deadline');
      small.textContent = 'Termin: —';
    }
    input.replaceWith(small);
  }
}