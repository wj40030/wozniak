'use strict';

import Renderer from './js/ui/Renderer.js';
import Controller from './js/ui/Controller.js';
import Todo from './js/core/todo.js';

const taskListEl = document.querySelector('.tasklist');
const emptyMsgEl = document.querySelector('.empty-message');
const taskInputEl = document.getElementById('task-input');
const deadlineInputEl = document.getElementById('deadline-input');
const addBtnEl = document.getElementById('add-btn');
const errorEl = document.getElementById('error');
const searchInputEl = document.getElementById('search-input');

const renderer = new Renderer({ taskListEl, emptyMsgEl });
const controller = new Controller({
  taskListEl,
  emptyMsgEl,
  taskInputEl,
  deadlineInputEl,
  addBtnEl,
  errorEl,
  searchInputEl,
  renderer,
});

if (typeof Todo.setDraw === 'function') {
  Todo.setDraw(()=> controller.redraw());
}

Todo.draw();
