/* @vitest-environment jsdom */
import React from 'react';
import {it,expect,afterEach} from 'vitest';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import App from '../src/App.jsx';
afterEach(()=>{cleanup();localStorage.clear();delete document.documentElement.dataset.theme});
it('switches both themes, persists the choice, and restores it on reload',()=>{
 localStorage.clear();let app=render(<App/>);expect(document.documentElement.dataset.theme).toBe('light');
 fireEvent.click(screen.getByRole('button',{name:'Switch to dark theme'}));expect(document.documentElement.dataset.theme).toBe('dark');expect(localStorage.getItem('rova-theme')).toBe('dark');
 app.unmount();render(<App/>);expect(document.documentElement.dataset.theme).toBe('dark');
 fireEvent.click(screen.getByRole('button',{name:'Settings',exact:true}));fireEvent.click(screen.getByRole('button',{name:'Light',exact:true}));
 expect(document.documentElement.dataset.theme).toBe('light');expect(localStorage.getItem('rova-theme')).toBe('light');
});
