'use strict';

import Todo from '../core/todo.js';
import { highlight, formatDateTime } from '../utils/utils.js';

export default class Renderer {
  constructor(opts){
    this.taskListEl = opts.taskListEl;
    this.emptyMsgEl = opts.emptyMsgEl;
  }

  render(searchQuery){
    const listEl = this.taskListEl;
    const emptyEl = this.emptyMsgEl;

    let list = (Todo?.tasks || []).slice();
    const q = (searchQuery || '').trim();
    const activeSearch = q.length >= 2;
    if (activeSearch) {
      const qLower = q.toLocaleLowerCase();
      list = list.filter(t => t.text.toLocaleLowerCase().includes(qLower));
    }

    listEl.innerHTML = '';
    emptyEl.style.display = list.length === 0 ? 'block' : 'none';

    for (const task of list) {
      const li = document.createElement('li');
      li.className = 'task-item';
      li.setAttribute('data-id', task.id);

      const contentDiv = document.createElement('div');
      contentDiv.className = 'task-content';

      const textSpan = document.createElement('span');
      textSpan.className = 'task-text';
      if (activeSearch) {
        textSpan.innerHTML = highlight(task.text, q);
      } else {
        textSpan.textContent = task.text;
      }
      contentDiv.appendChild(textSpan);

      const small = document.createElement('small');
      small.className = 'task-deadline';
      small.style.display = 'block';
      small.style.cursor = 'pointer';
      small.title = 'Kliknij, aby zmienić termin';
      if (task.deadline) {
        small.style.color = '#666';
        const d = new Date(task.deadline);
        small.textContent = 'Termin: ' + formatDateTime(d);
      } else {
        small.style.color = '#999';
        small.textContent = 'Termin: —';
      }
      contentDiv.appendChild(small);

      const controls = document.createElement('div');
      controls.className = 'task-controls';
      controls.style.float = 'right';

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.setAttribute('data-action', 'delete');
      delBtn.setAttribute('data-id', task.id);
      delBtn.title = 'Usuń';
      delBtn.textContent = '🗑️';
      delBtn.style.border = 'none';
      delBtn.style.background = 'transparent';
      delBtn.style.cursor = 'pointer';
      delBtn.style.fontSize = '32px';
      controls.appendChild(delBtn);

      li.appendChild(contentDiv);
      li.appendChild(controls);
      listEl.appendChild(li);
    }
  }
}