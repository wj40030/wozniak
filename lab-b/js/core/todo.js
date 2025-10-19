'use strict';

export class Todo {
  constructor(){
    this._tasks = this._load();
    this._draw = null;
  }

  get tasks(){ return this._tasks; }
  set tasks(val){
    this._tasks = Array.isArray(val) ? val : [];
    this._save();
    this.draw();
  }

  setDraw(fn){
    this._draw = (typeof fn === 'function') ? fn : null;
  }

  draw(){
    if (this._draw) this._draw();
  }

  _save(){
    try {
      localStorage.setItem('tasks', JSON.stringify(this._tasks));
    } catch(e) {
      // ignore storage errors
    }
  }

  _load(){
    try {
      const raw = localStorage.getItem('tasks');
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch(e) {
      return [];
    }
  }

  _genId(){
    return 't_' + Date.now().toString(36) + Math.random().toString(36).slice(2,8);
  }

  addTask(text, deadlineStr){
    const task = {
      id: this._genId(),
      text,
      deadline: deadlineStr ? new Date(deadlineStr).toISOString() : null,
      createdAt: new Date().toISOString()
    };
    this._tasks.push(task);
    this._save();
    this.draw();
  }

  removeTask(id){
    this._tasks = this._tasks.filter(t => t.id !== id);
    this._save();
    this.draw();
  }

  updateText(id, newText){
    const t = this._tasks.find(tt => tt.id === id);
    if (t){
      t.text = newText;
      this._save();
      this.draw();
    }
  }

  updateDeadline(id, valueStr){
    const t = this._tasks.find(tt => tt.id === id);
    if (t){
      if (valueStr) {
        const d = new Date(valueStr);
        t.deadline = d.toISOString();
      } else {
        t.deadline = null;
      }
      this._save();
      this.draw();
    }
  }
}

const todoInstance = new Todo();
export default todoInstance;