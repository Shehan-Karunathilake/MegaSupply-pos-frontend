import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('MS-pos-frontend');

  constructor() {
    // Apply the saved theme on every page, right when the app starts
    const savedTheme = localStorage.getItem('mega-supply-theme');
    const theme = savedTheme === 'dark' ? 'dark' : 'light';
    document.body.setAttribute('data-theme', theme);
    document.body.setAttribute('data-bs-theme', theme);
  }
}
